package extract

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"github.com/anthropics/anthropic-sdk-go"
	"github.com/anthropics/anthropic-sdk-go/option"
)

func toolUse(t *testing.T, name string, input string) string {
	t.Helper()
	return `{"id":"msg_1","type":"message","role":"assistant","model":"m","stop_reason":"tool_use",
"usage":{"input_tokens":1,"output_tokens":1},
"content":[{"type":"tool_use","id":"tu_1","name":"` + name + `","input":` + input + `}]}`
}

func fake(t *testing.T, resp string, got *map[string]any) *AnthropicExtractor {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		b, _ := io.ReadAll(r.Body)
		if got != nil {
			_ = json.Unmarshal(b, got)
		}
		w.Header().Set("content-type", "application/json")
		_, _ = w.Write([]byte(resp))
	}))
	t.Cleanup(srv.Close)
	c := anthropic.NewClient(option.WithBaseURL(srv.URL), option.WithAPIKey("test"), option.WithMaxRetries(0))
	e, err := NewAnthropicExtractor(c, "test-model")
	if err != nil {
		t.Fatal(err)
	}
	return e
}

func TestAnthropicExtractorValid(t *testing.T) {
	fx, _ := os.ReadFile("testdata/extraction.json")
	pdf, _ := os.ReadFile("testdata/contract.pdf")
	var req map[string]any
	e := fake(t, toolUse(t, toolName, string(fx)), &req)
	out, err := e.Extract(context.Background(), pdf, "contract.pdf")
	if err != nil {
		t.Fatal(err)
	}
	if out.Creator.Name != "Jane Doe" || len(out.Terms) != 2 {
		t.Fatalf("unexpected output: %+v", out)
	}
	tc := req["tool_choice"].(map[string]any)
	if tc["type"] != "tool" || tc["name"] != toolName {
		t.Fatalf("tool_choice = %v", tc)
	}
	tool := req["tools"].([]any)[0].(map[string]any)
	if tool["name"] != toolName {
		t.Fatalf("tool = %v", tool)
	}
	is := tool["input_schema"].(map[string]any)
	if is["type"] != "object" || is["properties"] == nil || is["additionalProperties"] != false {
		t.Fatalf("input_schema = %v", is)
	}
	content := req["messages"].([]any)[0].(map[string]any)["content"].([]any)
	doc := content[0].(map[string]any)
	src := doc["source"].(map[string]any)
	if doc["type"] != "document" || src["type"] != "base64" || src["media_type"] != "application/pdf" ||
		src["data"] != base64.StdEncoding.EncodeToString(pdf) {
		t.Fatalf("document block = %v", doc)
	}
}

func TestAnthropicExtractorNoToolOutput(t *testing.T) {
	e := fake(t, toolUse(t, "other_tool", `{}`), nil)
	_, err := e.Extract(context.Background(), []byte("x"), "c.pdf")
	if !errors.Is(err, ErrNoToolOutput) {
		t.Fatalf("err = %v", err)
	}
}

func TestAnthropicExtractorInvalidOutput(t *testing.T) {
	e := fake(t, toolUse(t, toolName, `{"creator":{"name":"x","handle":null},"assets":[],"terms":[]}`), nil)
	_, err := e.Extract(context.Background(), []byte("x"), "c.pdf")
	if !errors.Is(err, ErrInvalidOutput) {
		t.Fatalf("err = %v", err)
	}
}

func TestFixtureExtractor(t *testing.T) {
	out, err := FixtureExtractor{}.Extract(context.Background(), nil, "")
	if err != nil || len(out.Terms) != 2 {
		t.Fatalf("out=%+v err=%v", out, err)
	}
}
