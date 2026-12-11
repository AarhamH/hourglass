// Package health serves the worker liveness endpoint.
package health

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"sync/atomic"
	"time"
)

// Monitor tracks the last successful poll.
type Monitor struct {
	interval time.Duration
	now      func() time.Time
	last     atomic.Int64 // unix nanos; 0 = never
}

// NewMonitor reports healthy while the last poll is within 3 x interval.
func NewMonitor(interval time.Duration) *Monitor {
	return &Monitor{interval: interval, now: time.Now}
}

// Polled records a successful poll.
func (m *Monitor) Polled(t time.Time) { m.last.Store(t.UnixNano()) }

// Handler serves GET /healthz.
func (m *Monitor) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		ns := m.last.Load()
		body := map[string]string{"status": "ok"}
		status := http.StatusOK
		if ns == 0 || m.now().Sub(time.Unix(0, ns)) > 3*m.interval {
			body["status"] = "unhealthy"
			status = http.StatusServiceUnavailable
		}
		if ns != 0 {
			body["last_poll"] = time.Unix(0, ns).UTC().Format(time.RFC3339)
		}
		w.WriteHeader(status)
		_ = json.NewEncoder(w).Encode(body)
	})
	return mux
}

// Serve runs the HTTP server until ctx is cancelled.
func Serve(ctx context.Context, addr string, h http.Handler) error {
	srv := &http.Server{Addr: addr, Handler: h, ReadHeaderTimeout: 5 * time.Second}
	errc := make(chan error, 1)
	go func() { errc <- srv.ListenAndServe() }()
	select {
	case err := <-errc:
		return err
	case <-ctx.Done():
		sctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		err := srv.Shutdown(sctx)
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	}
}
