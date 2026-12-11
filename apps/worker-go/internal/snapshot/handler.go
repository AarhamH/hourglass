package snapshot

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"hourglass/worker/internal/db"
	"hourglass/worker/internal/queue"
	"hourglass/worker/internal/schema"
	"hourglass/worker/internal/storage"
)

// Queue is the pgmq queue this handler consumes.
const Queue = "snapshot_audit"

// Bucket holds generated audit PDFs.
const Bucket = "audit-snapshots"

// Store is the persistence the handler needs.
type Store interface {
	GetOrgName(ctx context.Context, orgID pgtype.UUID) (string, error)
	ListTerms(ctx context.Context, orgID pgtype.UUID) ([]db.ListRightsTermsForAuditRow, error)
	InsertAuditLog(ctx context.Context, p db.InsertAuditLogParams) error
}

// PGStore implements Store on a pgx pool.
type PGStore struct{ pool *pgxpool.Pool }

// NewPGStore wraps a pool.
func NewPGStore(pool *pgxpool.Pool) *PGStore { return &PGStore{pool: pool} }

func (s *PGStore) GetOrgName(ctx context.Context, id pgtype.UUID) (string, error) {
	return db.New(s.pool).GetOrgName(ctx, id)
}

func (s *PGStore) ListTerms(ctx context.Context, id pgtype.UUID) ([]db.ListRightsTermsForAuditRow, error) {
	return db.New(s.pool).ListRightsTermsForAudit(ctx, id)
}

func (s *PGStore) InsertAuditLog(ctx context.Context, p db.InsertAuditLogParams) error {
	return db.New(s.pool).InsertAuditLog(ctx, p)
}

// SnapshotHandler runs snapshot_audit jobs.
type SnapshotHandler struct {
	Files    storage.Store
	Store    Store
	Renderer PDFRenderer
	Log      *slog.Logger
	// Now is injectable for tests; defaults to time.Now.
	Now func() time.Time
}

// Handle implements queue.Handler.
func (h *SnapshotHandler) Handle(ctx context.Context, msg queue.Message) error {
	var job schema.SnapshotAuditSchemaJson
	if err := json.Unmarshal(msg.Payload, &job); err != nil {
		return fmt.Errorf("decode payload: %w", err)
	}
	var org pgtype.UUID
	if err := org.Scan(job.OrgId); err != nil {
		return fmt.Errorf("invalid org_id: %w", err)
	}
	var actor pgtype.UUID
	if job.RequestedBy != nil {
		if err := actor.Scan(*job.RequestedBy); err != nil {
			return fmt.Errorf("invalid requested_by: %w", err)
		}
	}
	name, err := h.Store.GetOrgName(ctx, org)
	if err != nil {
		return fmt.Errorf("load org: %w", err)
	}
	terms, err := h.Store.ListTerms(ctx, org)
	if err != nil {
		return fmt.Errorf("load terms: %w", err)
	}
	now := h.now().UTC()
	html, err := Render(AuditData{OrgName: name, Now: now, Terms: terms})
	if err != nil {
		return err
	}
	pdf, err := h.Renderer.PDF(ctx, html)
	if err != nil {
		return err
	}
	path := org.String() + "/" + now.Format("20060102T150405Z") + ".pdf"
	if err := h.Files.Upload(ctx, Bucket, path, "application/pdf", bytes.NewReader(pdf)); err != nil {
		return fmt.Errorf("upload snapshot: %w", err)
	}
	return h.Store.InsertAuditLog(ctx, db.InsertAuditLogParams{OrgID: org, ActorID: actor, Path: path})
}

// GiveUp only logs.
func (h *SnapshotHandler) GiveUp(_ context.Context, msg queue.Message, lastErr error) error {
	h.log().Error("snapshot_audit job given up", "msg_id", msg.ID, "err", lastErr)
	return nil
}

func (h *SnapshotHandler) now() time.Time {
	if h.Now != nil {
		return h.Now()
	}
	return time.Now()
}

func (h *SnapshotHandler) log() *slog.Logger {
	if h.Log != nil {
		return h.Log
	}
	return slog.Default()
}

var _ queue.Handler = (*SnapshotHandler)(nil)
