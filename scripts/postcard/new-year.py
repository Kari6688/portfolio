"""The New Year postcard's pictures: the Christmas card's own, repainted.

Each picture in public/postcard/pics keeps its drawing. Its sky is found
(whatever joins on to the top edge in the sky's own colour), painted
midnight, and fireworks are let off in it, behind everything that stands in
front of the sky; the rest is cooled and darkened to go with it.

    python3 scripts/postcard/new-year.py [out-dir]
"""
import math, random, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PICS = Path(__file__).resolve().parents[2] / "public/postcard/pics"
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else PICS
GOLD, CREAM, ROSE, ICE = (240, 196, 98), (255, 241, 208), (236, 138, 150), (160, 200, 240)
TOP, LOW = (13, 18, 48), (52, 66, 124)


def flood(ok):
    """The part of a mask that joins on to the top edge."""
    im = Image.fromarray((ok * 255).astype("uint8"))
    pad = Image.new("L", (im.width, im.height + 1), 255)
    pad.paste(im, (0, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    return np.asarray(pad)[1:] == 128


def sky_of(a, tol, close=0, soft=0.8):
    """Sky: near the colour of the top edge. `close` fills in snow that falls in it."""
    ref = np.median(a[: max(4, a.shape[0] // 40)].reshape(-1, 3), axis=0)
    ok = np.sqrt(((a - ref) ** 2).sum(2)) < tol
    if close:
        im = Image.fromarray((ok * 255).astype("uint8"))
        ok = np.asarray(im.filter(ImageFilter.MaxFilter(close)).filter(ImageFilter.MinFilter(close))) > 0
    m = Image.fromarray((flood(ok) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(soft))
    return np.asarray(m, float)[..., None] / 255


def burst(d, x, y, r, col, seed, arms=26):
    """One firework: strokes that thin out and droop, a spark at the end of each."""
    rnd = random.Random(seed)
    for ring, (k, n) in enumerate(((1, arms), (0.6, arms * 2 // 3))):
        for i in range(n):
            t = (i + rnd.uniform(-0.16, 0.16) + ring * 0.5) / n * math.tau
            R = r * k * rnd.uniform(0.86, 1.06)
            c = CREAM if ring else col
            last = None
            for j in range(9):
                u = 0.24 + 0.76 * j / 8
                p = (x + math.cos(t) * R * u, y + math.sin(t) * R * u + r * 0.16 * u * u)
                if last:
                    d.line([last, p], fill=c + (int(110 + 145 * u),), width=max(1, round(r * 0.024 * (1.15 - 0.5 * u))))
                last = p
            s = r * rnd.uniform(0.016, 0.032)
            d.ellipse([last[0] - s, last[1] - s, last[0] + s, last[1] + s], fill=CREAM + (255,))


def fireworks(w, h, shots, trails=True):
    S = 2
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, (x, y, r, col) in enumerate(shots):
        x, y, r = x * w * S, y * h * S, r * w * S
        if trails:
            for j in range(14):
                u = j / 14
                s = max(1, r * 0.012)
                yy = y + r * (0.35 + 1.5 * u)
                xx = x + math.sin(u * 2 + i) * r * 0.05
                d.ellipse([xx - s, yy - s, xx + s, yy + s], fill=col + (int(170 * (1 - u)),))
        burst(d, x, y, r, col, i * 7 + 3)
    im = im.resize((w, h), Image.LANCZOS)
    glow = im.filter(ImageFilter.GaussianBlur(w * 0.02))
    return np.asarray(im, float), np.asarray(glow, float)


def paint(name, tol, shots, close=0, land=(0.62, 0.7, 0.98), lift=0.0, top=TOP, low=LOW, horizon=0.6, trails=True, warm=True):
    a = np.asarray(Image.open(PICS / f"{name}.webp").convert("RGB"), float)
    h, w, _ = a.shape
    m = sky_of(a, tol, close)
    y = np.clip(np.arange(h) / h / horizon, 0, 1)[:, None, None] ** 1.3
    sky = np.array(top) * (1 - y) + np.array(low) * y + np.zeros_like(a)
    # a scatter of small stars
    rnd = np.random.default_rng(5)
    st = Image.new("L", (w, h), 0)
    sd = ImageDraw.Draw(st)
    for _ in range(90):
        sx, sy, sr = rnd.random() * w, rnd.random() ** 1.4 * h * horizon, rnd.uniform(0.5, 1.5) * w / 736
        sd.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=int(rnd.uniform(90, 200)))
    s = np.asarray(st, float)[..., None] / 255
    sky = sky * (1 - s) + np.array(CREAM) * s
    f, g = fireworks(w, h, shots, trails)
    ga = g[..., 3:] / 255 * 0.75
    sky = 255 - (255 - sky) * (255 - g[..., :3] * ga) / 255
    fa = f[..., 3:] / 255
    sky = sky * (1 - fa) + f[..., :3] * fa
    # the land: multiplied down to night, but what glows is left glowing
    n = a * np.array(land) + lift
    if warm:
        glow = np.clip((a[..., :1] - a[..., 2:] - 60) / 70, 0, 1)
        n = n * (1 - glow) + a * glow
    out = n * (1 - m) + sky * m
    im = Image.fromarray(np.clip(out, 0, 255).astype("uint8"))
    im.save(OUT / f"ny-{name}.webp", quality=84, method=6)
    im.thumbnail((120, 240))
    (OUT / "thumb").mkdir(exist_ok=True, parents=True)
    im.save(OUT / "thumb" / f"ny-{name}.webp", quality=80, method=6)


paint("mountain", 70, [(0.36, 0.2, 0.27, GOLD), (0.76, 0.13, 0.17, ROSE), (0.79, 0.3, 0.13, ICE), (0.13, 0.34, 0.1, CREAM)], horizon=0.5)
paint("bridge", 34, [(0.3, 0.17, 0.24, GOLD), (0.82, 0.12, 0.17, ROSE), (0.08, 0.35, 0.12, ICE)], land=(0.42, 0.5, 0.78), horizon=0.75)
paint("hare", 75, [(0.16, 0.1, 0.15, GOLD), (0.6, 0.06, 0.12, ROSE), (0.9, 0.12, 0.13, CREAM)], horizon=0.3, land=(0.66, 0.74, 0.98))
paint("flatiron", 45, [(0.24, 0.12, 0.2, GOLD), (0.8, 0.16, 0.16, ROSE), (0.27, 0.32, 0.11, ICE)], close=5, horizon=0.6, land=(0.6, 0.62, 0.85))
paint("ducks", 60, [(0.62, 0.1, 0.1, GOLD)], horizon=0.4, land=(0.6, 0.68, 0.95))
