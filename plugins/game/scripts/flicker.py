#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy>=1.26", "pillow>=10"]
# ///
"""Find flicker and pops in consecutive rendered frames.

A pixel flickers when it jumps one way and straight back, more than once. A pop is a
region whose change from one frame to the next is far above its own normal
change, such as an LOD swap. The result says where to look; a strobe, a spark, or
a muzzle flash is a correct hit that you can ignore. Use steady time steps and at
least ten frames, and compare a fix with the take before it.

Usage: uv run flicker.py FRAME_DIR_OR_FILES... [--out DIR] [--threshold 12]
Exit: 0 nothing found, 1 something to look at, 2 bad input.
"""

import argparse
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

TILE = 64
SUFFIXES = {".png", ".jpg", ".jpeg", ".webp"}


def frame_order(path):
    """Sort 2.png before 10.png."""
    parts = re.split(r"(\d+)", path.name)
    return [int(p) if p.isdigit() else p for p in parts]


def find_frames(paths):
    files, loose = [], []
    for path in map(Path, paths):
        if path.is_dir():
            found = [p for p in path.iterdir() if p.suffix.lower() in SUFFIXES]
            files += sorted(found, key=frame_order)
        else:
            loose.append(path)
    # The shell passes 12.png before 2.png.
    return files + sorted(loose, key=frame_order)


def luma(path):
    with Image.open(path) as image:
        return np.asarray(image.convert("L"), dtype=np.float32)


def tiles(values):
    """Mean of each TILE x TILE block, partial blocks at the edges included."""
    rows = np.arange(0, values.shape[0], TILE)
    cols = np.arange(0, values.shape[1], TILE)
    total = np.add.reduceat(np.add.reduceat(values, rows, axis=0), cols, axis=1)
    ones = np.ones(values.shape, dtype=np.float32)
    count = np.add.reduceat(np.add.reduceat(ones, rows, axis=0), cols, axis=1)
    return total / count


def analyse(files, threshold):
    previous, current = luma(files[0]), luma(files[1])
    if previous.shape != current.shape:
        raise ValueError(f"{files[1].name} has a different size")
    reversals = np.zeros(previous.shape, dtype=np.float32)
    first = current - previous
    changes = [tiles(np.abs(first))]
    # The last change that was big enough to see, so slow flicker counts too.
    last = np.where(np.abs(first) > threshold, first, 0)
    age = np.zeros(previous.shape, dtype=np.int32)
    for path in files[2:]:
        following = luma(path)
        if following.shape != current.shape:
            raise ValueError(f"{path.name} has a different size")
        second = following - current
        visible = np.abs(second) > threshold
        age += 1
        # After a longer gap it is more likely a texture that moves past.
        reversals += visible & (last * second < 0) & (age <= 2)
        last = np.where(visible, second, last)
        age[visible] = 0
        changes.append(tiles(np.abs(second)))
        current = following
    # A thin object that passes by reverses a pixel once. Flicker keeps going.
    reversals[reversals < 2] = 0
    rate = reversals / (len(files) - 2)

    stack = np.stack(changes)
    normal = np.median(stack, axis=0)
    pops = []
    for step, row, col in np.argwhere((stack > 4 * normal + 3)):
        pops.append((float(stack[step, row, col] - normal[row, col]), step, row, col))
    pops.sort(reverse=True)
    return rate, pops


def save_strip(files, middle, row, col, out):
    """Three consecutive crops of one tile, enlarged without smoothing."""
    start = min(max(middle - 1, 0), len(files) - 3)
    strip = Image.new("RGB", (3 * 4 * TILE + 16, 4 * TILE))
    for i in range(3):
        with Image.open(files[start + i]) as image:
            box = (col * TILE, row * TILE, (col + 1) * TILE, (row + 1) * TILE)
            crop = image.convert("RGB").crop(box)
        crop = crop.resize((4 * TILE, 4 * TILE), Image.Resampling.NEAREST)
        strip.paste(crop, (i * (4 * TILE + 8), 0))
    strip.save(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("frames", nargs="+")
    parser.add_argument("--out", type=Path, help="write a heat map and enlarged crops")
    parser.add_argument("--threshold", type=float, default=12, help="0-255 luma step")
    args = parser.parse_args()
    files = find_frames(args.frames)
    if len(files) < 4:
        print("flicker: need at least 4 consecutive frames", file=sys.stderr)
        return 2
    try:
        rate, pops = analyse(files, args.threshold)
    except (OSError, ValueError) as error:
        print(f"flicker: {error}", file=sys.stderr)
        return 2

    blocks = tiles(rate)
    order = np.argsort(blocks, axis=None)[::-1][:5]
    worst = [np.unravel_index(i, blocks.shape) for i in order]
    # One pixel in 200 reversing on every frame is visible as sparkle.
    worst = [(r, c) for r, c in worst if blocks[r, c] > 0.005]

    print(f"{len(files)} frames, {rate.shape[1]}x{rate.shape[0]}")
    print(f"flicker: {100 * (rate > 0).mean():.3f}% of pixels reverse repeatedly")
    for row, col in worst:
        share = 100 * blocks[row, col]
        print(f"  flicker {share:.1f}% at x={col * TILE} y={row * TILE}")
    for size, step, row, col in pops[:5]:
        pair = f"{files[step].name} -> {files[step + 1].name}"
        print(f"  pop {size:.0f} levels at x={col * TILE} y={row * TILE}, {pair}")
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
        heat = np.clip(rate * 4 * 255, 0, 255).astype(np.uint8)
        Image.fromarray(heat).save(args.out / "flicker-map.png")
        for i, (row, col) in enumerate(worst):
            name = args.out / f"flicker-{i + 1}.png"
            save_strip(files, len(files) // 2, row, col, name)
        for i, (_, step, row, col) in enumerate(pops[:5]):
            save_strip(files, step, row, col, args.out / f"pop-{i + 1}.png")
        print(f"crops in {args.out}")
    return 1 if worst or pops else 0


if __name__ == "__main__":
    sys.exit(main())
