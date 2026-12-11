package storage

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"sync"
)

// MemStore is an in-memory Store for tests.
type MemStore struct {
	mu      sync.Mutex
	objects map[string][]byte
	types   map[string]string
}

// NewMemStore returns an empty MemStore.
func NewMemStore() *MemStore {
	return &MemStore{objects: map[string][]byte{}, types: map[string]string{}}
}

// Put seeds an object directly.
func (m *MemStore) Put(bucket, path string, data []byte) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.objects[bucket+"/"+path] = append([]byte(nil), data...)
}

// ContentType returns the stored content type of an upload.
func (m *MemStore) ContentType(bucket, path string) string {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.types[bucket+"/"+path]
}

func (m *MemStore) Download(_ context.Context, bucket, path string) (io.ReadCloser, error) {
	if err := validate(bucket, path); err != nil {
		return nil, err
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	b, ok := m.objects[bucket+"/"+path]
	if !ok {
		return nil, ErrNotFound
	}
	return io.NopCloser(bytes.NewReader(append([]byte(nil), b...))), nil
}

func (m *MemStore) Upload(_ context.Context, bucket, path, contentType string, body io.Reader) error {
	if err := validate(bucket, path); err != nil {
		return err
	}
	data, err := io.ReadAll(body)
	if err != nil {
		return err
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	k := bucket + "/" + path
	if _, ok := m.objects[k]; ok {
		return fmt.Errorf("storage: object exists: %s", k)
	}
	m.objects[k] = data
	m.types[k] = contentType
	return nil
}

var _ Store = (*MemStore)(nil)
var _ Store = (*Client)(nil)
