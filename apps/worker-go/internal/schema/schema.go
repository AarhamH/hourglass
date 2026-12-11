package schema

import "embed"

// Schemas holds the source JSON Schema files, copied by packages/schema/scripts/generate-go.sh.
//
//go:embed schemas
var Schemas embed.FS
