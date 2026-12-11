package extract

import (
	"context"
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"fmt"

	"hourglass/worker/internal/schema"
)

//go:embed testdata/extraction.json
var fixtureJSON []byte

func base64Std(b []byte) string { return base64.StdEncoding.EncodeToString(b) }

// FixtureExtractor returns the bundled fixture extraction.
type FixtureExtractor struct{}

// Extract implements Extractor.
func (FixtureExtractor) Extract(context.Context, []byte, string) (schema.RightsExtractionSchemaJson, error) {
	var out schema.RightsExtractionSchemaJson
	if err := json.Unmarshal(fixtureJSON, &out); err != nil {
		return out, fmt.Errorf("extract: fixture: %w", err)
	}
	return out, nil
}

var (
	_ Extractor = FixtureExtractor{}
	_ Extractor = (*AnthropicExtractor)(nil)
)
