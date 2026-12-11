// Package storage is a minimal Supabase Storage client built on net/http.
package storage

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// ErrNotFound is returned when the object does not exist.
var ErrNotFound = errors.New("storage: object not found")

// ErrInvalidPath is returned for unsafe bucket or object paths.
var ErrInvalidPath = errors.New("storage: invalid path")

// Store reads and writes objects.
type Store interface {
	Download(ctx context.Context, bucket, path string) (io.ReadCloser, error)
	Upload(ctx context.Context, bucket, path, contentType string, body io.Reader) error
}

// Client implements Store against Supabase Storage.
type Client struct {
	baseURL    string
	serviceKey string
	http       *http.Client
}

// New builds a Client. A nil httpClient gets a default timeout.
func New(baseURL, serviceKey string, httpClient *http.Client) *Client {
	if httpClient == nil {
		httpClient = &http.Client{Timeout: 60 * time.Second}
	}
	return &Client{baseURL: strings.TrimRight(baseURL, "/"), serviceKey: serviceKey, http: httpClient}
}

func validate(bucket, path string) error {
	if bucket == "" || path == "" || strings.HasPrefix(path, "/") || strings.Contains(bucket, "/") {
		return ErrInvalidPath
	}
	for _, seg := range strings.Split(path, "/") {
		if seg == ".." || bucket == ".." {
			return ErrInvalidPath
		}
	}
	return nil
}

func (c *Client) objectURL(bucket, path string) string {
	segs := strings.Split(path, "/")
	for i, s := range segs {
		segs[i] = url.PathEscape(s)
	}
	return c.baseURL + "/storage/v1/object/" + url.PathEscape(bucket) + "/" + strings.Join(segs, "/")
}

func (c *Client) do(req *http.Request) (*http.Response, error) {
	req.Header.Set("Authorization", "Bearer "+c.serviceKey)
	req.Header.Set("apikey", c.serviceKey)
	resp, err := c.http.Do(req)
	if err != nil {
		// Strip the URL error wrapper so nothing sensitive leaks.
		var ue *url.Error
		if errors.As(err, &ue) {
			return nil, fmt.Errorf("storage: request failed: %w", ue.Err)
		}
		return nil, fmt.Errorf("storage: request failed: %w", err)
	}
	return resp, nil
}

func statusError(resp *http.Response) error {
	if resp.StatusCode == http.StatusNotFound {
		return ErrNotFound
	}
	msg, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
	return fmt.Errorf("storage: unexpected status %d: %s", resp.StatusCode, strings.TrimSpace(string(msg)))
}

// Download returns the object body. The caller must close it.
func (c *Client) Download(ctx context.Context, bucket, path string) (io.ReadCloser, error) {
	if err := validate(bucket, path); err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.objectURL(bucket, path), nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.do(req)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode/100 != 2 {
		defer resp.Body.Close()
		return nil, statusError(resp)
	}
	return resp.Body, nil
}

// Upload stores a new object without overwriting an existing one.
func (c *Client) Upload(ctx context.Context, bucket, path, contentType string, body io.Reader) error {
	if err := validate(bucket, path); err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.objectURL(bucket, path), body)
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", contentType)
	req.Header.Set("x-upsert", "false")
	resp, err := c.do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode/100 != 2 {
		return statusError(resp)
	}
	return nil
}
