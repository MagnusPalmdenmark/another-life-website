"""Plate specification for manufacturers: passport-app/plate-spec.pdf (A4 landscape, 2 pages).

Built from the same numbers as the engraving files (netlify/plate-data.mjs) and drawing 20261204_steel-plate_v2.
Run:  python3 _source/make_plate_spec.py <sample-engrave.svg>
The sample is one engraving file from the generator (…/passport?plate=7K4M-2QX9); it is drawn on page 1.
Needs reportlab and svglib, and IBM Plex Mono in PLEX_DIR (default /home/claude/fonts).
"""
import os, sys, json, re
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.graphics import renderPDF
from svglib.svglib import svg2rlg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLEX = os.environ.get("PLEX_DIR", "/home/claude/fonts")
pdfmetrics.registerFont(TTFont("Mono", f"{PLEX}/IBMPlexMono-Regular.ttf"))
pdfmetrics.registerFont(TTFont("MonoB", f"{PLEX}/IBMPlexMono-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Display", f"{ROOT}/assets/display.ttf"))

# The numbers, read from the generator's layout so this sheet never drifts from the files.
src = open(f"{ROOT}/netlify/plate-data.mjs").read()
P = json.loads(src[src.index("{"):src.rindex("}") + 1])
W, H, G, Q = P["w"], P["h"], P["guide"], P["qr"]
HOLES, HOLE, HEAD, R = G["holes"], G["hole"], G["head"], G["r"]
THICK = 1.0
REV = "2026-12-08"
QR_MODULES = 29  # version 3, level Q, for HTTPS://ID.ANOTHER-LIFE.DK/XXXX-XXXX

INK, MUTE, RED, STEEL = (0.08, 0.07, 0.06), (0.42, 0.39, 0.35), (0.72, 0.16, 0.12), (0.86, 0.86, 0.85)
PW, PH = landscape(A4)
out = f"{ROOT}/passport-app/plate-spec.pdf"
c = canvas.Canvas(out, pagesize=(PW, PH))
c.setTitle("Another Life — steel plate specification")
c.setAuthor("Another Life")
c.setSubject("Steel plate 100 x 34 mm: size, holes, material, marking, files")

def header(page):
    c.setFillColorRGB(*INK)
    c.setFont("Display", 22); c.drawString(15 * mm, PH - 20 * mm, "ANOTHER — LIFE")
    c.setFont("MonoB", 11); c.drawString(15 * mm, PH - 27 * mm, "STEEL PLATE SPECIFICATION · 100 × 34 mm · FOR PLATE MANUFACTURERS")
    c.setFont("Mono", 8.5); c.setFillColorRGB(*MUTE)
    c.drawRightString(PW - 15 * mm, PH - 20 * mm, f"Revision {REV}")
    c.drawRightString(PW - 15 * mm, PH - 25 * mm, f"Page {page} of 2 · all dimensions in mm")
    c.setStrokeColorRGB(*INK); c.setLineWidth(0.6); c.line(15 * mm, PH - 31 * mm, PW - 15 * mm, PH - 31 * mm)
    c.setFont("Mono", 7.5); c.drawString(15 * mm, 10 * mm, "Another Life · hello@another-life.dk · id.another-life.dk")
    c.drawRightString(PW - 15 * mm, 10 * mm, "Questions before production: ask us. Never change the artwork or the codes.")

def plate(ox, oy, s, art, guides=True, dims=False):
    """Plate with top-left at (ox, oy) in points, s = points per mm."""
    X = lambda x: ox + x * s
    Y = lambda y: oy - y * s
    c.setFillColorRGB(*STEEL); c.setStrokeColorRGB(*INK); c.setLineWidth(0.8)
    c.roundRect(X(0), Y(H), W * s, H * s, R * s, stroke=1, fill=1)
    d = svg2rlg(art); f = s / (mm)  # svglib draws mm as points
    d.scale(f, f); d.width *= f; d.height *= f
    renderPDF.draw(d, c, X(0), Y(H))
    for hx, hy in HOLES:
        c.setFillColorRGB(1, 1, 1); c.setStrokeColorRGB(*INK); c.setLineWidth(0.8); c.setDash()
        c.circle(X(hx), Y(hy), HOLE / 2 * s, stroke=1, fill=1)
        if guides:
            c.setStrokeColorRGB(*RED); c.setLineWidth(0.5); c.setDash(2, 1.5)
            c.circle(X(hx), Y(hy), HEAD / 2 * s, stroke=1, fill=0); c.setDash()
            c.setLineWidth(0.3)
            c.line(X(hx - HEAD / 2 - 1.2), Y(hy), X(hx + HEAD / 2 + 1.2), Y(hy))
            c.line(X(hx), Y(hy - HEAD / 2 - 1.2), X(hx), Y(hy + HEAD / 2 + 1.2))
    if dims:
        def arrow(x, y, ang):
            import math
            p = c.beginPath(); a = 0.35
            p.moveTo(x, y)
            p.lineTo(x - 7 * math.cos(ang - a), y - 7 * math.sin(ang - a))
            p.lineTo(x - 7 * math.cos(ang + a), y - 7 * math.sin(ang + a)); p.close()
            c.drawPath(p, stroke=0, fill=1)
        def hdim(x1, x2, yline, label, ext_from=None):
            import math
            c.setStrokeColorRGB(*RED); c.setFillColorRGB(*RED); c.setLineWidth(0.5)
            if ext_from is not None:
                for x in (x1, x2): c.line(X(x), Y(ext_from), X(x), Y(yline) + (3 if yline < ext_from else -3))
            c.line(X(x1), Y(yline), X(x2), Y(yline)); arrow(X(x1), Y(yline), math.pi); arrow(X(x2), Y(yline), 0)
            c.setFont("Mono", 9); c.drawCentredString((X(x1) + X(x2)) / 2, Y(yline) + 3, label)
        def vdim(y1, y2, xline, label, ext_from=None):
            import math
            c.setStrokeColorRGB(*RED); c.setFillColorRGB(*RED); c.setLineWidth(0.5)
            if ext_from is not None:
                for y in (y1, y2): c.line(X(ext_from), Y(y), X(xline) + (3 if xline > ext_from else -3), Y(y))
            c.line(X(xline), Y(y1), X(xline), Y(y2)); arrow(X(xline), Y(y1), math.pi / 2); arrow(X(xline), Y(y2), -math.pi / 2)
            c.saveState(); c.translate(X(xline) - 3, (Y(y1) + Y(y2)) / 2); c.rotate(90)
            c.setFont("Mono", 9); c.drawCentredString(0, 0, label); c.restoreState()
        (hx1, hy), (hx2, _) = HOLES
        hdim(0, W, -8.5, f"{W:g}", ext_from=0)
        hdim(hx1, hx2, -4.5, f"{hx2 - hx1:g} hole centres", ext_from=hy)
        hdim(0, hx1, H + 5, f"{hx1:g}", ext_from=H)
        hdim(Q["x"], Q["x"] + Q["s"], H + 5, f"QR {Q['s']:g} × {Q['s']:g}", ext_from=Q["y"] + Q["s"])
        hdim(W - 10.5, W, H + 10, "10.5 margin", ext_from=H)
        hdim(0, 10.5, H + 10, "10.5 margin", ext_from=H)
        vdim(0, H, -6, f"{H:g}", ext_from=0)
        vdim(0, hy, W + 6, f"{hy:g}", ext_from=hx2 + 2)
        vdim(0, Q["y"], Q["x"] - 3, f"{Q['y']:g}")
        # callouts
        c.setFont("Mono", 8); c.setFillColorRGB(*RED)
        notes = [f"2 × Ø{HOLE:.1f} through", "deburred", "", f"Ø{HEAD:.1f} screw head", "(dashed red):", "no marking inside", "", f"Corners R{R:g}", f"Thickness {THICK:.1f}"]
        for i, t in enumerate(notes): c.drawString(X(W + 11), Y(hy) + 30 - i * 10, t)

art = sys.argv[1] if len(sys.argv) > 1 else "sample-engrave.svg"

# ---------- page 1: the drawing
header(1)
s = 2 * mm
ox = 24 * mm; oy = PH - 55 * mm
c.setFont("MonoB", 9); c.setFillColorRGB(*INK)
c.drawRightString(PW - 15 * mm, PH - 40 * mm, "DRAWING · SCALE 2:1")
plate(ox, oy, s, art, guides=True, dims=True)
# actual size
y1 = 23 * mm
c.setFont("MonoB", 9); c.setFillColorRGB(*INK)
c.drawString(15 * mm, y1 + H * mm + 5 * mm, "ACTUAL SIZE 1:1 · print at 100 %, then check: the plate below measures exactly 100 mm")
plate(15 * mm, y1 + H * mm, mm, art, guides=False)
c.setStrokeColorRGB(*INK); c.setLineWidth(0.5)
c.line(15 * mm, y1 - 4 * mm, 115 * mm, y1 - 4 * mm)
for i in range(0, 101, 10):
    c.line((15 + i) * mm, y1 - 4 * mm, (15 + i) * mm, y1 - (6 if i % 50 == 0 else 5) * mm)
c.setFont("Mono", 7); c.setFillColorRGB(*INK)
for i in (0, 50, 100): c.drawCentredString((15 + i) * mm, y1 - 9 * mm, f"{i} mm" if i == 100 else f"{i}")
# legend
lx = 135 * mm
c.setFont("Mono", 8.5); c.setFillColorRGB(*INK)
legend = [
    "Grey = the steel plate.   Black = laser marking (from the file).",
    "Dashed red = Ø7.0 screw heads: no marking inside, min. 2.0 mm",
    "between a screw head and the nearest marking.",
    "Every plate has its own code and QR code. The code shown",
    "(7K4M-2QX9) is an example; each file carries its own.",
]
for i, t in enumerate(legend): c.drawString(lx, y1 + 28 * mm - i * 5 * mm, t)
c.showPage()

# ---------- page 2: the specification
header(2)
sections = [
    ("PLATE", [
        ("Size", f"{W:.1f} × {H:.1f} mm"),
        ("Material", "Stainless steel"),
        ("Thickness", f"{THICK:.1f} mm"),
        ("Finish", "Brushed, grain along the 100 mm length"),
        ("Corners", f"Radius {R:g} mm, all four"),
        ("Edges", "Deburred, no sharp edges or burrs"),
    ]),
    ("HOLES", [
        ("Holes", f"2 × Ø{HOLE:.1f} mm, through"),
        ("Position", f"Centres {HOLES[0][0]:g} mm from each short edge, {HOLES[0][1]:g} mm from the top edge (centred)"),
        ("Spacing", f"{HOLES[1][0] - HOLES[0][0]:g} mm centre to centre"),
        ("Finish", "Deburred on both sides"),
    ]),
    ("MARKING", [
        ("Method", "Dark laser marking on the brushed face, permanent (e.g. fibre-laser black marking). Not printed."),
        ("Artwork", "Exactly as in the plate's file, 1:1. Do not scale, move, redraw or add anything."),
        ("Colour", "Everything black in the file is marked. Nothing else."),
        ("QR code", f"{Q['s']:g} × {Q['s']:g} mm, {QR_MODULES} × {QR_MODULES} modules of {Q['s'] / QR_MODULES:.2f} mm. Must scan with a phone."),
        ("Clearance", f"Min. 2.0 mm from each Ø{HEAD:.1f} screw head to the marking (built into the files)"),
    ]),
    ("FILES WE SEND", [
        ("Format", "DXF, EPS or SVG (same artwork), one file per plate, in a ZIP per batch. You get a link and download them yourself."),
        ("Name", "Plate_<CODE>_<date>_engrave.dxf, e.g. Plate_7K4M-2QX9_2026-12-08_engrave.dxf"),
        ("Units", f"Millimetres. Document {W:g} × {H:g} mm, origin = top-left corner of the plate"),
        ("Content", "Marking only, as closed filled outlines (no fonts needed); in DXF on layer MARKING. The plate outline and the holes are not in the files: they are on this sheet."),
        ("Unique", "Every file has its own code and QR code. One file = one plate. Never repeat, skip or swap files."),
    ]),
    ("BEFORE DELIVERY", [
        ("QR check", "Scan the first plate of each batch and a few more: each opens id.another-life.dk/<CODE>"),
        ("Code check", "The code next to the QR matches the code in the file name"),
        ("Count", "Number of plates = number of files in the ZIP. Keep each batch separate."),
        ("Mounting", "For reference: pan-head Phillips self-tapping ST3.5 (#6), head Ø7.0, fitted by our workshop"),
    ]),
]
colx = [15 * mm, PW / 2 + 5 * mm]
colw = PW / 2 - 20 * mm
y = [PH - 42 * mm, PH - 42 * mm]
place = [0, 1, 0, 1, 0]

def wrap(text, font, size, width):
    words, lines, cur = text.split(" "), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if pdfmetrics.stringWidth(t, font, size) <= width: cur = t
        else: lines.append(cur); cur = w_
    if cur: lines.append(cur)
    return lines

for (title, rows), col in zip(sections, place):
    x = colx[col]
    c.setFont("MonoB", 9.5); c.setFillColorRGB(*INK); c.drawString(x, y[col], title)
    c.setStrokeColorRGB(*INK); c.setLineWidth(0.5); c.line(x, y[col] - 2.5 * mm, x + colw, y[col] - 2.5 * mm)
    y[col] -= 8 * mm
    for k, v in rows:
        c.setFont("Mono", 8.5); c.setFillColorRGB(*MUTE); c.drawString(x, y[col], k)
        c.setFillColorRGB(*INK)
        lines = wrap(v, "Mono", 8.5, colw - 28 * mm)
        for i, ln in enumerate(lines): c.drawString(x + 28 * mm, y[col] - i * 3.9 * mm, ln)
        y[col] -= (len(lines) * 3.9 + 1.7) * mm
    y[col] -= 3 * mm
c.showPage()
c.save()
print("wrote", out)
