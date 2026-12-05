"""Builds netlify/plate-data.mjs: the engraving layout for the 100 x 34 mm steel plate, all text as outlines.
Static text is baked into path data; the plate code glyphs are stored so the server can place any code.
Positions are the ink boxes measured from the dimensioned drawing 20261204_steel-plate_v2 (100 x 34 mm, R3,
2 holes of 4.0 mm at x 5 / 95, y 17; 7.0 mm screw heads; graphics at least 2.0 mm from the screw heads)."""
import json, os
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

DISPLAY = "/home/claude/another-life-website/assets/display.ttf"
GF = os.environ.get("PLEX_DIR", "/home/claude/fonts") + "/"  # IBM Plex Mono from github.com/google/fonts (ofl/ibmplexmono)
MONO = GF + "IBMPlexMono-Regular.ttf"
MONOB = GF + "IBMPlexMono-Bold.ttf"

import os
NOKERN = os.environ.get("NOKERN") == "1"
class Font:
    def __init__(self, path):
        self.f = TTFont(path); self.gs = self.f.getGlyphSet(); self.cmap = self.f.getBestCmap()
        self.upm = self.f["head"].unitsPerEm
        self.kern = {}
        if "kern" in self.f and not NOKERN:
            for t in self.f["kern"].kernTables:
                self.kern.update(t.kernTable)
    def glyph(self, ch): return self.cmap[ord(ch)]
    def adv(self, ch): return self.gs[self.glyph(ch)].width
    def k(self, a, b): return self.kern.get((self.glyph(a), self.glyph(b)), 0)

class XPen(BasePen):
    """Collects absolute M/L/C/Z commands after mapping each point through fn."""
    def __init__(self, gs, fn):
        super().__init__(gs); self.fn = fn; self.out = []
    def p(self, pt):
        x, y = self.fn(pt); return f"{x:.3f} {y:.3f}"
    def _moveTo(self, pt): self.out.append("M" + self.p(pt))
    def _lineTo(self, pt): self.out.append("L" + self.p(pt))
    def _curveToOne(self, a, b, c): self.out.append("C" + " ".join(self.p(q) for q in (a, b, c)))
    def _closePath(self): self.out.append("Z")

def layout(font, text, size, ls=0.0):
    """Pen positions (mm along the line) per character, and the line length."""
    s = size / font.upm; x = 0.0; pos = []
    for i, ch in enumerate(text):
        pos.append(x)
        x += font.adv(ch) * s + ls
        if i + 1 < len(text): x += font.k(ch, text[i + 1]) * s
    return pos, x - ls

def ink_extent(font, text, size, ls=0.0):
    """Visible left/right of the ink along the line, from glyph bounds."""
    from fontTools.pens.boundsPen import BoundsPen
    s = size / font.upm; pos, _ = layout(font, text, size, ls); lo, hi = None, None
    for ch, x in zip(text, pos):
        b = BoundsPen(font.gs); font.gs[font.glyph(ch)].draw(b)
        if b.bounds is None: continue
        l, r = x + b.bounds[0] * s, x + b.bounds[2] * s
        lo = l if lo is None else min(lo, l); hi = r if hi is None else max(hi, r)
    return lo, hi

def fit_ls(font, text, size, target):
    """Letter spacing so the visible ink spans exactly `target` mm."""
    lo, hi = ink_extent(font, text, size, 0.0)
    return (target - (hi - lo)) / max(1, len(text) - 1)

def fit_size(font, text, target, ls=0.0):
    """Font size (mm) so the visible ink spans `target` mm."""
    lo, hi = ink_extent(font, text, 10.0, ls); return 10.0 * target / (hi - lo)

def draw(font, text, size, mapping, ls=0.0):
    s = size / font.upm; pos, _ = layout(font, text, size, ls); out = []
    for ch, x0 in zip(text, pos):
        pen = XPen(font.gs, lambda pt, x0=x0: mapping(x0 + pt[0] * s, pt[1] * s))
        font.gs[font.glyph(ch)].draw(pen); out += pen.out
    return "".join(out)

def horiz_left(font, text, size, x_ink, baseline, ls=0.0):
    lo, _ = ink_extent(font, text, size, ls)
    return draw(font, text, size, lambda lx, ly: (x_ink - lo + lx, baseline - ly), ls)

def horiz_center(font, text, size, cx, baseline, ls=0.0):
    lo, hi = ink_extent(font, text, size, ls); off = cx - (lo + hi) / 2
    return draw(font, text, size, lambda lx, ly: (off + lx, baseline - ly), ls)

def vert_center(font, text, size, bx, cy, ls=0.0, sx=1.0):
    """Reads bottom to top; baseline at x = bx; ink centred on y = cy; sx squeezes along the line."""
    lo, hi = ink_extent(font, text, size, ls); start = cy + sx * (lo + hi) / 2
    return draw(font, text, size, lambda lx, ly: (bx - ly, start - sx * lx), ls)


def ink_box(font, text, size, ls=0.0):
    """Ink left/right along the line and top/bottom relative to the baseline (y up), in mm."""
    from fontTools.pens.boundsPen import BoundsPen
    s = size / font.upm; pos, _ = layout(font, text, size, ls); b0 = [None] * 4
    for ch, x in zip(text, pos):
        b = BoundsPen(font.gs); font.gs[font.glyph(ch)].draw(b)
        if b.bounds is None: continue
        l, lo, r, hi = x + b.bounds[0] * s, b.bounds[1] * s, x + b.bounds[2] * s, b.bounds[3] * s
        b0 = [l if b0[0] is None else min(b0[0], l), lo if b0[1] is None else min(b0[1], lo),
              r if b0[2] is None else max(b0[2], r), hi if b0[3] is None else max(b0[3], hi)]
    return b0

def place(font, text, size, x_ink, top_ink=None, baseline=None, ls=0.0, right=False):
    """Left (or right) edge of the ink at x_ink; either the ink top at top_ink or the baseline at `baseline`."""
    l, lo, r, hi = ink_box(font, text, size, ls)
    off = (x_ink - r) if right else (x_ink - l)
    bl = baseline if baseline is not None else top_ink + hi
    return draw(font, text, size, lambda lx, ly: (off + lx, bl - ly), ls)


def vert_bottom(font, text, size, bx, bottom, ls=0.0):
    """Reads bottom to top (letter tops face left); baseline at x = bx; ink starts at y = bottom."""
    lo, hi = ink_extent(font, text, size, ls)
    return draw(font, text, size, lambda lx, ly: (bx - ly, bottom - (lx - lo)), ls)

D, M, MB = Font(DISPLAY), Font(MONO), Font(MONOB)
CAPD, CAPM = 0.714, 0.698   # cap height / size for the display face and Plex Mono
paths = []
TOP, BOT = 5.0, 29.0        # graphics band: 5 mm from the long edges (QR and wordmark span it)

# Wordmark, vertical (reads bottom to top), traced from the logo artwork: left at x 10.5, y 5-29
import cv2, numpy as np
from PIL import Image
_a = Image.open("/home/claude/another-life-website/assets/logo-wordmark.png").split()[3]
_a = _a.crop(_a.getbbox()); W0, H0 = _a.size; UP = 6
_m = (np.array(_a.resize((W0 * UP, H0 * UP), Image.BICUBIC)) > 127).astype(np.uint8) * 255
_cs, _ = cv2.findContours(_m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
LEN = BOT - TOP; THICK = LEN * H0 / W0; LX = 10.5
logo_d = ""
for c in _cs:
    c = cv2.approxPolyDP(c, 0.6, True).reshape(-1, 2)
    if len(c) < 3: continue
    logo_d += "M" + "L".join(f"{LX + (v / UP) / H0 * THICK:.3f} {BOT - (u / UP) / W0 * LEN:.3f}" for u, v in c) + "Z"
print("wordmark x", LX, "-", round(LX + THICK, 2), " y", TOP, "-", BOT)

X = 18.1   # left edge of the text block (measured)
# Block 1: Plex Mono regular caps, fitted so line 1 ink is 31.7 mm wide; baselines 11.7 / 14.8
t1, t2 = "RECYCLED. SUSTAINABLE.", "DANISH DESIGN."
sz = fit_size(M, t1, 31.7)
paths.append(place(M, t1, sz, X, baseline=11.7)); paths.append(place(M, t2, sz, X, baseline=14.8))
print("mono size", round(sz, 3), "cap", round(sz * CAPM, 2))
# Block 2: display caps 2.0 mm, fitted to the measured ink widths; baselines 21.1 / 24.0
sz = 2.0 / CAPD
for t, bl, w in [("MADE FROM WHAT CAME BEFORE.", 21.1, 37.3), ("MADE FOR WHAT COMES NEXT.", 24.0, 33.4)]:
    paths.append(place(D, t, sz, X, baseline=bl, ls=fit_ls(D, t, sz, w)))

# QR 24 mm at x 60-84, y 5-29. Right of it, vertical (reads bottom to top), bottom-aligned with the QR:
# "MY PRODUCT PASSPORT" in Plex Mono bold, then the plate code in Plex Mono regular, same size.
QX, QS = 60.0, 24.0
vsz = fit_size(MB, "MY PRODUCT PASSPORT", 22.5)
cap = vsz * CAPM
B1 = 85.9 + cap            # baseline of the first column (ink 85.9 - 87.3)
B2 = 89.5                  # baseline of the code column (ink ends 10.5 mm from the right edge)
paths.append(vert_bottom(MB, "MY PRODUCT PASSPORT", vsz, B1, BOT))
print("vertical size", round(vsz, 3), "cap", round(cap, 2), "col1", round(B1 - cap, 2), "-", round(B1, 2), "col2", round(B2 - cap, 2), "-", B2)

glyphs = {}
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-":
    pen = XPen(M.gs, lambda pt: (pt[0] * vsz / M.upm, -pt[1] * vsz / M.upm))
    M.gs[M.glyph(ch)].draw(pen); glyphs[ch] = "".join(pen.out)
lead = ink_box(M, "7", vsz)[0]   # left bearing of a typical first character
data = {"w": 100, "h": 34, "static": "".join(paths), "logo": logo_d,
        "qr": {"x": QX, "y": TOP, "s": QS},
        # code glyphs are horizontal (x along the line, y up negative); the server rotates them:
        # plate x = bx + gy, plate y = start - (i * adv + gx)
        "code": {"bx": B2, "start": round(BOT + lead, 4), "adv": round(M.adv("A") * vsz / M.upm, 4), "glyphs": glyphs},
        "guide": {"r": 3.0, "holes": [[5, 17], [95, 17]], "hole": 4.0, "head": 7.0}}
print("code adv", data["code"]["adv"], "-> 7K4M-2QXH ink ends near y", round(BOT - 9 * data["code"]["adv"], 2))
open("/home/claude/another-life-website/netlify/plate-data.mjs", "w").write("// Engraving layout for the 100 x 34 mm steel plate, generated by _source/make_plate.py.\nexport default " + json.dumps(data, separators=(",", ":")) + ";\n")
