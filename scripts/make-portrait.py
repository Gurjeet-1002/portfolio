"""
Turns a portrait photo (person on a black background) into the map the dotted bust is built from.

    python3 scripts/make-portrait.py path/to/photo.jpg

Writes public/bust/portrait.png (400 x 400):
  red   = brightness of the photo (tone-mapped so dark areas like hair still get some dots)
  green = depth (how far towards the viewer that spot sits; 255 = closest)
  blue  = 255 inside the person, 0 for background

Depth is a "pillow" estimate: the outline of the person is pushed back and the middle puffed forward,
with a little extra relief from the photo's light and shade. Needs only numpy + Pillow.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SIZE = 400
HEAD = (0.5, 0.42, 0.29, 0.36)  # head centre x, y and radius x, y (fractions of the image)
BG_THRESHOLD = 7  # background is pure black; anything brighter (even a dark turban) is the person


def erode(m):
    out = m.copy()
    out[1:, :] &= m[:-1, :]
    out[:-1, :] &= m[1:, :]
    out[:, 1:] &= m[:, :-1]
    out[:, :-1] &= m[:, 1:]
    return out


def distance_inside(mask):
    """Rough distance (in pixels) from each inside pixel to the outline, by repeated erosion."""
    dist = np.zeros(mask.shape, np.float32)
    cur = mask.copy()
    while cur.any():
        dist += cur
        cur = erode(cur)
    return dist


def fill_holes(mask):
    """Background = everything reachable from the image border that is not the person."""
    h, w = mask.shape
    outside = np.zeros_like(mask)
    outside[0, :] = ~mask[0, :]
    outside[:, 0] |= ~mask[:, 0]
    outside[:, -1] |= ~mask[:, -1]
    while True:
        grown = outside.copy()
        grown[1:, :] |= outside[:-1, :]
        grown[:-1, :] |= outside[1:, :]
        grown[:, 1:] |= outside[:, :-1]
        grown[:, :-1] |= outside[:, 1:]
        grown &= ~mask
        if (grown == outside).all():
            return ~outside
        outside = grown


def main(src):
    img = Image.open(src).convert("RGB")
    side = min(img.size)
    img = img.crop(((img.width - side) // 2, 0, (img.width - side) // 2 + side, side)).resize((SIZE, SIZE), Image.LANCZOS)
    rgb = np.asarray(img).astype(np.float32)

    # Person mask
    mask = rgb.max(axis=2) > BG_THRESHOLD
    mask = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
    mask = fill_holes(np.asarray(mask) > 127)

    # Brightness, tone-mapped: lift the darks (turban, beard) so they still show as dots.
    lum = (0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]) / 255
    lum = lum ** 0.55
    lo, hi = np.percentile(lum[mask], [2, 99])
    lum = np.clip((lum - lo) / (hi - lo), 0, 1)

    # Depth. The bottom of the photo cuts through the chest, so the bottom edge is not an outline:
    # pad the mask downwards before measuring distances.
    pad = 120
    padded = np.vstack([mask, np.repeat(mask[-1:, :], pad, axis=0)])
    dist = distance_inside(padded)[:SIZE]
    d = np.clip(dist / 90.0, 0, 1)
    pillow = np.sqrt(1 - (1 - d) ** 2)  # round at the edges, flatter in the middle
    # Fine relief from light and shade (the lit side of the nose, cheeks, folds of the turban).
    blur = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))) / 255
    detail = np.clip(lum - blur, -0.3, 0.3)
    # A rounded dome over the head (turban + face), so the face sits forward of the shoulders
    # and the head looks round when it turns. Centre and size are fractions of the image.
    yy, xx = np.mgrid[0:SIZE, 0:SIZE] / SIZE
    r2 = ((xx - HEAD[0]) / HEAD[2]) ** 2 + ((yy - HEAD[1]) / HEAD[3]) ** 2
    dome = np.sqrt(np.clip(1 - r2, 0, 1))
    depth = np.clip(pillow * 0.55 + dome * 0.35 + blur * 0.06 + detail * 0.25, 0, 1) * mask

    out = np.zeros((SIZE, SIZE, 4), np.uint8)
    out[..., 0] = (lum * mask * 255).astype(np.uint8)
    out[..., 1] = (depth * 255).astype(np.uint8)
    out[..., 2] = mask * 255
    out[..., 3] = 255  # fully opaque so the browser does not alter the colours
    dest = Path(__file__).resolve().parent.parent / "public" / "bust" / "portrait.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, "RGBA").save(dest, optimize=True)
    print(f"wrote {dest} ({dest.stat().st_size // 1024} KB), {mask.mean() * 100:.0f}% person")


if __name__ == "__main__":
    main(sys.argv[1])
