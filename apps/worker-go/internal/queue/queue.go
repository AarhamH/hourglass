// Package queue polls pgmq queues and dispatches messages to handlers.
package queue

import (
	"context"
	"encoding/json"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Message is one pgmq message.
type Message struct {
	ID         int64
	ReadCount  int
	EnqueuedAt time.Time
	Payload    json.RawMessage
}

// Queue is the subset of pgmq the runner needs.
type Queue interface {
	Read(ctx context.Context, queue string, vt time.Duration, qty int) ([]Message, error)
	Archive(ctx context.Context, queue string, id int64) error
}

// Handler processes messages of one queue.
type Handler interface {
	Handle(ctx context.Context, msg Message) error
	// GiveUp is called once when a message exceeded the max attempts.
	GiveUp(ctx context.Context, msg Message, lastErr error) error
}

// PGQueue implements Queue on pgmq via plain SQL.
type PGQueue struct{ pool *pgxpool.Pool }

// NewPG wraps a pool.
func NewPG(pool *pgxpool.Pool) *PGQueue { return &PGQueue{pool: pool} }

// Read reads up to qty messages, hiding them for vt.
func (q *PGQueue) Read(ctx context.Context, queue string, vt time.Duration, qty int) ([]Message, error) {
	rows, err := q.pool.Query(ctx,
		`select msg_id, read_ct, enqueued_at, message from pgmq.read($1, $2, $3)`,
		queue, int32(vt.Seconds()), int32(qty))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Message
	for rows.Next() {
		var m Message
		var rc int32
		var payload []byte
		if err := rows.Scan(&m.ID, &rc, &m.EnqueuedAt, &payload); err != nil {
			return nil, err
		}
		m.ReadCount = int(rc)
		m.Payload = payload
		out = append(out, m)
	}
	return out, rows.Err()
}

// Archive moves a message to the queue archive.
func (q *PGQueue) Archive(ctx context.Context, queue string, id int64) error {
	_, err := q.pool.Exec(ctx, `select pgmq.archive($1, $2)`, queue, id)
	return err
}
