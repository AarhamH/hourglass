package health

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func get(m *Monitor) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	m.Handler().ServeHTTP(rec, httptest.NewRequest("GET", "/healthz", nil))
	return rec
}

func TestUnhealthyBeforeFirstPoll(t *testing.T) {
	if rec := get(NewMonitor(time.Second)); rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("code %d", rec.Code)
	}
}

func TestHealthyAfterRecentPoll(t *testing.T) {
	m := NewMonitor(time.Second)
	m.Polled(time.Now())
	rec := get(m)
	if rec.Code != 200 || !strings.Contains(rec.Body.String(), `"status":"ok"`) || !strings.Contains(rec.Body.String(), `"last_poll"`) {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
}

func TestUnhealthyAfterStalePoll(t *testing.T) {
	m := NewMonitor(time.Second)
	m.Polled(time.Now().Add(-4 * time.Second))
	if rec := get(m); rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("code %d", rec.Code)
	}
}
