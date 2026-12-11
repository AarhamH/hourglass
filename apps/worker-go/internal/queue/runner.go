package queue

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"sync"
	"time"
)

// Options configures a Runner.
type Options struct {
	Concurrency       int
	PollInterval      time.Duration
	VisibilityTimeout time.Duration
	MaxAttempts       int
	ShutdownTimeout   time.Duration
}

// Runner polls registered queues and runs handlers with bounded concurrency.
type Runner struct {
	q        Queue
	opts     Options
	log      *slog.Logger
	handlers map[string]Handler
	sem      chan struct{}
	wg       sync.WaitGroup

	// OnPoll is called after each successful poll of a queue (for health).
	OnPoll func(time.Time)
}

// NewRunner builds a Runner.
func NewRunner(q Queue, opts Options, log *slog.Logger) *Runner {
	if opts.Concurrency < 1 {
		opts.Concurrency = 1
	}
	if opts.PollInterval <= 0 {
		opts.PollInterval = 2 * time.Second
	}
	return &Runner{
		q: q, opts: opts, log: log,
		handlers: map[string]Handler{},
		sem:      make(chan struct{}, opts.Concurrency),
	}
}

// Register sets the handler for a queue. Call before Run.
func (r *Runner) Register(queue string, h Handler) { r.handlers[queue] = h }

// Run polls until ctx is cancelled, then waits up to ShutdownTimeout for
// in-flight jobs. Jobs still running afterwards are abandoned unarchived.
func (r *Runner) Run(ctx context.Context) error {
	// Jobs get their own context so cancelling ctx lets them finish.
	jobCtx, cancelJobs := context.WithCancel(context.WithoutCancel(ctx))
	defer cancelJobs()

	var loops sync.WaitGroup
	for name, h := range r.handlers {
		loops.Add(1)
		go func() {
			defer loops.Done()
			r.poll(ctx, jobCtx, name, h)
		}()
	}
	loops.Wait()

	done := make(chan struct{})
	go func() { r.wg.Wait(); close(done) }()
	select {
	case <-done:
		return nil
	case <-time.After(r.opts.ShutdownTimeout):
		cancelJobs()
		r.log.Warn("shutdown timeout, abandoning in-flight jobs")
		return errors.New("shutdown timeout: jobs abandoned")
	}
}

func (r *Runner) poll(ctx, jobCtx context.Context, name string, h Handler) {
	t := time.NewTicker(r.opts.PollInterval)
	defer t.Stop()
	for {
		r.pollOnce(ctx, jobCtx, name, h)
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

func (r *Runner) pollOnce(ctx, jobCtx context.Context, name string, h Handler) {
	if ctx.Err() != nil {
		return
	}
	free := cap(r.sem) - len(r.sem)
	if free <= 0 {
		return
	}
	msgs, err := r.q.Read(ctx, name, r.opts.VisibilityTimeout, free)
	if err != nil {
		if ctx.Err() == nil {
			r.log.Error("queue read failed", "queue", name, "err", err)
		}
		return
	}
	if r.OnPoll != nil {
		r.OnPoll(time.Now())
	}
	for _, m := range msgs {
		r.sem <- struct{}{}
		r.wg.Add(1)
		go func() {
			defer func() { <-r.sem; r.wg.Done() }()
			r.process(jobCtx, name, h, m)
		}()
	}
}

func (r *Runner) process(ctx context.Context, name string, h Handler, m Message) {
	log := r.log.With("queue", name, "msg_id", m.ID, "attempt", m.ReadCount)
	err := safeHandle(ctx, h, m)
	if err == nil {
		r.archive(ctx, log, name, m.ID)
		return
	}
	log.Error("job failed", "err", err)
	if m.ReadCount > r.opts.MaxAttempts {
		if gerr := h.GiveUp(ctx, m, err); gerr != nil {
			log.Error("give up failed", "err", gerr)
		}
		log.Warn("job gave up after max attempts")
		r.archive(ctx, log, name, m.ID)
	}
}

func (r *Runner) archive(ctx context.Context, log *slog.Logger, name string, id int64) {
	if err := r.q.Archive(ctx, name, id); err != nil {
		log.Error("archive failed", "err", err)
	}
}

func safeHandle(ctx context.Context, h Handler, m Message) (err error) {
	defer func() {
		if p := recover(); p != nil {
			err = fmt.Errorf("handler panic: %v", p)
		}
	}()
	return h.Handle(ctx, m)
}
