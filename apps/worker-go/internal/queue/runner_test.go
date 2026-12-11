package queue

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

type fakeQueue struct {
	mu       sync.Mutex
	pending  []Message
	archived []int64
	reads    int
}

func (f *fakeQueue) Read(_ context.Context, _ string, _ time.Duration, qty int) ([]Message, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.reads++
	n := min(qty, len(f.pending))
	out := f.pending[:n]
	f.pending = f.pending[n:]
	return out, nil
}

func (f *fakeQueue) Archive(_ context.Context, _ string, id int64) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.archived = append(f.archived, id)
	return nil
}

func (f *fakeQueue) archivedIDs() []int64 {
	f.mu.Lock()
	defer f.mu.Unlock()
	return append([]int64(nil), f.archived...)
}

type fnHandler struct {
	handle func(context.Context, Message) error
	giveUp func(context.Context, Message, error) error
}

func (h fnHandler) Handle(ctx context.Context, m Message) error { return h.handle(ctx, m) }
func (h fnHandler) GiveUp(ctx context.Context, m Message, e error) error {
	if h.giveUp == nil {
		return nil
	}
	return h.giveUp(ctx, m, e)
}

func newRunner(q Queue, h Handler, o Options) *Runner {
	if o.PollInterval == 0 {
		o.PollInterval = 5 * time.Millisecond
	}
	if o.ShutdownTimeout == 0 {
		o.ShutdownTimeout = 2 * time.Second
	}
	if o.MaxAttempts == 0 {
		o.MaxAttempts = 3
	}
	r := NewRunner(q, o, slog.New(slog.NewTextHandler(io.Discard, nil)))
	r.Register("q", h)
	return r
}

func eventually(t *testing.T, cond func() bool) {
	t.Helper()
	deadline := time.Now().Add(2 * time.Second)
	for time.Now().Before(deadline) {
		if cond() {
			return
		}
		time.Sleep(2 * time.Millisecond)
	}
	t.Fatal("condition not met")
}

func runBg(r *Runner) (cancel func(), done chan error) {
	ctx, c := context.WithCancel(context.Background())
	done = make(chan error, 1)
	go func() { done <- r.Run(ctx) }()
	return c, done
}

func TestArchiveOnSuccess(t *testing.T) {
	q := &fakeQueue{pending: []Message{{ID: 1, ReadCount: 1}}}
	r := newRunner(q, fnHandler{handle: func(context.Context, Message) error { return nil }}, Options{Concurrency: 2})
	cancel, done := runBg(r)
	eventually(t, func() bool { return len(q.archivedIDs()) == 1 })
	cancel()
	<-done
}

func TestNoArchiveOnError(t *testing.T) {
	var calls atomic.Int32
	q := &fakeQueue{pending: []Message{{ID: 1, ReadCount: 1}}}
	r := newRunner(q, fnHandler{handle: func(context.Context, Message) error { calls.Add(1); return errors.New("boom") }}, Options{Concurrency: 1})
	cancel, done := runBg(r)
	eventually(t, func() bool { return calls.Load() == 1 })
	cancel()
	<-done
	if len(q.archivedIDs()) != 0 {
		t.Fatal("archived failed message")
	}
}

func TestGiveUpAfterMaxAttempts(t *testing.T) {
	var gave atomic.Int32
	q := &fakeQueue{pending: []Message{{ID: 7, ReadCount: 4}, {ID: 8, ReadCount: 3}}}
	h := fnHandler{
		handle: func(context.Context, Message) error { return errors.New("boom") },
		giveUp: func(_ context.Context, m Message, e error) error {
			if m.ID != 7 || e == nil {
				t.Errorf("unexpected giveup %d %v", m.ID, e)
			}
			gave.Add(1)
			return nil
		},
	}
	r := newRunner(q, h, Options{Concurrency: 2, MaxAttempts: 3})
	cancel, done := runBg(r)
	eventually(t, func() bool { return len(q.archivedIDs()) == 1 })
	cancel()
	<-done
	if gave.Load() != 1 || q.archivedIDs()[0] != 7 {
		t.Fatalf("gave=%d archived=%v", gave.Load(), q.archivedIDs())
	}
}

func TestPanicRecovered(t *testing.T) {
	var calls atomic.Int32
	q := &fakeQueue{pending: []Message{{ID: 1, ReadCount: 1}, {ID: 2, ReadCount: 1}}}
	h := fnHandler{handle: func(_ context.Context, m Message) error {
		calls.Add(1)
		if m.ID == 1 {
			panic("kaboom")
		}
		return nil
	}}
	r := newRunner(q, h, Options{Concurrency: 1})
	cancel, done := runBg(r)
	eventually(t, func() bool { return len(q.archivedIDs()) == 1 })
	cancel()
	<-done
	if q.archivedIDs()[0] != 2 || calls.Load() != 2 {
		t.Fatalf("archived=%v", q.archivedIDs())
	}
}

func TestConcurrencyCap(t *testing.T) {
	var cur, peak atomic.Int32
	var msgs []Message
	for i := 1; i <= 10; i++ {
		msgs = append(msgs, Message{ID: int64(i), ReadCount: 1})
	}
	q := &fakeQueue{pending: msgs}
	h := fnHandler{handle: func(context.Context, Message) error {
		n := cur.Add(1)
		for {
			p := peak.Load()
			if n <= p || peak.CompareAndSwap(p, n) {
				break
			}
		}
		time.Sleep(15 * time.Millisecond)
		cur.Add(-1)
		return nil
	}}
	r := newRunner(q, h, Options{Concurrency: 3})
	cancel, done := runBg(r)
	eventually(t, func() bool { return len(q.archivedIDs()) == 10 })
	cancel()
	<-done
	if peak.Load() > 3 || peak.Load() < 2 {
		t.Fatalf("peak=%d", peak.Load())
	}
}

func TestShutdownWaitsForInflightAndStopsReading(t *testing.T) {
	started := make(chan struct{})
	release := make(chan struct{})
	q := &fakeQueue{pending: []Message{{ID: 1, ReadCount: 1}}}
	h := fnHandler{handle: func(context.Context, Message) error {
		close(started)
		<-release
		return nil
	}}
	r := newRunner(q, h, Options{Concurrency: 2})
	cancel, done := runBg(r)
	<-started
	cancel()
	select {
	case <-done:
		t.Fatal("Run returned before in-flight job finished")
	case <-time.After(50 * time.Millisecond):
	}
	q.mu.Lock()
	readsAtCancel := q.reads
	q.mu.Unlock()
	time.Sleep(30 * time.Millisecond)
	q.mu.Lock()
	if q.reads != readsAtCancel {
		t.Fatal("kept reading after cancel")
	}
	q.mu.Unlock()
	close(release)
	if err := <-done; err != nil {
		t.Fatal(err)
	}
	if len(q.archivedIDs()) != 1 {
		t.Fatal("in-flight job not archived")
	}
}

func TestShutdownTimeoutAbandonsJobs(t *testing.T) {
	started := make(chan struct{})
	q := &fakeQueue{pending: []Message{{ID: 1, ReadCount: 1}}}
	h := fnHandler{handle: func(ctx context.Context, _ Message) error {
		close(started)
		<-ctx.Done()
		return ctx.Err()
	}}
	r := newRunner(q, h, Options{Concurrency: 1, ShutdownTimeout: 30 * time.Millisecond})
	cancel, done := runBg(r)
	<-started
	cancel()
	if err := <-done; err == nil {
		t.Fatal("expected abandon error")
	}
	if len(q.archivedIDs()) != 0 {
		t.Fatal("abandoned job archived")
	}
}
