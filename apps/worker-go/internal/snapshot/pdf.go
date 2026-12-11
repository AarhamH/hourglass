package snapshot

import (
	"context"
	"fmt"
	"time"

	"github.com/chromedp/cdproto/cdp"
	"github.com/chromedp/cdproto/page"
	"github.com/chromedp/chromedp"
)

// PDFRenderer converts HTML into a PDF.
type PDFRenderer interface {
	PDF(ctx context.Context, html []byte) ([]byte, error)
}

// ChromeRenderer renders PDFs with headless Chrome.
type ChromeRenderer struct {
	// ChromePath overrides executable discovery when set.
	ChromePath string
	// NoSandbox adds --no-sandbox (needed in some containers).
	NoSandbox bool
	// Timeout bounds one render; zero means 60 seconds.
	Timeout time.Duration
}

// PDF implements PDFRenderer.
func (r *ChromeRenderer) PDF(ctx context.Context, html []byte) ([]byte, error) {
	timeout := r.Timeout
	if timeout == 0 {
		timeout = 60 * time.Second
	}
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	opts := append([]chromedp.ExecAllocatorOption{}, chromedp.DefaultExecAllocatorOptions[:]...)
	opts = append(opts, chromedp.Headless)
	if r.ChromePath != "" {
		opts = append(opts, chromedp.ExecPath(r.ChromePath))
	}
	if r.NoSandbox {
		opts = append(opts, chromedp.NoSandbox)
	}
	actx, acancel := chromedp.NewExecAllocator(ctx, opts...)
	defer acancel()
	cctx, ccancel := chromedp.NewContext(actx)
	defer ccancel()

	if err := chromedp.Do(cctx,
		chromedp.Navigate("about:blank"),
		chromedp.Func(func(c context.Context, t *chromedp.Target) error {
			tree, err := cdp.Call(c, t, page.GetFrameTree, cdp.Empty{})
			if err != nil {
				return err
			}
			_, err = cdp.Call(c, t, page.SetDocumentContent, page.SetDocumentContentParams{
				FrameID: tree.FrameTree.Frame.ID,
				HTML:    string(html),
			})
			return err
		}),
	); err != nil {
		return nil, fmt.Errorf("chromedp load html: %w", err)
	}
	out, err := chromedp.Run(cctx, chromedp.PrintToPDF(
		chromedp.PDFPaper(chromedp.PaperA4),
		chromedp.PDFPrintBackground(),
	))
	if err != nil {
		return nil, fmt.Errorf("chromedp pdf: %w", err)
	}
	return out, nil
}

var _ PDFRenderer = (*ChromeRenderer)(nil)
