package hashing

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func ffmpegPath(t *testing.T) string {
	t.Helper()
	p, err := exec.LookPath("ffmpeg")
	if err != nil {
		if os.Getenv("CI") != "" {
			t.Fatal("ffmpeg is required in CI")
		}
		t.Skip("ffmpeg not installed")
	}
	return p
}

func frames(t *testing.T, ff, video string) []int64 {
	t.Helper()
	files, err := Frames(context.Background(), ff, video, t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	hs, err := HashFrames(files)
	if err != nil {
		t.Fatal(err)
	}
	return hs
}

func TestFrameCount(t *testing.T) {
	ff := ffmpegPath(t)
	files, err := Frames(context.Background(), ff, "testdata/clip.mp4", t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	if n := len(files); n < 2 || n > 4 {
		t.Fatalf("frames = %d, want 3 +/- 1", n)
	}
}

func TestFramesError(t *testing.T) {
	ff := ffmpegPath(t)
	if _, err := Frames(context.Background(), ff, "testdata/missing.mp4", t.TempDir()); err == nil {
		t.Fatal("want error for missing video")
	}
}

func TestReencodedMatchesAndOtherDiffers(t *testing.T) {
	ff := ffmpegPath(t)
	re := filepath.Join(t.TempDir(), "re.mp4")
	out, err := exec.Command(ff, "-hide_banner", "-loglevel", "error", "-i", "testdata/clip.mp4",
		"-vf", "scale=320:240", "-c:v", "libx264", "-crf", "35", "-y", re).CombinedOutput()
	if err != nil {
		t.Fatalf("re-encode: %v: %s", err, out)
	}
	orig, again, other := frames(t, ff, "testdata/clip.mp4"), frames(t, ff, re), frames(t, ff, "testdata/other.mp4")
	if len(orig) != len(again) {
		t.Fatalf("frame counts differ: %d vs %d", len(orig), len(again))
	}
	for i := range orig {
		if d := Distance(orig[i], again[i]); d > 10 {
			t.Errorf("frame %d re-encode distance %d > 10", i, d)
		}
	}
	for i, o := range other {
		for j, c := range orig {
			if d := Distance(o, c); d <= 10 {
				t.Errorf("other[%d] vs clip[%d] distance %d <= 10", i, j, d)
			}
		}
	}
}

func TestInt64RoundTrip(t *testing.T) {
	u := uint64(0xF0F0_0000_0000_0001)
	i := int64(u)
	if i >= 0 {
		t.Fatal("expected negative int64")
	}
	if uint64(i) != u {
		t.Fatal("round trip lost bits")
	}
	if d := Distance(i, int64(0)); d != 9 {
		t.Fatalf("distance = %d, want 9", d)
	}
	if d := Distance(-1, 0); d != 64 {
		t.Fatalf("distance = %d, want 64", d)
	}
}
