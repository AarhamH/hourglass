package hashing

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/jackc/pgx/v5/pgtype"

	"hourglass/worker/internal/db"
	"hourglass/worker/internal/queue"
	"hourglass/worker/internal/storage"
)

const (
	assetID  = "11111111-1111-1111-1111-111111111111"
	rowOrg   = "22222222-2222-2222-2222-222222222222"
	otherOrg = "33333333-3333-3333-3333-333333333333"
)

func uuid(s string) pgtype.UUID {
	var u pgtype.UUID
	_ = u.Scan(s)
	return u
}

type fakeStore struct {
	videoPath string
	replaced  []int64
	calls     int
}

func (f *fakeStore) GetAsset(_ context.Context, id pgtype.UUID) (db.GetAssetForJobRow, error) {
	return db.GetAssetForJobRow{ID: id, OrgID: uuid(rowOrg), VideoPath: pgtype.Text{String: f.videoPath, Valid: true}}, nil
}

func (f *fakeStore) ReplaceHashes(_ context.Context, org, _ pgtype.UUID, hs []int64) error {
	if org.String() != rowOrg {
		panic("wrong org")
	}
	f.calls++
	f.replaced = hs
	return nil
}

func msg(t *testing.T, org string) queue.Message {
	t.Helper()
	b, _ := json.Marshal(map[string]string{"asset_id": assetID, "org_id": org, "video_path": "ignored"})
	return queue.Message{ID: 1, Payload: b}
}

func tmpEntries(t *testing.T) int {
	t.Helper()
	m, _ := filepath.Glob(filepath.Join(os.TempDir(), "hash-asset-*"))
	return len(m)
}

func TestHandleHashesAndCleansUp(t *testing.T) {
	ff := ffmpegPath(t)
	data, err := os.ReadFile("testdata/clip.mp4")
	if err != nil {
		t.Fatal(err)
	}
	files := storage.NewMemStore()
	path := rowOrg + "/clip.mp4"
	files.Put(Bucket, path, data)
	st := &fakeStore{videoPath: path}
	before := tmpEntries(t)
	h := &HashHandler{Files: files, Store: st, FFmpegPath: ff}
	if err := h.Handle(context.Background(), msg(t, otherOrg)); err != nil {
		t.Fatal(err)
	}
	if st.calls != 1 || len(st.replaced) < 2 {
		t.Fatalf("calls=%d hashes=%d", st.calls, len(st.replaced))
	}
	if tmpEntries(t) != before {
		t.Fatal("temp dir leaked")
	}
}

func TestHandleRejectsForeignVideoPath(t *testing.T) {
	files := storage.NewMemStore()
	files.Put(Bucket, otherOrg+"/clip.mp4", []byte("x"))
	st := &fakeStore{videoPath: otherOrg + "/clip.mp4"}
	h := &HashHandler{Files: files, Store: st, FFmpegPath: "ffmpeg-not-used"}
	if err := h.Handle(context.Background(), msg(t, rowOrg)); err != ErrInvalidVideoPath {
		t.Fatalf("err = %v", err)
	}
	if st.calls != 0 {
		t.Fatal("must not persist")
	}
}

func TestHandleCleansUpOnError(t *testing.T) {
	files := storage.NewMemStore()
	path := rowOrg + "/bad.mp4"
	files.Put(Bucket, path, []byte("not a video"))
	st := &fakeStore{videoPath: path}
	before := tmpEntries(t)
	h := &HashHandler{Files: files, Store: st, FFmpegPath: "/nonexistent/ffmpeg"}
	if err := h.Handle(context.Background(), msg(t, rowOrg)); err == nil {
		t.Fatal("want error")
	}
	if tmpEntries(t) != before || st.calls != 0 {
		t.Fatal("temp leaked or persisted")
	}
}

func TestGiveUpOnlyLogs(t *testing.T) {
	h := &HashHandler{}
	if err := h.GiveUp(context.Background(), msg(t, rowOrg), nil); err != nil {
		t.Fatal(err)
	}
}
