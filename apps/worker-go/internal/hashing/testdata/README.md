# Hashing fixtures

Both clips are 3 s, 160x120, 10 fps, H.264. Regenerate with:

```sh
ffmpeg -y -f lavfi -i testsrc=duration=3:size=160x120:rate=10 \
  -c:v libx264 -preset veryslow -crf 40 -pix_fmt yuv420p -movflags +faststart clip.mp4
ffmpeg -y -f lavfi -i smptebars=duration=3:size=160x120:rate=10 \
  -c:v libx264 -preset veryslow -crf 40 -pix_fmt yuv420p -movflags +faststart other.mp4
```
