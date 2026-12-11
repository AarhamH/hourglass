// Package config loads worker configuration from WORKER_* env vars.
package config

import (
	"fmt"
	"os"
	"reflect"
	"time"

	"github.com/kelseyhightower/envconfig"
)

// Config holds all worker settings for the phase.
type Config struct {
	DatabaseURL            string `envconfig:"DATABASE_URL" required:"true"`
	SupabaseURL            string `envconfig:"SUPABASE_URL" required:"true"`
	SupabaseServiceRoleKey string `envconfig:"SUPABASE_SERVICE_ROLE_KEY" required:"true"`

	Extractor      string `envconfig:"EXTRACTOR" default:"fixture"`
	AnthropicKey   string `envconfig:"ANTHROPIC_API_KEY"`
	AnthropicModel string `envconfig:"ANTHROPIC_MODEL"`

	Concurrency       int           `envconfig:"CONCURRENCY" default:"4"`
	PollInterval      time.Duration `envconfig:"POLL_INTERVAL" default:"2s"`
	VisibilityTimeout time.Duration `envconfig:"VISIBILITY_TIMEOUT" default:"5m"`
	MaxAttempts       int           `envconfig:"MAX_ATTEMPTS" default:"5"`
	ShutdownTimeout   time.Duration `envconfig:"SHUTDOWN_TIMEOUT" default:"30s"`

	HealthAddr string `envconfig:"HEALTH_ADDR" default:"127.0.0.1:8081"`
	LogLevel   string `envconfig:"LOG_LEVEL" default:"info"`

	FFmpegPath      string `envconfig:"FFMPEG_PATH" default:"ffmpeg"`
	ChromePath      string `envconfig:"CHROME_PATH"`
	ChromeNoSandbox bool   `envconfig:"CHROME_NO_SANDBOX" default:"false"`
	HashMaxDistance int    `envconfig:"HASH_MAX_DISTANCE" default:"10"`
}

// Load reads config using lookup (os.LookupEnv-style) for env access.
func Load(lookup func(string) (string, bool)) (Config, error) {
	var cfg Config
	if err := process(lookup, &cfg); err != nil {
		return Config{}, err
	}
	if err := cfg.validate(); err != nil {
		return Config{}, err
	}
	return cfg, nil
}

// process applies lookup to the process env for the WORKER_* keys, runs
// envconfig, then restores the previous env. Intended for startup and tests.
func envKeys() []string {
	t := reflect.TypeOf(Config{})
	keys := make([]string, 0, t.NumField())
	for i := 0; i < t.NumField(); i++ {
		keys = append(keys, "WORKER_"+t.Field(i).Tag.Get("envconfig"))
	}
	return keys
}

func process(lookup func(string) (string, bool), cfg *Config) error {
	keys := envKeys()
	type prev struct {
		val string
		set bool
	}
	saved := make(map[string]prev, len(keys))
	for _, key := range keys {
		v, ok := os.LookupEnv(key)
		saved[key] = prev{v, ok}
		if nv, found := lookup(key); found {
			_ = os.Setenv(key, nv)
		} else {
			_ = os.Unsetenv(key)
		}
	}
	defer func() {
		for k, p := range saved {
			if p.set {
				_ = os.Setenv(k, p.val)
			} else {
				_ = os.Unsetenv(k)
			}
		}
	}()
	if err := envconfig.Process("WORKER", cfg); err != nil {
		// envconfig errors name keys and types, not values.
		return fmt.Errorf("config: %w", err)
	}
	return nil
}

func (c Config) validate() error {
	switch c.Extractor {
	case "fixture":
	case "anthropic":
		if c.AnthropicKey == "" || c.AnthropicModel == "" {
			return fmt.Errorf("config: WORKER_EXTRACTOR=anthropic requires WORKER_ANTHROPIC_API_KEY and WORKER_ANTHROPIC_MODEL")
		}
	default:
		return fmt.Errorf("config: WORKER_EXTRACTOR must be fixture or anthropic")
	}
	switch c.LogLevel {
	case "debug", "info", "warn", "error":
	default:
		return fmt.Errorf("config: WORKER_LOG_LEVEL must be debug, info, warn or error")
	}
	if c.Concurrency < 1 {
		return fmt.Errorf("config: WORKER_CONCURRENCY must be at least 1")
	}
	if c.MaxAttempts < 1 {
		return fmt.Errorf("config: WORKER_MAX_ATTEMPTS must be at least 1")
	}
	return nil
}
