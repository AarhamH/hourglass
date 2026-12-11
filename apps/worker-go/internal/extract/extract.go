// Package extract turns contract PDFs into structured rights terms.
package extract

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"github.com/anthropics/anthropic-sdk-go"
	"github.com/santhosh-tekuri/jsonschema/v6"

	"hourglass/worker/internal/schema"
)

// Extractor reads a contract PDF and returns the structured rights terms.
type Extractor interface {
	Extract(ctx context.Context, pdf []byte, fileName string) (schema.RightsExtractionSchemaJson, error)
}

const (
	toolName     = "record_rights_terms"
	schemaFile   = "schemas/rights-extraction.schema.json"
	systemPrompt = "You extract creator usage-rights terms from creator-ad contracts. " +
		"Record every distinct usage term you find. For every term, include the verbatim " +
		"source_quote copied exactly from the document and the 1-based source_page where it appears. " +
		"Use null for values the document does not state; never guess."
)

// ErrNoToolOutput means the model response held no matching tool_use block.
var ErrNoToolOutput = errors.New("extract: model response contained no tool output")

// ErrInvalidOutput means the tool input failed schema validation.
var ErrInvalidOutput = errors.New("extract: model output failed validation")

// AnthropicExtractor calls the Anthropic Messages API with a forced tool.
type AnthropicExtractor struct {
	client    anthropic.Client
	model     string
	toolInput anthropic.ToolInputSchemaParam
	validator *jsonschema.Schema
}

// NewAnthropicExtractor builds an extractor from the embedded JSON Schema.
func NewAnthropicExtractor(client anthropic.Client, model string) (*AnthropicExtractor, error) {
	raw, err := schema.Schemas.ReadFile(schemaFile)
	if err != nil {
		return nil, fmt.Errorf("extract: read schema: %w", err)
	}
	doc, err := jsonschema.UnmarshalJSON(strings.NewReader(string(raw)))
	if err != nil {
		return nil, fmt.Errorf("extract: parse schema: %w", err)
	}
	c := jsonschema.NewCompiler()
	if err := c.AddResource("rights-extraction.schema.json", doc); err != nil {
		return nil, fmt.Errorf("extract: add schema: %w", err)
	}
	validator, err := c.Compile("rights-extraction.schema.json")
	if err != nil {
		return nil, fmt.Errorf("extract: compile schema: %w", err)
	}

	var top map[string]any
	if err := json.Unmarshal(raw, &top); err != nil {
		return nil, fmt.Errorf("extract: parse schema: %w", err)
	}
	in := anthropic.ToolInputSchemaParam{ExtraFields: map[string]any{}}
	for k, v := range top {
		switch k {
		case "type":
		case "properties":
			in.Properties = v
		case "required":
			if arr, ok := v.([]any); ok {
				for _, r := range arr {
					if s, ok := r.(string); ok {
						in.Required = append(in.Required, s)
					}
				}
			}
		default:
			in.ExtraFields[k] = v
		}
	}
	return &AnthropicExtractor{client: client, model: model, toolInput: in, validator: validator}, nil
}

// Extract implements Extractor.
func (e *AnthropicExtractor) Extract(ctx context.Context, pdf []byte, fileName string) (schema.RightsExtractionSchemaJson, error) {
	var zero schema.RightsExtractionSchemaJson
	msg, err := e.client.Messages.New(ctx, anthropic.MessageNewParams{
		Model:     anthropic.Model(e.model),
		MaxTokens: 4096,
		System:    []anthropic.TextBlockParam{{Text: systemPrompt}},
		Messages: []anthropic.MessageParam{
			anthropic.NewUserMessage(
				anthropic.NewDocumentBlock(anthropic.Base64PDFSourceParam{Data: base64Std(pdf)}),
				anthropic.NewTextBlock(fmt.Sprintf(
					"Extract the usage-rights terms from this contract (%s) using the %s tool.", fileName, toolName)),
			),
		},
		Tools: []anthropic.ToolUnionParam{{OfTool: &anthropic.ToolParam{
			Name:        toolName,
			Description: anthropic.String("Record the extracted usage-rights terms."),
			InputSchema: e.toolInput,
		}}},
		ToolChoice: anthropic.ToolChoiceUnionParam{OfTool: &anthropic.ToolChoiceToolParam{Name: toolName}},
	})
	if err != nil {
		return zero, fmt.Errorf("extract: anthropic request failed: %w", err)
	}
	for _, block := range msg.Content {
		if block.Type != "tool_use" || block.Name != toolName {
			continue
		}
		return e.decode(block.Input)
	}
	return zero, ErrNoToolOutput
}

func (e *AnthropicExtractor) decode(input json.RawMessage) (schema.RightsExtractionSchemaJson, error) {
	var zero schema.RightsExtractionSchemaJson
	inst, err := jsonschema.UnmarshalJSON(strings.NewReader(string(input)))
	if err != nil {
		return zero, fmt.Errorf("%w: %v", ErrInvalidOutput, err)
	}
	if err := e.validator.Validate(inst); err != nil {
		return zero, fmt.Errorf("%w: %v", ErrInvalidOutput, err)
	}
	var out schema.RightsExtractionSchemaJson
	if err := json.Unmarshal(input, &out); err != nil {
		return zero, fmt.Errorf("%w: %v", ErrInvalidOutput, err)
	}
	return out, nil
}
