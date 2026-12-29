# Raster Images and Traced SVGs

Uses `GOOGLE_API_KEY` and `${CLAUDE_PLUGIN_ROOT}/scripts/generate-image.ts` (relative from `references/`: `../../../scripts/generate-image.ts`).

Needs ImageMagick (`magick`); SVG tracing also needs `potrace` and `svgo` (via `bunx`). If `magick` or `potrace` is missing, install with `brew install imagemagick potrace` on macOS or the distro package elsewhere, then continue.

## Contents

- Raster images (`generate-image.ts`)
  - Inspect and fix padding
  - Transparent sprites via green screen
- Vector SVG icons and logos (`potrace` + `svgo`)
  - Make the SVG themeable and tight

## Raster images (`generate-image.ts`)

```bash
bun run "${CLAUDE_PLUGIN_ROOT}/scripts/generate-image.ts" <out.png> "<prompt>" [--size WxH|preset] [--quality 1-100] [--ref in.png] [--model <id>]
```

Default model: `gemini-3.1-flash-image` (Nano Banana 2). With `--size`, the script asks Gemini for the nearest supported aspect ratio at 1K, 2K, or 4K, then `sharp` crops and resizes to the exact target dimensions. Output format follows the extension (`.png`, `.jpg`, `.webp`).

| Option | Meaning |
|---|---|
| `--size WxH` | Exact output dimensions, e.g. `1024x1024` |
| `--size <preset>` | Preset from the table below |
| `--quality 1-100` | Output quality (default `90`) |
| `--ref <image>` | Reference image for edits or transformations ("make the sky more dramatic") |
| `--model <id>` | Alternate Gemini model, e.g. `gemini-nano-banana-2.1` or `gemini-3-pro-image` |

| Preset | Dimensions | Use |
|---|---|---|
| `icon` | 1024x1024 | App icon |
| `adaptive-icon` | 1024x1024 | Android adaptive icon |
| `favicon` | 120x120 | Web favicon |
| `splash` | 1242x2436 | Splash screen |
| `thumbnail` | 400x400 | Small previews |
| `card` | 800x600 | Card images |
| `banner` | 1200x400 | Banners |
| `square` | 512x512 | General square |
| `2k` | 2048x2048 | High-res square |
| `4k` | 4096x4096 | Ultra high-res |

Retina and other high-DPI screens need 2x logical size: a 430x932 logical screen needs `860x1864`.

```bash
S="${CLAUDE_PLUGIN_ROOT}/scripts"
bun run "$S/generate-image.ts" ./icon.png --size icon "Minimalist logo, clean geometric design, white on black"
bun run "$S/generate-image.ts" ./bg.png --size 2k "Mountain landscape at sunset, painterly digital illustration"
bun run "$S/generate-image.ts" ./edited.png --ref ./original.png "Make the sky more dramatic"
```

### Inspect and fix padding

Check dimensions and padding, then read the image back to judge whether it matches the request. Image models add padding; when content does not fill the frame, trim and resize:

```bash
magick IMAGE.png -format "%wx%h" info:                       # dimensions
dims=$(magick IMAGE.png -format "%wx%h" info:)                # padding: canvas vs content
trimmed=$(magick IMAGE.png -fuzz 0% -trim -format "%wx%h" info:)
echo "File: $dims, Content: $trimmed"

magick IMAGE.png -trim +repage -resize 512x512^ -gravity center -extent 512x512 IMAGE.png
```

### Transparent sprites via green screen

Image models cannot produce real transparency. Generate on bright green and chroma-key it out with ImageMagick. Add to the prompt:

- `on a solid bright green (#00FF00) chroma key background`
- `clean edges, no green spill on subject`

Generate `raw.png` into a `mktemp -d` directory, key it into the project, check `srgba`, and remove `$T`:

```bash
T=$(mktemp -d)
bun run "${CLAUDE_PLUGIN_ROOT}/scripts/generate-image.ts" "$T/raw.png" --size 512x512 \
  "<subject>, on a solid bright green (#00FF00) chroma key background, clean edges, no green spill on subject"

magick "$T/raw.png" \
  -fuzz 25% -transparent "#00FF00" \
  -channel alpha -morphology Erode Diamond:1 +channel \
  -trim +repage \
  -resize 512x512^ -gravity center -extent 512x512 \
  ./output.png

magick ./output.png -format "%[channels]" info:   # expect: srgba
rm -rf "$T"
```

| Fuzz | When |
|---|---|
| `15%` | Clean, studio-quality green |
| `25%` | Most AI-generated images (start here) |
| `35%` | Heavy spill, soft or blurry edges |
| `45%+` | Last resort; starts eating subject colors |

`Erode Diamond:N` shrinks alpha by `N` px to remove green fringe: `Diamond:1` light, `Diamond:2` medium, `Diamond:3` heavy (`-channel alpha -morphology Erode Diamond:N +channel`).

## Vector SVG icons and logos (`potrace` + `svgo`)

Render a high-contrast silhouette with Gemini, inspect it, threshold to pure black/white, trace with `potrace`, and optimize with `svgo`. Keep every intermediate file in `$T` (`mktemp -d`); write only the final SVG into the project and `rm -rf "$T"`.

```bash
T=$(mktemp -d)
echo "$T"

# 1. High-contrast source
bun run "${CLAUDE_PLUGIN_ROOT}/scripts/generate-image.ts" "$T/icon-raw.png" --size 1024x1024 \
  "Simple iconic [subject], flat design, centered, white silhouette on black background, no shadows, no gradients"
```

Read `"$T/icon-raw.png"` before tracing; if the silhouette is busy, has gradients, or is off-center, regenerate with a simpler prompt (up to two retries). Then threshold, trace, optimize, and remove `$T` (using the literal printed path if in a new shell):

```bash
# 2. Threshold to pure black and white, convert to PBM
magick "$T/icon-raw.png" -background black -flatten -colorspace gray -threshold 50% -negate "$T/icon-bw.png"
magick "$T/icon-bw.png" "$T/icon.pbm"

# 3. Trace
potrace "$T/icon.pbm" -s -o "$T/icon-traced.svg"

# 4. Optimize into the project
bunx svgo "$T/icon-traced.svg" -o ./icon.svg
rm -rf "$T"
```

### Make the SVG themeable and tight

Replace hard-coded fills with `currentColor` so CSS can recolor the icon, and tighten `viewBox` to the content bounds (rather than leaving the full `0 0 1024 1024` canvas):

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="200 250 630 530" fill="currentColor">
  <path d="..."/>
</svg>
```
