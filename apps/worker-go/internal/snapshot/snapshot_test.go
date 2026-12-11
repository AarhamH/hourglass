package snapshot

import (
	"context"
	"encoding/json"
	"os"
	"os/exec"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgtype"

	"hourglass/worker/internal/db"
	"hourglass/worker/internal/queue"
	"hourglass/worker/internal/storage"
)

const (
	orgID   = "22222222-2222-2222-2222-222222222222"
	otherID = "33333333-3333-3333-3333-333333333333"
	userID  = "44444444-4444-4444-4444-444444444444"
)

var fixedNow = time.Date(2026, 12, 10, 15, 4, 5, 0, time.UTC)

func uuid(s string) pgtype.UUID {
	var u pgtype.UUID
	_ = u.Scan(s)
	return u
}

func date(y int, m time.Month, d int) pgtype.Date {
	return pgtype.Date{Time: time.Date(y, m, d, 0, 0, 0, 0, time.UTC), Valid: true}
}

func sampleTerms() []db.ListRightsTermsForAuditRow {
	return []db.ListRightsTermsForAuditRow{
		{
			CreatorName: pgtype.Text{String: "Ada & Co", Valid: true}, CreatorHandle: pgtype.Text{String: "@ada", Valid: true},
			AssetName: pgtype.Text{String: "Spring reel", Valid: true}, ContractFileName: "ada.pdf",
			UsageType: "paid", Channels: []string{"meta", "tiktok"},
			StartDate: date(2026, 1, 1), EndDate: date(2026, 12, 31), Exclusivity: true,
			SourceQuote: `Usage "granted" <script>alert(1)</script>`, SourcePage: 3,
			ConfirmedAt: pgtype.Timestamptz{Time: time.Date(2026, 6, 1, 0, 0, 0, 0, time.UTC), Valid: true},
		},
		{ContractFileName: "open.pdf", UsageType: "organic", SourceQuote: "No end", SourcePage: 1},
	}
}

func TestRenderGolden(t *testing.T) {
	got, err := Render(AuditData{OrgName: "Acme <Inc>", Now: fixedNow, Terms: sampleTerms()})
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(got), "<script>") {
		t.Fatal("script not escaped")
	}
	const golden = "testdata/audit.golden.html"
	if os.Getenv("UPDATE_GOLDEN") != "" {
		if err := os.WriteFile(golden, got, 0o644); err != nil {
			t.Fatal(err)
		}
	}
	want, err := os.ReadFile(golden)
	if err != nil {
		t.Fatal(err)
	}
	if string(want) != string(got) {
		t.Fatalf("golden mismatch; rerun with UPDATE_GOLDEN=1\n%s", got)
	}
}

type fakePDF struct{ html []byte }

func (f *fakePDF) PDF(_ context.Context, html []byte) ([]byte, error) {
	f.html = html
	return []byte("%PDF-1.4 fake"), nil
}

type fakeDB struct {
	orgs   []string
	logged []db.InsertAuditLogParams
}

func (f *fakeDB) GetOrgName(_ context.Context, id pgtype.UUID) (string, error) {
	f.orgs = append(f.orgs, id.String())
	return "Acme", nil
}
func (f *fakeDB) ListTerms(_ context.Context, id pgtype.UUID) ([]db.ListRightsTermsForAuditRow, error) {
	f.orgs = append(f.orgs, id.String())
	return sampleTerms(), nil
}
func (f *fakeDB) InsertAuditLog(_ context.Context, p db.InsertAuditLogParams) error {
	f.logged = append(f.logged, p)
	return nil
}

func TestHandlerUploadsAndLogs(t *testing.T) {
	files := storage.NewMemStore()
	fdb := &fakeDB{}
	pdf := &fakePDF{}
	h := &SnapshotHandler{Files: files, Store: fdb, Renderer: pdf, Now: func() time.Time { return fixedNow }}
	payload, _ := json.Marshal(map[string]any{"org_id": orgID, "requested_by": userID})
	if err := h.Handle(context.Background(), queue.Message{Payload: payload}); err != nil {
		t.Fatal(err)
	}
	path := orgID + "/20261210T150405Z.pdf"
	rc, err := files.Download(context.Background(), Bucket, path)
	if err != nil {
		t.Fatalf("expected upload at %s: %v", path, err)
	}
	rc.Close()
	if files.ContentType(Bucket, path) != "application/pdf" {
		t.Fatal("content type")
	}
	for _, o := range fdb.orgs {
		if o != orgID {
			t.Fatalf("queried other org %s", o)
		}
	}
	if len(fdb.logged) != 1 || fdb.logged[0].Path != path || fdb.logged[0].ActorID.String() != userID || fdb.logged[0].OrgID.String() != orgID {
		t.Fatalf("audit log: %+v", fdb.logged)
	}
	if !strings.Contains(string(pdf.html), "Acme") {
		t.Fatal("html missing org")
	}
}

func TestHandlerNullRequester(t *testing.T) {
	fdb := &fakeDB{}
	h := &SnapshotHandler{Files: storage.NewMemStore(), Store: fdb, Renderer: &fakePDF{}, Now: func() time.Time { return fixedNow }}
	payload := []byte(`{"org_id":"` + otherID + `","requested_by":null}`)
	if err := h.Handle(context.Background(), queue.Message{Payload: payload}); err != nil {
		t.Fatal(err)
	}
	if fdb.logged[0].ActorID.Valid {
		t.Fatal("actor should be null")
	}
}

func findChrome() string {
	if p := os.Getenv("WORKER_CHROME_PATH"); p != "" {
		return p
	}
	for _, n := range []string{"google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"} {
		if p, err := exec.LookPath(n); err == nil {
			return p
		}
	}
	return ""
}

func TestChromeRendererPDF(t *testing.T) {
	path := findChrome()
	if path == "" {
		if os.Getenv("CI") != "" {
			t.Fatal("Chrome not found in CI")
		}
		t.Skip("Chrome not found")
	}
	html, err := Render(AuditData{OrgName: "Acme", Now: fixedNow, Terms: sampleTerms()})
	if err != nil {
		t.Fatal(err)
	}
	r := &ChromeRenderer{ChromePath: path, NoSandbox: os.Getenv("CI") != ""}
	out, err := r.PDF(context.Background(), html)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(string(out), "%PDF") {
		t.Fatalf("not a PDF: %q", out[:min(8, len(out))])
	}
}
