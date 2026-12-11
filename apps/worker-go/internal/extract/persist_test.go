package extract

import (
	"context"
	"testing"

	"github.com/jackc/pgx/v5/pgtype"

	"hourglass/worker/internal/db"
)

type fakeQ struct {
	creatorUpserts int
	assets         []string
	terms          []db.InsertUnconfirmedTermParams
	marked         db.MarkContractExtractedParams
}

func (q *fakeQ) InsertCreator(context.Context, db.InsertCreatorParams) (pgtype.UUID, error) {
	return uuid(otherOrg), nil
}
func (q *fakeQ) UpsertCreatorByHandle(context.Context, db.UpsertCreatorByHandleParams) (pgtype.UUID, error) {
	q.creatorUpserts++
	return uuid(otherOrg), nil
}
func (q *fakeQ) InsertAsset(_ context.Context, a db.InsertAssetParams) (db.InsertAssetRow, error) {
	q.assets = append(q.assets, a.Name)
	return db.InsertAssetRow{ID: uuid(contractID), Name: a.Name}, nil
}
func (q *fakeQ) InsertUnconfirmedTerm(_ context.Context, a db.InsertUnconfirmedTermParams) error {
	q.terms = append(q.terms, a)
	return nil
}
func (q *fakeQ) MarkContractExtracted(_ context.Context, a db.MarkContractExtractedParams) error {
	q.marked = a
	return nil
}

func TestPersistExtractionShape(t *testing.T) {
	ex, _ := FixtureExtractor{}.Extract(context.Background(), nil, "")
	ex.Assets = append(ex.Assets, ex.Assets[0]) // duplicate name is deduped
	q := &fakeQ{}
	if err := PersistExtraction(context.Background(), q, uuid(rowOrg), uuid(contractID), ex); err != nil {
		t.Fatal(err)
	}
	if q.creatorUpserts != 1 || len(q.assets) != 2 || len(q.terms) != 2 {
		t.Fatalf("%+v", q)
	}
	if !q.terms[0].AssetID.Valid || q.terms[1].AssetID.Valid {
		t.Fatal("asset linking wrong")
	}
	if q.terms[0].SourcePage != 2 || q.terms[0].SourceQuote == "" || !q.terms[0].StartDate.Valid || q.terms[1].EndDate.Valid {
		t.Fatalf("term = %+v", q.terms[0])
	}
	if q.marked.ID != uuid(contractID) {
		t.Fatal("contract not marked")
	}
}
