package extract

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"

	"github.com/jackc/pgx/v5/pgtype"

	"hourglass/worker/internal/queue"
	"hourglass/worker/internal/schema"
	"hourglass/worker/internal/storage"
)

// Queue is the pgmq queue this handler consumes.
const Queue = "extract_contract"

// Bucket holds uploaded contract PDFs.
const Bucket = "contracts"

// maxPDFBytes bounds the download held in memory.
const maxPDFBytes = 32 << 20

// ExtractHandler runs contract extraction jobs.
type ExtractHandler struct {
	Files     storage.Store
	Extractor Extractor
	Store     Store
	Log       *slog.Logger
}

// Handle implements queue.Handler. The contract row's org_id is authoritative;
// the payload's org_id is never trusted.
func (h *ExtractHandler) Handle(ctx context.Context, msg queue.Message) error {
	var job schema.ExtractContractSchemaJson
	if err := json.Unmarshal(msg.Payload, &job); err != nil {
		return fmt.Errorf("decode payload: %w", err)
	}
	var id pgtype.UUID
	if err := id.Scan(job.ContractId); err != nil {
		return fmt.Errorf("invalid contract_id: %w", err)
	}
	row, err := h.Store.GetContract(ctx, id)
	if err != nil {
		return fmt.Errorf("load contract: %w", err)
	}
	if row.ExtractionStatus == "extracted" {
		h.log().Info("contract already extracted, skipping", "contract_id", job.ContractId)
		return nil
	}
	if row.OrgID.String() != job.OrgId {
		h.log().Warn("payload org mismatch, using contract org", "contract_id", job.ContractId)
	}

	body, err := h.Files.Download(ctx, Bucket, row.StoragePath)
	if err != nil {
		return fmt.Errorf("download contract: %w", err)
	}
	defer body.Close()
	pdf, err := io.ReadAll(io.LimitReader(body, maxPDFBytes))
	if err != nil {
		return fmt.Errorf("read contract: %w", err)
	}

	ex, err := h.Extractor.Extract(ctx, pdf, fileName(row.StoragePath))
	if err != nil {
		return err
	}
	return h.Store.Persist(ctx, row.OrgID, row.ID, ex)
}

// GiveUp marks the contract's extraction failed.
func (h *ExtractHandler) GiveUp(ctx context.Context, msg queue.Message, _ error) error {
	var job schema.ExtractContractSchemaJson
	if err := json.Unmarshal(msg.Payload, &job); err != nil {
		return fmt.Errorf("decode payload: %w", err)
	}
	var id pgtype.UUID
	if err := id.Scan(job.ContractId); err != nil {
		return fmt.Errorf("invalid contract_id: %w", err)
	}
	return h.Store.MarkFailed(ctx, id)
}

func (h *ExtractHandler) log() *slog.Logger {
	if h.Log != nil {
		return h.Log
	}
	return slog.Default()
}

func fileName(path string) string {
	for i := len(path) - 1; i >= 0; i-- {
		if path[i] == '/' {
			return path[i+1:]
		}
	}
	return path
}

var _ queue.Handler = (*ExtractHandler)(nil)
