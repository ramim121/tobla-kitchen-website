"""Export the owner's top-down plate photo into the hero's round plate (section 1).

    python3 scripts/export-hero-plate.py --src /path/to/plate-photo.png

The photo is used as it is: no retouching, colour changes or compositing. The script finds the round plate in the
photo and cuts the largest square centred on it, so the hero's circle shows the whole plate, rim and all, with a
ring of the photo's own slate around it (the photo's corners, outside the circle, are never shown), and the plate
spins about its own centre when the page scrolls (Hero.tsx).

Writes
  src/assets/food/plate-hero-{960,560}.webp   square, centred on the plate (the construction gate uses them too)
Then re-make the share image, which shows the same plate: `npm run share-image` (README › Share image).

Current photo: the owner's top-down shot of the polao platter on slate, the camera original DSC02818.JPG
(5889 x 3926, sRGB, exported from Lightroom; December 2026). It is not kept in the repo. Give the camera original,
not a re-saved copy: an earlier PNG of the same photo was cut down to 256 colours. A photo turned by its EXIF tag is
set upright, and one in another colour space (Adobe RGB, Display P3) is converted to sRGB for the web.
Needs Pillow and numpy.
"""

import argparse
import io
import math
import os

import numpy as np
from PIL import Image, ImageCms, ImageDraw, ImageOps

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "src", "assets", "food")
WIDTHS = (960, 560)
QUALITY = 84
STEP = 4  # find the plate on a 1/4 copy


def load(path):
    """The photo, upright and in sRGB."""
    im = ImageOps.exif_transpose(Image.open(path))
    icc = im.info.get("icc_profile")
    im = im.convert("RGB")
    if icc:
        profile = ImageCms.ImageCmsProfile(io.BytesIO(icc))
        name = ImageCms.getProfileDescription(profile).strip()
        if "srgb" not in name.lower():
            print(f"converting from {name} to sRGB")
            im = ImageCms.profileToProfile(im, profile, ImageCms.createProfile("sRGB"))
    return im


def white_mask(px):
    lo, hi = px.min(2), px.max(2)
    return (lo > 165) & (hi - lo < 50)  # the plate's white (and the white rice on it)


def flood(mask, seed, value):
    """The connected region of `mask` around `seed`, as a boolean array (PIL's flood fill)."""
    im = Image.fromarray(mask.astype(np.uint8) * 255).copy()
    ImageDraw.floodfill(im, seed, value, thresh=0)
    return np.array(im) == value


def find_plate(im):
    """Centre (x, y) and radius of the round plate, in pixels of `im`."""
    small = im.resize((im.width // STEP, im.height // STEP), Image.LANCZOS)
    white = white_mask(np.asarray(small).astype(int))
    h, w = white.shape
    # the biggest white region crossing the middle row is the plate
    best, seen, y = None, np.zeros_like(white), h // 2
    for x in range(w):
        if white[y, x] and not seen[y, x]:
            region = flood(white, (x, y), 128)
            seen |= region
            if best is None or region.sum() > best.sum():
                best = region
    # fill the food in: everything not reachable from the photo's edge
    outside = flood(~best, (0, 0), 64)
    plate = ~outside
    ys, xs = np.nonzero(plate)
    cx, cy = xs.mean(), ys.mean()
    r0 = math.sqrt(plate.sum() / math.pi)
    # the plate's edge along 360 rays from the middle, then a least-squares circle through those points
    edge = []
    for deg in range(360):
        t = math.radians(deg)
        last = None
        for rr in np.arange(r0 * 0.7, r0 * 1.3, 0.5):
            x, y = round(cx + rr * math.cos(t)), round(cy + rr * math.sin(t))
            if 0 <= x < w and 0 <= y < h and plate[y, x]:
                last = (cx + rr * math.cos(t), cy + rr * math.sin(t))
        if last:
            edge.append(last)
    pts = np.array(edge)
    a = np.c_[2 * pts, np.ones(len(pts))]
    sol, *_ = np.linalg.lstsq(a, (pts**2).sum(1), rcond=None)
    fx, fy = sol[0], sol[1]
    fr = math.sqrt(sol[2] + fx**2 + fy**2)
    off = np.abs(np.hypot(pts[:, 0] - fx, pts[:, 1] - fy) - fr).mean()
    if off > fr * 0.01:
        raise SystemExit(f"the plate's edge is not round enough to centre on ({off * STEP:.0f} px off on average)")
    return fx * STEP, fy * STEP, fr * STEP


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", required=True, help="the top-down plate photo")
    args = ap.parse_args()

    im = load(args.src)
    cx, cy, r = find_plate(im)
    half = min(cx, cy, im.width - cx, im.height - cy)  # the largest square centred on the plate
    box = tuple(round(v) for v in (cx - half, cy - half, cx + half, cy + half))
    print(f"plate: centre {cx:.0f}, {cy:.0f}  radius {r:.0f} px  ·  square {box}  ·  slate ring {half / r - 1:.1%} of the radius")
    if half < r:
        raise SystemExit("the plate runs off the photo: no square around it holds the whole plate")
    square = im.crop(box)
    for width in WIDTHS:
        path = os.path.join(OUT, f"plate-hero-{width}.webp")
        square.resize((width, width), Image.LANCZOS).save(path, "WEBP", quality=QUALITY, method=6)
        print(f"  {os.path.relpath(path, ROOT)}  {os.path.getsize(path) // 1024} KB")


if __name__ == "__main__":
    main()
