// Package hashing extracts frames from asset videos and computes perceptual
// hashes. Hashes only: no detection or recognition of people.
package hashing

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"image/png"
	"math/bits"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strconv"

	"github.com/corona10/goimagehash"
)

// MaxFrames caps the frames extracted per video.
const MaxFrames = 600

// Frames extracts one frame per second of video into outDir and returns the
// PNG paths in order. ffmpeg is run without a shell.
func Frames(ctx context.Context, ffmpegPath, videoPath, outDir string) ([]string, error) {
	cmd := exec.CommandContext(ctx, ffmpegPath,
		"-hide_banner", "-loglevel", "error",
		"-i", videoPath,
		"-vf", "fps=1",
		"-frames:v", strconv.Itoa(MaxFrames),
		filepath.Join(outDir, "f_%05d.png"),
	)
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		return nil, fmt.Errorf("ffmpeg: %w: %s", err, bytes.TrimSpace(stderr.Bytes()))
	}
	files, err := filepath.Glob(filepath.Join(outDir, "f_*.png"))
	if err != nil {
		return nil, err
	}
	sort.Strings(files)
	if len(files) > MaxFrames {
		files = files[:MaxFrames]
	}
	return files, nil
}

// HashFile returns the 64-bit perceptual hash of a PNG, reinterpreted bit for
// bit as int64 so it fits a Postgres bigint.
func HashFile(path string) (int64, error) {
	f, err := os.Open(path)
	if err != nil {
		return 0, err
	}
	defer f.Close()
	img, err := png.Decode(f)
	if err != nil {
		return 0, fmt.Errorf("decode %s: %w", filepath.Base(path), err)
	}
	h, err := goimagehash.PerceptionHash(img)
	if err != nil {
		return 0, err
	}
	return int64(h.GetHash()), nil
}

// Distance is the Hamming distance between two hashes.
func Distance(a, b int64) int { return bits.OnesCount64(uint64(a ^ b)) }

// ErrNoFrames is returned when a video yields no frames.
var ErrNoFrames = errors.New("hashing: no frames extracted")

// HashFrames hashes every file in order.
func HashFrames(files []string) ([]int64, error) {
	out := make([]int64, 0, len(files))
	for _, f := range files {
		h, err := HashFile(f)
		if err != nil {
			return nil, err
		}
		out = append(out, h)
	}
	return out, nil
}
