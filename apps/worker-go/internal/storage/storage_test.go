package storage

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

const key = "super-secret-key"

func TestDownloadRoundTripAndHeaders(t *testing.T) {
	var gotPath string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotPath = r.URL.EscapedPath()
		if r.Header.Get("Authorization") != "Bearer "+key || r.Header.Get("apikey") != key {
			t.Errorf("bad auth headers")
		}
		_, _ = w.Write([]byte("pdf-bytes"))
	}))
	defer srv.Close()
	c := New(srv.URL+"/", key, nil)
	rc, err := c.Download(context.Background(), "contracts", "org 1/a b#c.pdf")
	if err != nil {
		t.Fatal(err)
	}
	defer rc.Close()
	b, _ := io.ReadAll(rc)
	if string(b) != "pdf-bytes" {
		t.Fatalf("body %q", b)
	}
	if gotPath != "/storage/v1/object/contracts/org%201/a%20b%23c.pdf" {
		t.Fatalf("path %q", gotPath)
	}
}

func TestNotFound(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(404) }))
	defer srv.Close()
	_, err := New(srv.URL, key, nil).Download(context.Background(), "b", "x")
	if !errors.Is(err, ErrNotFound) {
		t.Fatalf("err %v", err)
	}
}

func TestServerErrorExcludesKey(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(500)
		_, _ = w.Write([]byte("boom"))
	}))
	defer srv.Close()
	_, err := New(srv.URL, key, nil).Download(context.Background(), "b", "x")
	if err == nil || !strings.Contains(err.Error(), "500") || strings.Contains(err.Error(), key) {
		t.Fatalf("err %v", err)
	}
	err = New(srv.URL, key, nil).Upload(context.Background(), "b", "x", "text/plain", strings.NewReader("a"))
	if err == nil || !strings.Contains(err.Error(), "500") || strings.Contains(err.Error(), key) {
		t.Fatalf("err %v", err)
	}
}

func TestUpload(t *testing.T) {
	var body, ct, upsert, method string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		b, _ := io.ReadAll(r.Body)
		body, ct, upsert, method = string(b), r.Header.Get("Content-Type"), r.Header.Get("x-upsert"), r.Method
		if r.Header.Get("Authorization") != "Bearer "+key || r.Header.Get("apikey") != key {
			t.Errorf("bad auth headers")
		}
	}))
	defer srv.Close()
	if err := New(srv.URL, key, nil).Upload(context.Background(), "b", "p/x.json", "application/json", strings.NewReader("{}")); err != nil {
		t.Fatal(err)
	}
	if body != "{}" || ct != "application/json" || upsert != "false" || method != http.MethodPost {
		t.Fatalf("got %q %q %q %q", body, ct, upsert, method)
	}
}

func TestPathRejection(t *testing.T) {
	c := New("http://127.0.0.1:0", key, nil)
	for _, p := range []string{"../x", "a/../b", "/abs", ""} {
		if _, err := c.Download(context.Background(), "b", p); !errors.Is(err, ErrInvalidPath) {
			t.Errorf("%q: %v", p, err)
		}
		if err := c.Upload(context.Background(), "b", p, "x/y", strings.NewReader("")); !errors.Is(err, ErrInvalidPath) {
			t.Errorf("upload %q: %v", p, err)
		}
	}
}

func TestMemStore(t *testing.T) {
	m := NewMemStore()
	ctx := context.Background()
	if _, err := m.Download(ctx, "b", "x"); !errors.Is(err, ErrNotFound) {
		t.Fatal(err)
	}
	if err := m.Upload(ctx, "b", "x", "text/plain", strings.NewReader("hi")); err != nil {
		t.Fatal(err)
	}
	if err := m.Upload(ctx, "b", "x", "text/plain", strings.NewReader("again")); err == nil {
		t.Fatal("expected conflict")
	}
	rc, _ := m.Download(ctx, "b", "x")
	b, _ := io.ReadAll(rc)
	if string(b) != "hi" || m.ContentType("b", "x") != "text/plain" {
		t.Fatal("mismatch")
	}
	if _, err := m.Download(ctx, "b", "../x"); !errors.Is(err, ErrInvalidPath) {
		t.Fatal(err)
	}
}
