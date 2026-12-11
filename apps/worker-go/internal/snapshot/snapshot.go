// Package snapshot renders audit snapshot PDFs.
package snapshot

import (
	"bytes"
	_ "embed"
	"fmt"
	"html/template"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgtype"

	"hourglass/worker/internal/db"
)

//go:embed templates/audit.html.tmpl
var auditTmpl string

var tmpl = template.Must(template.New("audit").Parse(auditTmpl))

// AuditData is the input to Render.
type AuditData struct {
	OrgName string
	Now     time.Time
	Terms   []db.ListRightsTermsForAuditRow
}

type termView struct {
	Creator, Asset, Contract, UsageType, Channels string
	Start, End, DaysRemaining, Exclusive          string
	SourceQuote                                   string
	SourcePage                                    int32
	Confirmed                                     string
	Expired                                       bool
}

type pageView struct {
	OrgName     string
	GeneratedAt string
	Terms       []termView
}

func dash(s string) string {
	if s == "" {
		return "-"
	}
	return s
}

func fmtDate(d pgtype.Date) string {
	if !d.Valid {
		return "-"
	}
	return d.Time.UTC().Format("2006-01-02")
}

// Render produces the audit HTML. Output is auto-escaped and self-contained.
func Render(data AuditData) ([]byte, error) {
	now := data.Now.UTC()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	v := pageView{OrgName: data.OrgName, GeneratedAt: now.Format("2006-01-02 15:04:05 MST")}
	for _, t := range data.Terms {
		tv := termView{
			Creator:     creatorLabel(t),
			Asset:       dash(t.AssetName.String),
			Contract:    t.ContractFileName,
			UsageType:   t.UsageType,
			Channels:    dash(strings.Join(t.Channels, ", ")),
			Start:       fmtDate(t.StartDate),
			End:         fmtDate(t.EndDate),
			SourceQuote: t.SourceQuote,
			SourcePage:  t.SourcePage,
			Exclusive:   "No",
			Confirmed:   "-",
		}
		tv.DaysRemaining = "-"
		if t.EndDate.Valid {
			e := t.EndDate.Time.UTC()
			end := time.Date(e.Year(), e.Month(), e.Day(), 0, 0, 0, 0, time.UTC)
			days := int(end.Sub(today).Hours() / 24)
			tv.DaysRemaining = fmt.Sprintf("%d", days)
			tv.Expired = days < 0
		}
		if t.Exclusivity {
			tv.Exclusive = "Yes"
		}
		if t.ConfirmedAt.Valid {
			tv.Confirmed = t.ConfirmedAt.Time.UTC().Format("2006-01-02")
		}
		v.Terms = append(v.Terms, tv)
	}
	var buf bytes.Buffer
	if err := tmpl.Execute(&buf, v); err != nil {
		return nil, fmt.Errorf("render audit template: %w", err)
	}
	return buf.Bytes(), nil
}

func creatorLabel(t db.ListRightsTermsForAuditRow) string {
	if !t.CreatorName.Valid {
		return "-"
	}
	if t.CreatorHandle.Valid && t.CreatorHandle.String != "" {
		return t.CreatorName.String + " (" + t.CreatorHandle.String + ")"
	}
	return t.CreatorName.String
}
