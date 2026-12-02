"""Prepare the tri-fold brochure's print images and QR code (print/brochure/assets/).

The brochure is laid out in print/brochure/ and exported by scripts/brochure/export.mjs.
Run this first, only when a photo or the QR link changes, with just the photos that changed (needs Pillow and
numpy; --qr needs segno):

    pip install pillow numpy segno
    python3 scripts/brochure/prepare-assets.py --meal-box cover-photo.png \\
        --kitchen kitchen.png --ingredients ingredients.png --qr

The photos:
  --meal-box     the cover's photo, framed as it fills the cover below the title: from the fold to the right edge
                 and from COVER_PHOTO_TOP_MM down to the foot (100 x 141.2 mm, any resolution). The current one is
                 the owner's (December 2026): a close-up of a steaming black compartment lunch box on a black
                 ground, cut out of their outside page (a 1600 x 1131 render of the A4 side) at the box
                 (1062, 371, 1600, 1131).
  --kitchen      "From Kitchen to Office": cooks in hairnets, masks and gloves (1536x1024)
  --ingredients  "Built on Better Ingredients": fresh produce and whole spices on dark slate (1536x1024)
The kitchen and ingredients photos were generated with the OpenAI image tool (no real photos of these exist yet);
swap in real ones with the same framing when there are some.

Writes (JPEG, so Chromium embeds them as-is and the PDF stays small)
  print/brochure/assets/meal-box.jpg      black shifted to the cover's #231F20 and the top fading into it, with the
                                          3 mm bleed on the right and at the foot (the photo's edges, mirrored)
  print/brochure/assets/kitchen.jpg       foot fading into the middle panel's #FBF7F1
  print/brochure/assets/ingredients.jpg   as it is (the layout cuts it with a wave)
  print/brochure/assets/qr.svg            QR code for the website (vector), with --qr
Everything is baked into the photos — no PDF transparency — so every viewer and print shop sees the same
seamless edges.
"""

import argparse
import os

import numpy as np
from PIL import Image, ImageOps

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "print", "brochure", "assets")

INK = np.array([0x23, 0x1F, 0x20], dtype=np.float32)  # the cover (logo black)
CREAM_LIGHT = np.array([0xFB, 0xF7, 0xF1], dtype=np.float32)  # inside middle panel
LUM = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# The cover photo fills the cover below the title, as in the owner's December 2026 version: 100 mm wide from the
# fold, from 68.8 mm down to the foot (Trifold.tsx › CoverMealBox, COVER_PHOTO_TOP_MM).
COVER_PHOTO_TOP_MM = 68.8
COVER_PHOTO_MM = (100, 210 - COVER_PHOTO_TOP_MM)
BLEED_MM = 3
TOP_FADE = 0.04  # the top 4 % fades into the cover's black, so the photo has no edge where it starts

# Scanning the QR code opens the website.
QR_URL = "https://www.toblakitchen.com"


def save_jpeg(im, name, quality=90):
    path = os.path.join(OUT, name)
    im.save(path, "JPEG", quality=quality, optimize=True, progressive=True, subsampling="4:4:4")
    print(f"  {name:22s} {im.size[0]}x{im.size[1]}  {os.path.getsize(path) // 1024} KB")


def to_image(px):
    return Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def ground_color(px, boxes):
    return np.concatenate([px[y0:y1, x0:x1].reshape(-1, 3) for (x0, y0, x1, y1) in boxes]).mean(0)


def fade(px, color, start, end):
    """Blend rows into `color`, fully at `start` and not at all at `end` (fractions of the height; start > end
    fades the foot)."""
    h = px.shape[0]
    y = (np.arange(h, dtype=np.float32) + 0.5) / h
    weight = 1 - smoothstep(start, end, y) if start < end else smoothstep(end, start, y)
    return px + weight[:, None, None] * (color - px)


def meal_box(path):
    px = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
    h, w, _ = px.shape
    if abs(w / h - COVER_PHOTO_MM[0] / COVER_PHOTO_MM[1]) > 0.01:
        raise SystemExit(f"--meal-box should be framed {COVER_PHOTO_MM[0]} x {COVER_PHOTO_MM[1]:.1f} mm; got {w}x{h} px")
    # the black ground (sampled near the top-left corner, where there is no steam) becomes the cover's black with
    # a screen blend, which keeps the steam's contrast (shifting only the dark pixels would halve it)
    ground = ground_color(px, [(4, 4, w // 4, h // 30)])
    px = np.clip((px - ground) / (255 - ground), 0, 1) * 255
    px = 255 - (255 - px) * (255 - INK) / 255
    px = fade(px, INK, 0.0, TOP_FADE)
    # the bleed on the right and at the foot: the photo's own edges, mirrored (cut off when trimmed)
    b = round(BLEED_MM * w / COVER_PHOTO_MM[0])
    px = np.pad(px, ((0, b), (0, b), (0, 0)), mode="symmetric")
    save_jpeg(to_image(px), "meal-box.jpg", quality=92)


def kitchen(path):
    im = ImageOps.fit(Image.open(path).convert("RGB"), (1536, 1024), Image.LANCZOS)
    px = fade(np.asarray(im, dtype=np.float32), CREAM_LIGHT, 1.0, 0.8)  # melts into the panel at its foot
    save_jpeg(to_image(px), "kitchen.jpg")


def ingredients(path):
    save_jpeg(ImageOps.fit(Image.open(path).convert("RGB"), (1536, 1024), Image.LANCZOS), "ingredients.jpg")


def qr():
    import segno

    code = segno.make(QR_URL, error="m", micro=False)
    rows = [list(r) for r in code.matrix]
    n = len(rows)
    # One filled path, 1 unit per module, no quiet zone (the layout adds the white margin). Each run of
    # dark modules is a rectangle 0.04 taller than a row, so rows overlap and no hairline seams show.
    runs = []
    for y, row in enumerate(rows):
        x = 0
        while x < n:
            if row[x]:
                start = x
                while x < n and row[x]:
                    x += 1
                runs.append(f"M{start} {y}h{x - start}v1.04h-{x - start}z")
            else:
                x += 1
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
        f'<path fill="#231F20" d="{"".join(runs)}"/></svg>\n'
    )
    with open(os.path.join(OUT, "qr.svg"), "w") as f:
        f.write(svg)
    print(f"  qr.svg                 version {code.version}, {n} modules → {QR_URL}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--meal-box", help="the cover's lunch-box photo, framed as it fills the cover below the title")
    ap.add_argument("--kitchen", help="the kitchen photo")
    ap.add_argument("--ingredients", help="the fresh-ingredients photo")
    ap.add_argument("--qr", action="store_true", help="make the QR code for the website")
    args = ap.parse_args()
    if not (args.meal_box or args.kitchen or args.ingredients or args.qr):
        ap.error("nothing to do: give the photos that changed, or --qr")
    os.makedirs(OUT, exist_ok=True)
    print(f"→ {os.path.relpath(OUT, ROOT)}")
    if args.meal_box:
        meal_box(args.meal_box)
    if args.kitchen:
        kitchen(args.kitchen)
    if args.ingredients:
        ingredients(args.ingredients)
    if args.qr:
        qr()


if __name__ == "__main__":
    main()
