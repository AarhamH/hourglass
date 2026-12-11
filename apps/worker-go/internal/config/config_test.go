package config

import (
	"strings"
	"testing"
	"time"
)

func env(m map[string]string) func(string) (string, bool) {
	return func(k string) (string, bool) { v, ok := m[k]; return v, ok }
}

func base() map[string]string {
	return map[string]string{
		"WORKER_DATABASE_URL":              "postgres://u:s3cretpw@h/db",
		"WORKER_SUPABASE_URL":              "http://localhost:54321",
		"WORKER_SUPABASE_SERVICE_ROLE_KEY": "svc-secret-key",
	}
}

func TestDefaults(t *testing.T) {
	c, err := Load(env(base()))
	if err != nil {
		t.Fatal(err)
	}
	if c.Extractor != "fixture" || c.Concurrency != 4 || c.PollInterval != 2*time.Second ||
		c.VisibilityTimeout != 5*time.Minute || c.MaxAttempts != 5 || c.ShutdownTimeout != 30*time.Second ||
		c.HealthAddr != "127.0.0.1:8081" || c.LogLevel != "info" || c.FFmpegPath != "ffmpeg" ||
		c.ChromePath != "" || c.HashMaxDistance != 10 {
		t.Fatalf("unexpected defaults: %+v", c)
	}
}

func TestMissingRequired(t *testing.T) {
	m := base()
	delete(m, "WORKER_DATABASE_URL")
	if _, err := Load(env(m)); err == nil {
		t.Fatal("expected error")
	}
}

func TestAnthropicRequiresKeyAndModel(t *testing.T) {
	m := base()
	m["WORKER_EXTRACTOR"] = "anthropic"
	if _, err := Load(env(m)); err == nil {
		t.Fatal("expected error")
	}
	m["WORKER_ANTHROPIC_API_KEY"] = "k"
	m["WORKER_ANTHROPIC_MODEL"] = "m"
	if _, err := Load(env(m)); err != nil {
		t.Fatal(err)
	}
}

func TestInvalidValues(t *testing.T) {
	for k, v := range map[string]string{
		"WORKER_EXTRACTOR":    "bogus",
		"WORKER_LOG_LEVEL":    "loud",
		"WORKER_CONCURRENCY":  "0",
		"WORKER_MAX_ATTEMPTS": "0",
	} {
		m := base()
		m[k] = v
		if _, err := Load(env(m)); err == nil {
			t.Errorf("%s=%s: expected error", k, v)
		}
	}
}

func TestErrorsLeakNoSecrets(t *testing.T) {
	m := base()
	m["WORKER_EXTRACTOR"] = "anthropic"
	m["WORKER_ANTHROPIC_API_KEY"] = "anthropic-secret"
	m["WORKER_CONCURRENCY"] = "notanint"
	_, err := Load(env(m))
	if err == nil {
		t.Fatal("expected error")
	}
	for _, s := range []string{"s3cretpw", "svc-secret-key", "anthropic-secret"} {
		if strings.Contains(err.Error(), s) {
			t.Fatalf("error leaks secret: %v", err)
		}
	}
	m["WORKER_CONCURRENCY"] = "2"
	_, err = Load(env(m)) // missing model
	if err == nil || strings.Contains(err.Error(), "anthropic-secret") {
		t.Fatalf("bad error: %v", err)
	}
}
