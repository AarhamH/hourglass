package hashing

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"os"
	"path/filepath"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"hourglass/worker/internal/db"
	"hourglass/worker/internal/queue"
	"hourglass/worker/internal/schema"
	"hourglass/worker/internal/storage"
)

// Queue is the pgmq queue this handler consumes.
const Queue = "hash_asset"

// Bucket holds uploaded asset videos.
const Bucket = "asset-videos"

// ErrInvalidVideoPath is returned when video_path is outside the asset's org folder.
var ErrInvalidVideoPath = errors.New("hashing: video_path outside org folder")

// Store is the persistence the handler needs.
type Store interface {
	GetAsset(ctx context.Context, id pgtype.UUID) (db.GetAssetForJobRow, error)
	// ReplaceHashes deletes the asset's hashes and inserts the new ones
	// (frame_index 0..n-1) in one transaction.
	ReplaceHashes(ctx context.Context, orgID, assetID pgtype.UUID, hashes []int64) error
}

// PGStore implements Store on a pgx pool.
type PGStore struct{ pool *pgxpool.Pool }

// NewPGStore wraps a pool.
func NewPGStore(pool *pgxpool.Pool) *PGStore { return &PGStore{pool: pool} }

func (s *PGStore) GetAsset(ctx context.Context, id pgtype.UUID) (db.GetAssetForJobRow, error) {
	return db.New(s.pool).GetAssetForJob(ctx, id)
}

func (s *PGStore) ReplaceHashes(ctx context.Context, orgID, assetID pgtype.UUID, hashes []int64) error {
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	q := db.New(tx)
	if err := q.DeleteAssetHashes(ctx, assetID); err != nil {
		return err
	}
	for i, h := range hashes {
		if err := q.InsertAssetHash(ctx, db.InsertAssetHashParams{
			OrgID: orgID, AssetID: assetID, FrameIndex: int32(i), Hash: h,
		}); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

// HashHandler runs hash_asset jobs.
type HashHandler struct {
	Files      storage.Store
	Store      Store
	FFmpegPath string
	Log        *slog.Logger
}

// Handle implements queue.Handler. The asset row's org_id is authoritative.
func (h *HashHandler) Handle(ctx context.Context, msg queue.Message) error {
	var job schema.HashAssetSchemaJson
	if err := json.Unmarshal(msg.Payload, &job); err != nil {
		return fmt.Errorf("decode payload: %w", err)
	}
	var id pgtype.UUID
	if err := id.Scan(job.AssetId); err != nil {
		return fmt.Errorf("invalid asset_id: %w", err)
	}
	row, err := h.Store.GetAsset(ctx, id)
	if err != nil {
		return fmt.Errorf("load asset: %w", err)
	}
	if row.OrgID.String() != job.OrgId {
		h.log().Warn("payload org mismatch, using asset org", "asset_id", job.AssetId)
	}
	if !row.VideoPath.Valid || row.VideoPath.String == "" {
		return errors.New("asset has no video_path")
	}
	videoPath := row.VideoPath.String
	if !strings.HasPrefix(videoPath, row.OrgID.String()+"/") {
		return ErrInvalidVideoPath
	}

	dir, err := os.MkdirTemp("", "hash-asset-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)

	local := filepath.Join(dir, "video"+filepath.Ext(videoPath))
	if err := h.download(ctx, videoPath, local); err != nil {
		return err
	}
	framesDir := filepath.Join(dir, "frames")
	if err := os.Mkdir(framesDir, 0o700); err != nil {
		return err
	}
	files, err := Frames(ctx, h.ffmpeg(), local, framesDir)
	if err != nil {
		return err
	}
	if len(files) == 0 {
		return ErrNoFrames
	}
	hashes, err := HashFrames(files)
	if err != nil {
		return err
	}
	return h.Store.ReplaceHashes(ctx, row.OrgID, row.ID, hashes)
}

func (h *HashHandler) download(ctx context.Context, objPath, dst string) error {
	body, err := h.Files.Download(ctx, Bucket, objPath)
	if err != nil {
		return fmt.Errorf("download video: %w", err)
	}
	defer body.Close()
	f, err := os.OpenFile(dst, os.O_CREATE|os.O_WRONLY|os.O_EXCL, 0o600)
	if err != nil {
		return err
	}
	if _, err := io.Copy(f, body); err != nil {
		f.Close()
		return fmt.Errorf("write video: %w", err)
	}
	return f.Close()
}

// GiveUp only logs; there is no status column to update.
func (h *HashHandler) GiveUp(_ context.Context, msg queue.Message, lastErr error) error {
	h.log().Error("hash_asset job given up", "msg_id", msg.ID, "err", lastErr)
	return nil
}

func (h *HashHandler) ffmpeg() string {
	if h.FFmpegPath != "" {
		return h.FFmpegPath
	}
	return "ffmpeg"
}

func (h *HashHandler) log() *slog.Logger {
	if h.Log != nil {
		return h.Log
	}
	return slog.Default()
}

var _ queue.Handler = (*HashHandler)(nil)
