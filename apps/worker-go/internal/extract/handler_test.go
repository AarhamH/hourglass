package extract

import (
	"context"
	"encoding/json"
	"errors"
	"os"
	"testing"

	"github.com/jackc/pgx/v5/pgtype"

	"hourglass/worker/internal/db"
	"hourglass/worker/internal/queue"
	"hourglass/worker/internal/schema"
	"hourglass/worker/internal/storage"
)

const (
	contractID = "11111111-1111-1111-1111-111111111111"
	rowOrg     = "22222222-2222-2222-2222-222222222222"
	otherOrg   = "33333333-3333-3333-3333-333333333333"
	path       = rowOrg + "/c.pdf"
)

type fakeStore struct {
	status    string
	persisted []pgtype.UUID // orgID, contractID
	failed    pgtype.UUID
	got       schema.RightsExtractionSchemaJson
}

func uuid(s string) pgtype.UUID {
	var u pgtype.UUID
	_ = u.Scan(s)
	return u
}

func (f *fakeStore) GetContract(_ context.Context, id pgtype.UUID) (db.GetContractForJobRow, error) {
	return db.GetContractForJobRow{ID: id, OrgID: uuid(rowOrg), StoragePath: path, ExtractionStatus: f.status}, nil
}
func (f *fakeStore) Persist(_ context.Context, org, c pgtype.UUID, ex schema.RightsExtractionSchemaJson) error {
	f.persisted = []pgtype.UUID{org, c}
	f.got = ex
	return nil
}
func (f *fakeStore) MarkFailed(_ context.Context, id pgtype.UUID) error { f.failed = id; return nil }

type countExtractor struct{ n int }

func (c *countExtractor) Extract(ctx context.Context, pdf []byte, name string) (schema.RightsExtractionSchemaJson, error) {
	c.n++
	return FixtureExtractor{}.Extract(ctx, pdf, name)
}

func setup(t *testing.T, status string) (*ExtractHandler, *fakeStore, *countExtractor) {
	t.Helper()
	pdf, _ := os.ReadFile("testdata/contract.pdf")
	files := storage.NewMemStore()
	files.Put(Bucket, path, pdf)
	fs := &fakeStore{status: status}
	ce := &countExtractor{}
	return &ExtractHandler{Files: files, Extractor: ce, Store: fs}, fs, ce
}

func msg(org string) queue.Message {
	p, _ := json.Marshal(map[string]string{"contract_id": contractID, "org_id": org, "storage_path": "ignored/x.pdf"})
	return queue.Message{ID: 1, ReadCount: 1, Payload: p}
}

func TestHandleHappyPath(t *testing.T) {
	h, fs, ce := setup(t, "pending")
	if err := h.Handle(context.Background(), msg(rowOrg)); err != nil {
		t.Fatal(err)
	}
	if ce.n != 1 || len(fs.got.Terms) != 2 || fs.persisted[1] != uuid(contractID) {
		t.Fatalf("calls=%d persisted=%v", ce.n, fs.persisted)
	}
}

func TestHandleSkipsExtracted(t *testing.T) {
	h, fs, ce := setup(t, "extracted")
	if err := h.Handle(context.Background(), msg(rowOrg)); err != nil {
		t.Fatal(err)
	}
	if ce.n != 0 || fs.persisted != nil {
		t.Fatal("expected skip")
	}
}

func TestHandleOrgMismatchUsesRowOrg(t *testing.T) {
	h, fs, _ := setup(t, "pending")
	if err := h.Handle(context.Background(), msg(otherOrg)); err != nil {
		t.Fatal(err)
	}
	if fs.persisted[0] != uuid(rowOrg) {
		t.Fatalf("org = %v, want row org", fs.persisted[0])
	}
}

func TestHandleMissingFileErrors(t *testing.T) {
	h, _, _ := setup(t, "pending")
	h.Files = storage.NewMemStore()
	if err := h.Handle(context.Background(), msg(rowOrg)); !errors.Is(err, storage.ErrNotFound) {
		t.Fatalf("err = %v", err)
	}
}

func TestGiveUpMarksFailed(t *testing.T) {
	h, fs, _ := setup(t, "pending")
	if err := h.GiveUp(context.Background(), msg(rowOrg), errors.New("x")); err != nil {
		t.Fatal(err)
	}
	if fs.failed != uuid(contractID) {
		t.Fatalf("failed = %v", fs.failed)
	}
}
