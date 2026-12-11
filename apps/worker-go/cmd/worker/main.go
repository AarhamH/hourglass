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

	"hourglass/worker/internal/config"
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

	// handlers registered here

	<-ctx.Done()
	log.Info("worker stopped")
	return nil
}
