package extract

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"hourglass/worker/internal/db"
	"hourglass/worker/internal/schema"
)

// Store is the persistence the handler needs.
type Store interface {
	GetContract(ctx context.Context, id pgtype.UUID) (db.GetContractForJobRow, error)
	// Persist writes creator, assets and unconfirmed terms and marks the
	// contract extracted, atomically.
	Persist(ctx context.Context, orgID, contractID pgtype.UUID, ex schema.RightsExtractionSchemaJson) error
	MarkFailed(ctx context.Context, id pgtype.UUID) error
}

// PGStore implements Store on a pgx pool.
type PGStore struct{ pool *pgxpool.Pool }

// NewPGStore wraps a pool.
func NewPGStore(pool *pgxpool.Pool) *PGStore { return &PGStore{pool: pool} }

func (s *PGStore) GetContract(ctx context.Context, id pgtype.UUID) (db.GetContractForJobRow, error) {
	return db.New(s.pool).GetContractForJob(ctx, id)
}

func (s *PGStore) MarkFailed(ctx context.Context, id pgtype.UUID) error {
	return db.New(s.pool).MarkContractExtractionFailed(ctx, id)
}

func (s *PGStore) Persist(ctx context.Context, orgID, contractID pgtype.UUID, ex schema.RightsExtractionSchemaJson) error {
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if err := PersistExtraction(ctx, db.New(tx), orgID, contractID, ex); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// Queries is the subset of generated queries PersistExtraction uses.
type Queries interface {
	InsertCreator(ctx context.Context, arg db.InsertCreatorParams) (pgtype.UUID, error)
	UpsertCreatorByHandle(ctx context.Context, arg db.UpsertCreatorByHandleParams) (pgtype.UUID, error)
	InsertAsset(ctx context.Context, arg db.InsertAssetParams) (db.InsertAssetRow, error)
	InsertUnconfirmedTerm(ctx context.Context, arg db.InsertUnconfirmedTermParams) error
	MarkContractExtracted(ctx context.Context, arg db.MarkContractExtractedParams) error
}

// PersistExtraction mirrors apps/web/lib/contracts/persist-extraction.ts.
func PersistExtraction(ctx context.Context, q Queries, orgID, contractID pgtype.UUID, ex schema.RightsExtractionSchemaJson) error {
	var creatorID pgtype.UUID
	var err error
	if h := (*string)(ex.Creator.Handle); h == nil {
		creatorID, err = q.InsertCreator(ctx, db.InsertCreatorParams{OrgID: orgID, Name: ex.Creator.Name})
	} else {
		creatorID, err = q.UpsertCreatorByHandle(ctx, db.UpsertCreatorByHandleParams{
			OrgID: orgID, Name: ex.Creator.Name, Handle: pgtype.Text{String: *h, Valid: true},
		})
	}
	if err != nil {
		return fmt.Errorf("creator upsert failed: %w", err)
	}

	assetIDs := map[string]pgtype.UUID{}
	for _, a := range ex.Assets {
		if _, dup := assetIDs[a.Name]; dup {
			continue
		}
		row, err := q.InsertAsset(ctx, db.InsertAssetParams{
			OrgID: orgID, ContractID: contractID, CreatorID: creatorID, Name: a.Name,
		})
		if err != nil {
			return fmt.Errorf("asset insert failed: %w", err)
		}
		assetIDs[a.Name] = row.ID
	}

	for _, t := range ex.Terms {
		start, err := parseDate(t.StartDate)
		if err != nil {
			return err
		}
		end, err := parseDate(t.EndDate)
		if err != nil {
			return err
		}
		var assetID pgtype.UUID
		if n := (*string)(t.AssetName); n != nil {
			assetID = assetIDs[*n] // zero (NULL) when the name matches no asset
		}
		channels := t.Channels
		if channels == nil {
			channels = []string{}
		}
		if err := q.InsertUnconfirmedTerm(ctx, db.InsertUnconfirmedTermParams{
			OrgID:            orgID,
			ContractID:       contractID,
			AssetID:          assetID,
			UsageType:        string(t.UsageType),
			Channels:         channels,
			StartDate:        start,
			EndDate:          end,
			Exclusivity:      t.Exclusivity,
			ExclusivityScope: text((*string)(t.ExclusivityScope)),
			FeeBasis:         text((*string)(t.FeeBasis)),
			SourceQuote:      t.SourceQuote,
			SourcePage:       int32(t.SourcePage),
		}); err != nil {
			return fmt.Errorf("terms insert failed: %w", err)
		}
	}
	if err := q.MarkContractExtracted(ctx, db.MarkContractExtractedParams{ID: contractID, CreatorID: creatorID}); err != nil {
		return fmt.Errorf("contract update failed: %w", err)
	}
	return nil
}

func text(s *string) pgtype.Text {
	if s == nil {
		return pgtype.Text{}
	}
	return pgtype.Text{String: *s, Valid: true}
}

func parseDate[P ~*string](p P) (pgtype.Date, error) {
	s := (*string)(p)
	if s == nil {
		return pgtype.Date{}, nil
	}
	t, err := time.Parse("2006-01-02", *s)
	if err != nil {
		return pgtype.Date{}, fmt.Errorf("invalid date %q: %w", *s, err)
	}
	return pgtype.Date{Time: t, Valid: true}, nil
}
