package schema

import (
	"bytes"
	"encoding/json"
	"io/fs"
	"os"
	"path/filepath"
	"testing"
)

func read(t *testing.T, path string) []byte {
	t.Helper()
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return b
}

func TestValidExtraction(t *testing.T) {
	var e RightsExtractionSchemaJson
	if err := json.Unmarshal(read(t, "testdata/valid-extraction.json"), &e); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if len(e.Terms) == 0 {
		t.Fatal("expected terms")
	}
}

func TestJobFixtures(t *testing.T) {
	cases := map[string]func() any{
		"extract-contract": func() any { return &ExtractContractSchemaJson{} },
		"hash-asset":       func() any { return &HashAssetSchemaJson{} },
		"snapshot-audit":   func() any { return &SnapshotAuditSchemaJson{} },
	}
	for name, mk := range cases {
		t.Run(name+"/valid", func(t *testing.T) {
			if err := json.Unmarshal(read(t, "testdata/jobs/"+name+".valid.json"), mk()); err != nil {
				t.Fatalf("expected valid: %v", err)
			}
		})
		t.Run(name+"/invalid", func(t *testing.T) {
			if err := json.Unmarshal(read(t, "testdata/jobs/"+name+".invalid.json"), mk()); err == nil {
				t.Fatal("expected error")
			}
		})
	}
}

func TestEmbeddedSchemasMatchSource(t *testing.T) {
	src := filepath.Join("..", "..", "..", "..", "packages", "schema", "schemas")
	n := 0
	err := fs.WalkDir(Schemas, "schemas", func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		n++
		rel, _ := filepath.Rel("schemas", p)
		got, err := Schemas.ReadFile(p)
		if err != nil {
			return err
		}
		if !bytes.Equal(got, read(t, filepath.Join(src, rel))) {
			t.Errorf("%s differs from source; run pnpm --filter @hourglass/schema generate:go", p)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if n != 4 {
		t.Fatalf("expected 4 embedded schemas, got %d", n)
	}
}
