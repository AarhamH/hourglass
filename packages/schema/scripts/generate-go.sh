#!/usr/bin/env bash
# Generates Go structs from the JSON Schemas and copies the schema files for go:embed.
set -euo pipefail

GO_JSONSCHEMA_VERSION="v0.21.0"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
out="$here/../../apps/worker-go/internal/schema"
mkdir -p "$out/schemas/jobs"

gen() { # <schema file> <output file>
  (cd "$here/../../apps/worker-go" && go run "github.com/atombender/go-jsonschema@$GO_JSONSCHEMA_VERSION" \
    -p schema -o "$out/$2" "$here/schemas/$1")
}

gen rights-extraction.schema.json rights_extraction.go
gen jobs/extract-contract.schema.json job_extract_contract.go
gen jobs/hash-asset.schema.json job_hash_asset.go
gen jobs/snapshot-audit.schema.json job_snapshot_audit.go

# go-jsonschema maps format:date to a type from its own module (not importable without a new
# dependency, and emitted without the import). Dates stay ISO strings in Go.
sed -i 's/types\.SerializableDate/string/g' "$out/rights_extraction.go"

cp "$here/schemas/rights-extraction.schema.json" "$out/schemas/"
cp "$here"/schemas/jobs/*.schema.json "$out/schemas/jobs/"

# Shared fixtures, so Go and TS tests accept and reject the same inputs.
mkdir -p "$out/testdata/jobs"
cp "$here/src/fixtures/valid-extraction.json" "$out/testdata/"
cp "$here"/src/fixtures/jobs/*.json "$out/testdata/jobs/"
