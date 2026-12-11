// Command worker runs the Hourglass background worker.
package main

import (
	"context"
	"fmt"
	"io"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/anthropics/anthropic-sdk-go"
	"github.com/anthropics/anthropic-sdk-go/option"
	"github.com/jackc/pgx/v5/pgxpool"

	"hourglass/worker/internal/config"
	"hourglass/worker/internal/extract"
	"hourglass/worker/internal/hashing"
	"hourglass/worker/internal/health"
	"hourglass/worker/internal/queue"
	"hourglass/worker/internal/snapshot"
	"hourglass/worker/internal/storage"
)

func main() {
	if err := run(context.Background(), os.LookupEnv, os.Stderr); err != nil {
		fmt.Fprintln(os.Stderr, "worker:", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, lookup func(string) (string, bool), stderr io.Writer) error {
	cfg, err := config.Load(lookup)
	if err != nil {
		return err
	}
	var level slog.Level
	if err := level.UnmarshalText([]byte(cfg.LogLevel)); err != nil {
		return err
	}
	log := slog.New(slog.NewJSONHandler(stderr, &slog.HandlerOptions{Level: level}))

	ctx, stop := signal.NotifyContext(ctx, syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	log.Info("worker starting", "extractor", cfg.Extractor, "concurrency", cfg.Concurrency, "health_addr", cfg.HealthAddr)

	pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
	if err != nil {
		return fmt.Errorf("connect database: %w", err)
	}
	defer pool.Close()

	mon := health.NewMonitor(cfg.PollInterval)
	runner := queue.NewRunner(queue.NewPG(pool), queue.Options{
		Concurrency:       cfg.Concurrency,
		PollInterval:      cfg.PollInterval,
		VisibilityTimeout: cfg.VisibilityTimeout,
		MaxAttempts:       cfg.MaxAttempts,
		ShutdownTimeout:   cfg.ShutdownTimeout,
	}, log)
	runner.OnPoll = mon.Polled
	extractor, err := newExtractor(cfg)
	if err != nil {
		return err
	}
	runner.Register(extract.Queue, &extract.ExtractHandler{
		Files:     storage.New(cfg.SupabaseURL, cfg.SupabaseServiceRoleKey, nil),
		Extractor: extractor,
		Store:     extract.NewPGStore(pool),
		Log:       log,
	})

	runner.Register(hashing.Queue, &hashing.HashHandler{
		Files:      storage.New(cfg.SupabaseURL, cfg.SupabaseServiceRoleKey, nil),
		Store:      hashing.NewPGStore(pool),
		FFmpegPath: cfg.FFmpegPath,
		Log:        log,
	})

	runner.Register(snapshot.Queue, &snapshot.SnapshotHandler{
		Files:    storage.New(cfg.SupabaseURL, cfg.SupabaseServiceRoleKey, nil),
		Store:    snapshot.NewPGStore(pool),
		Renderer: &snapshot.ChromeRenderer{ChromePath: cfg.ChromePath, NoSandbox: cfg.ChromeNoSandbox},
		Log:      log,
	})

	healthErr := make(chan error, 1)
	go func() { healthErr <- health.Serve(ctx, cfg.HealthAddr, mon.Handler()) }()

	runErr := runner.Run(ctx)
	stop()
	if herr := <-healthErr; herr != nil {
		log.Error("health server", "err", herr)
	}
	log.Info("worker stopped")
	return runErr
}

func newExtractor(cfg config.Config) (extract.Extractor, error) {
	if cfg.Extractor == "anthropic" {
		return extract.NewAnthropicExtractor(anthropic.NewClient(option.WithAPIKey(cfg.AnthropicKey)), cfg.AnthropicModel)
	}
	return extract.FixtureExtractor{}, nil
}
