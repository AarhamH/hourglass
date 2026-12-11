package main

import (
	"bytes"
	"context"
	"strings"
	"testing"
)

func TestRunReturnsOnCancel(t *testing.T) {
	env := map[string]string{
		"WORKER_DATABASE_URL":              "postgres://u:pw@h/db",
		"WORKER_SUPABASE_URL":              "http://localhost",
		"WORKER_SUPABASE_SERVICE_ROLE_KEY": "svc-secret-key",
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	var buf bytes.Buffer
	err := run(ctx, func(k string) (string, bool) { v, ok := env[k]; return v, ok }, &buf)
	if err != nil {
		t.Fatal(err)
	}
	out := buf.String()
	if !strings.Contains(out, "worker starting") || !strings.Contains(out, "worker stopped") {
		t.Fatalf("missing logs: %s", out)
	}
	if strings.Contains(out, "svc-secret-key") || strings.Contains(out, "pw@") {
		t.Fatal("secret logged")
	}
}

func TestRunConfigError(t *testing.T) {
	err := run(context.Background(), func(string) (string, bool) { return "", false }, &bytes.Buffer{})
	if err == nil {
		t.Fatal("expected error")
	}
}
