package queue

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func TestPGQueueIntegration(t *testing.T) {
	url := os.Getenv("WORKER_TEST_DATABASE_URL")
	if url == "" {
		t.Skip("WORKER_TEST_DATABASE_URL not set")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	if _, err := pool.Exec(ctx, `select pgmq.send('hash_asset', '{"test":true}'::jsonb)`); err != nil {
		t.Fatal(err)
	}
	q := NewPG(pool)
	msgs, err := q.Read(ctx, "hash_asset", 30*time.Second, 1)
	if err != nil || len(msgs) != 1 {
		t.Fatalf("read: %v %d", err, len(msgs))
	}
	if err := q.Archive(ctx, "hash_asset", msgs[0].ID); err != nil {
		t.Fatal(err)
	}
}
