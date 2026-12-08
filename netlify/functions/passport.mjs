import { getStore } from "@netlify/blobs";
import { MODELS, parseCode, makeCode, yymmNow, validateBatch, validateDetails, statusOf, publicView, staffView, lotKey, lotLabel, parseLotId, validateLot, defaultLotName, lotView, applyLots, validateMaterial, docType, cleanDocName, docView, MAX_DOC_BYTES, DOC_TYPES, makeToken, checkToken, safeEqual, randomToken, sha256, cleanName,
  PLATE_ALPHA, makePlate, parsePlate, plateKey, platePublicView, plateStaffView, lotPublicView } from "../passport-core.mjs";

const ADMIN_COOKIE = "al_admin";   // signed with ADMIN_KEY, 30 days
const DEVICE_COOKIE = "al_device"; // personal phone key from an invite link
const INVITE_DAYS = 7;
const DEVICE_DAYS = 400;
const MAX_PHOTOS = 6;
const MAX_PHOTO_BYTES = 2_500_000;
const PHOTO_ID = /^[a-f0-9]{12}$/;

// Same QR as the app's qrSvg(code, true): uppercase link, alphanumeric mode, level Q, code under the QR.
const QR_HOST = "ID.ANOTHER-LIFE.DK";
// The QR library (same file as passport-app/qrcode.js) is loaded only when a QR file is asked for.
async function qrSvg(code) {
  const { default: qrcode } = await import("../qrcode.cjs");
  const q = qrcode(0, "Q");
  q.addData(`HTTPS://${QR_HOST}/${code}`, "Alphanumeric");
  q.make();
  const n = q.getModuleCount(), quiet = 4, size = n + quiet * 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  const text = `<text x="${size / 2}" y="${size + 3.6}" text-anchor="middle" font-family="IBM Plex Mono, Menlo, monospace" font-size="3.2" letter-spacing="0.5" fill="#000">${code}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size + 6}" shape-rendering="crispEdges"><rect width="${size}" height="${size + 6}" fill="#fff"/><path d="${d}" fill="#000"/>${text}</svg>`;
}

// Engraving plate (100 x 34 mm steel plate): the layout from plate-data.mjs plus this plate's QR (24 mm, no quiet
// zone; the plate is the margin) and its code, vertical beside "SCAN FOR LIFE STORY". Units are millimetres.
// The download is engraving only (black). With guide=true (the on-screen preview) the plate outline, the two
// screw holes and the 7 mm screw heads are drawn in light grey so the layout can be checked; never in the file.
// The engraving of one plate as paths in mm (y down): the traced wordmark (even-odd) and everything else
// (text outlines, QR modules, the code) as one nonzero path. Used for the SVG, DXF and EPS files.
async function plateParts(code, link = `HTTPS://${QR_HOST}/${code}`) {
  const [{ default: qrcode }, { default: P }] = await Promise.all([import("../qrcode.cjs"), import("../plate-data.mjs")]);
  const f = n => (Math.round(n * 1000) / 1000).toString();
  const q = qrcode(0, "Q"); q.addData(link, "Alphanumeric"); q.make();
  const n = q.getModuleCount(), m = P.qr.s / n; let qd = "";
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!q.isDark(r, c)) { c++; continue; }
      let e = c; while (e < n && q.isDark(r, e)) e++;
      qd += `M${f(P.qr.x + c * m)} ${f(P.qr.y + r * m)}h${f((e - c) * m)}v${f(m)}h${f(-(e - c) * m)}Z`;
      c = e;
    }
  }
  // The code reads bottom to top beside the QR: glyph x runs up the plate, glyph y (up = negative) runs left.
  // A space (as in "LOT 2612-01") keeps its place but draws nothing.
  const C = P.code; let cd = "";
  [...code].forEach((ch, i) => {
    if (C.glyphs[ch] === undefined) return;
    cd += C.glyphs[ch].replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${f(C.bx + Number(y))} ${f(C.start - i * C.adv - Number(x))}`);
  });
  return { P, logo: P.logo, main: P.static + qd + cd };
}

async function plateSvg(code, guide = false, link) {
  const { P, logo, main } = await plateParts(code, link);
  const G = P.guide;
  const guides = guide ? `<rect x="0.1" y="0.1" width="${P.w - 0.2}" height="${P.h - 0.2}" rx="${G.r}" fill="none" stroke="#c9c9c9" stroke-width="0.2"/>` +
    G.holes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${G.hole / 2}" fill="none" stroke="#c9c9c9" stroke-width="0.2"/>` +
      `<circle cx="${x}" cy="${y}" r="${G.head / 2}" fill="none" stroke="#c9c9c9" stroke-width="0.15" stroke-dasharray="0.6 0.4"/>`).join("") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${P.w}mm" height="${P.h}mm" viewBox="0 0 ${P.w} ${P.h}"><title>Another Life ${code}</title>${guides}<path fill="#000" fill-rule="evenodd" d="${logo}"/><path fill="#000" fill-rule="nonzero" d="${main}"/></svg>`;
}

// Path data (M, L, C, Z absolute; h, v relative, as made above) to contours: [[{x, y} | {c: [x1, y1, x2, y2, x, y]}...]].
function contours(d) {
  const out = []; let cur = null, x = 0, y = 0;
  const re = /([MLCZhv])([^MLCZhv]*)/g; let m;
  while ((m = re.exec(d))) {
    const a = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
    switch (m[1]) {
      case "M": cur = [{ x: a[0], y: a[1] }]; out.push(cur); x = a[0]; y = a[1]; for (let i = 2; i < a.length; i += 2) { x = a[i]; y = a[i + 1]; cur.push({ x, y }); } break;
      case "L": for (let i = 0; i < a.length; i += 2) { x = a[i]; y = a[i + 1]; cur.push({ x, y }); } break;
      case "h": for (const v of a) { x += v; cur.push({ x, y }); } break;
      case "v": for (const v of a) { y += v; cur.push({ x, y }); } break;
      case "C": for (let i = 0; i < a.length; i += 6) { cur.push({ c: a.slice(i, i + 6) }); x = a[i + 4]; y = a[i + 5]; } break;
      case "Z": if (cur && cur.length) { x = cur[0].x; y = cur[0].y; } break;
    }
  }
  return out.filter(c => c.length > 2);
}

// EPS: real curves, 1 mm = 72/25.4 pt, bounding box = the plate. The wordmark fills even-odd, the rest nonzero.
async function plateEps(code) {
  const { P, logo, main } = await plateParts(code);
  const k = 72 / 25.4, f = n => n.toFixed(4);
  const path = d => contours(d).map(c => {
    let s = `${f(c[0].x)} ${f(c[0].y)} m\n`;
    for (const p of c.slice(1)) s += p.c ? `${p.c.map(f).join(" ")} c\n` : `${f(p.x)} ${f(p.y)} l\n`;
    return s + "h\n";
  }).join("");
  const bw = P.w * k, bh = P.h * k;
  return `%!PS-Adobe-3.0 EPSF-3.0
%%BoundingBox: 0 0 ${Math.ceil(bw)} ${Math.ceil(bh)}
%%HiResBoundingBox: 0 0 ${bw.toFixed(3)} ${bh.toFixed(3)}
%%Title: Another Life plate ${code} - ${P.w} x ${P.h} mm, marking only
%%Creator: id.another-life.dk
%%Pages: 1
%%EndComments
/m { moveto } bind def /l { lineto } bind def /c { curveto } bind def /h { closepath } bind def
gsave
${k} ${k} scale 0 ${P.h} translate 1 -1 scale
0 setgray
newpath
${path(logo)}eofill
newpath
${path(main)}fill
grestore
showpage
%%EOF
`;
}

// DXF (R12, ASCII, mm): every contour as a closed polyline on layer MARKING, curves cut into short straight
// pieces of at most 0.15 mm (on these small letters that stays within about 0.01 mm of the true curve). Laser software fills closed contours; there are no overlaps.
async function plateDxf(code) {
  const { P, logo, main } = await plateParts(code);
  const pts = c => {
    const o = [{ x: c[0].x, y: c[0].y }];
    for (const p of c.slice(1)) {
      if (!p.c) { o.push(p); continue; }
      const [x0, y0] = [o[o.length - 1].x, o[o.length - 1].y], [x1, y1, x2, y2, x3, y3] = p.c;
      const len = Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
      const n = Math.max(2, Math.ceil(len / 0.15));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        o.push({ x: u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, y: u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3 });
      }
    }
    const last = o[o.length - 1];
    if (Math.abs(last.x - o[0].x) < 1e-6 && Math.abs(last.y - o[0].y) < 1e-6) o.pop();
    return o;
  };
  const f = n => (Math.round(n * 1000) / 1000).toString();
  let e = "";
  for (const c of [...contours(logo), ...contours(main)]) {
    e += "0\nPOLYLINE\n8\nMARKING\n66\n1\n70\n1\n10\n0.0\n20\n0.0\n30\n0.0\n";
    for (const p of pts(c)) e += `0\nVERTEX\n8\nMARKING\n10\n${f(p.x)}\n20\n${f(P.h - p.y)}\n`;
    e += "0\nSEQEND\n8\nMARKING\n";
  }
  return `999\nAnother Life plate ${code} - ${P.w} x ${P.h} mm, millimetres, marking only (plate outline and holes are on the specification)\n` +
    `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n9\n$MEASUREMENT\n70\n1\n` +
    `9\n$EXTMIN\n10\n0.0\n20\n0.0\n30\n0.0\n9\n$EXTMAX\n10\n${P.w}\n20\n${P.h}\n30\n0.0\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n1\n0\nLAYER\n2\nMARKING\n70\n0\n62\n7\n6\nCONTINUOUS\n0\nENDTAB\n0\nENDSEC\n` +
    `0\nSECTION\n2\nENTITIES\n${e}0\nENDSEC\n0\nEOF\n`;
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

// Production keeps its own store; previews and branch deploys never touch real data.
function store(context) {
  const name = context?.deploy?.context === "production" ? "passport" : "passport-preview";
  return getStore({ name, consistency: "strong" });
}

// Test login (username "test", password "test") works only on previews and branch deploys, never in production.
const isProd = context => context?.deploy?.context === "production";
function adminSecret(context) {
  return Netlify.env.get("ADMIN_KEY") || (isProd(context) ? null : "al-preview-test-only");
}

// Who is calling: { admin: true, name: "Admin" }, { id, name, workshopId } for workshop staff, or null.
async function whoAmI(db, context) {
  const secret = adminSecret(context);
  if (secret && (await checkToken(secret, context.cookies.get(ADMIN_COOKIE)))) return { admin: true, name: "Admin" };
  const dev = context.cookies.get(DEVICE_COOKIE);
  if (!dev) return null;
  const userId = await db.get(`devices/${await sha256(dev)}`);
  if (!userId) return null;
  const user = await db.get(`users/${userId}`, { type: "json" });
  return user && user.active ? { id: user.id, name: user.name, workshopId: user.workshopId || null } : null;
}

// Workshop staff see and change only their own workshop's batches. Someone not yet placed in a
// workshop sees only the batches they made themselves. Admin sees everything.
function canSee(me, b) {
  if (!me || !b) return false;
  if (me.admin) return true;
  return me.workshopId ? b.workshopId === me.workshopId : b.createdById === me.id;
}

async function readAll(db, prefix) {
  const { blobs } = await db.list({ prefix });
  const items = [];
  for (let i = 0; i < blobs.length; i += 50) {
    const chunk = await Promise.all(blobs.slice(i, i + 50).map(b => db.get(b.key, { type: "json" })));
    items.push(...chunk.filter(Boolean));
  }
  return items;
}
// id -> name of every workshop
async function workshopNames(db) {
  const ws = await readAll(db, "workshops/");
  return Object.fromEntries(ws.filter(w => w.active).map(w => [w.id, w.name]));
}
async function loadBatch(db, code) {
  const p = parseCode(String(code || ""));
  if (p.error) return null;
  return db.get(`batch/${p.code}`, { type: "json" });
}

// A batch code (AL-2610-03-Q) or a plate code (7K4M-2QXH). Returns { code, plate: true, key } for plates.
function anyCode(input) {
  const b = parseCode(String(input || ""));
  if (!b.error) return b;
  const p = parsePlate(input);
  if (!p.error) return { ...p, plate: true };
  return { error: b.error === "check" || p.error === "check" ? "check" : "format" };
}
// Staff see a plate once their workshop (or they) linked it; admin sees all. Blank plates belong to no one yet.
function canSeePlate(me, p) {
  if (!me || !p) return false;
  if (me.admin) return true;
  return me.workshopId ? p.workshopId === me.workshopId : p.linkedById === me.id;
}
// Codes of the batches and plates that use a lot
const usedBy = (n, batches, plates) => [...batches.filter(b => (b.lots || []).includes(n)).map(b => b.code), ...plates.filter(p => (p.lots || []).includes(n)).map(p => p.code)];
// A history line on a plate. Lines are only ever added, never changed or removed.
const logLine = (me, text, extra = {}) => ({ at: new Date().toISOString(), by: me?.name || null, text, ...extra });

// Every lot by number
async function allLots(db) {
  return Object.fromEntries((await readAll(db, "lots/")).map(l => [l.n, l]));
}
async function lotsFor(db, b) {
  const out = {};
  for (const n of b.lots || []) { const l = await db.get(lotKey(n), { type: "json" }); if (l) out[n] = l; }
  return out;
}
// Checks a list of lot numbers from a form: each must exist and belong to the batch's workshop.
async function checkLots(db, me, list, workshopId) {
  if (!Array.isArray(list)) return { lots: [] };
  const ns = [...new Set(list.map(parseLotId).filter(n => n != null))].slice(0, 8);
  for (const n of ns) {
    const l = await db.get(lotKey(n), { type: "json" });
    if (!l) return { error: "lot" };
    if (!me.admin && !canSee(me, l)) return { error: "lot" };
    if (me.admin && workshopId && l.workshopId && l.workshopId !== workshopId) return { error: "lot-workshop" };
  }
  return { lots: ns };
}

// Before a batch or lot is changed, the old version is kept, so a mistake can always be undone.
async function keepHistory(db, kind, id, prev) {
  if (prev) await db.setJSON(`history/${kind}/${id}/${new Date().toISOString()}`, prev);
}

// The export key lets the Google Sheet copy everything and rebuild the site from it.
function exportKeyOk(req, context) {
  const key = Netlify.env.get("EXPORT_KEY") || (isProd(context) ? null : "preview-export-key");
  const got = req.headers.get("x-export-key") || "";
  return Boolean(key && got && safeEqual(got, key));
}

// Saves a JPEG sent as base64. Returns { id } or { error }.
async function savePhoto(db, prefix, image) {
  let bytes;
  try { bytes = Buffer.from(String(image || ""), "base64"); } catch { return { error: "photo" }; }
  if (bytes.length < 100 || bytes.length > MAX_PHOTO_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) return { error: "photo" };
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  await db.set(`${prefix}/${id}`, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  return { id };
}

// Unbiased random whole number from min to max (inclusive).
function randomInt(min, max) {
  const span = max - min + 1, limit = Math.floor(0x100000000 / span) * span, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= limit);
  return min + (a[0] % span);
}

// YYMMNN from the arrival date (or this month in Jakarta) and 2 random digits, 10–99.
function lotNumber(arrived) {
  const yymm = /^\d{4}-\d{2}/.test(arrived || "") ? arrived.slice(2, 4) + arrived.slice(5, 7) : yymmNow();
  return Number(yymm + String(randomInt(10, 99)));
}

async function newInvite(db, user) {
  if (user.inviteHash) await db.delete(`invites/${user.inviteHash}`);
  const token = randomToken();
  const hash = await sha256(token);
  await db.setJSON(`invites/${hash}`, { userId: user.id, expires: Date.now() + INVITE_DAYS * 864e5 });
  user.inviteHash = hash;
  user.inviteExpires = Date.now() + INVITE_DAYS * 864e5;
  return token;
}

const userView = u => ({ id: u.id, name: u.name, active: u.active, created: u.created, joined: u.joined || null, workshopId: u.workshopId || null, waiting: Boolean(u.inviteHash) && (u.inviteExpires || 0) > Date.now() });

export default async (req, context) => {
  const url = new URL(req.url);
  const db = store(context);

  if (req.method === "GET") {
    if (url.searchParams.has("code")) {
      const p = anyCode(url.searchParams.get("code"));
      if (p.error) return json({ error: p.error }, 400);
      if (p.plate) {
        const pl = await db.get(plateKey(p.key), { type: "json" });
        if (!pl) return json({ error: "none" }, 404);
        return json({ plate: platePublicView(pl, pl.status === "public" ? await lotsFor(db, pl) : {}) });
      }
      const b = await db.get(`batch/${p.code}`, { type: "json" });
      if (!b) return json({ error: "none" }, 404);
      return json({ batch: publicView(applyLots(b, await lotsFor(db, b))) });
    }
    if (url.searchParams.has("lotpass")) {
      // The public passport of a wood lot: what anyone sees when they scan the plate on a piece made from it.
      const n = parseLotId(url.searchParams.get("lotpass"));
      const l = n == null ? null : await db.get(lotKey(n), { type: "json" });
      if (!l) return json({ error: "none" }, 404);
      return json({ plate: lotPublicView(l) });
    }
    if (url.searchParams.has("photo")) {
      const [c, id] = String(url.searchParams.get("photo")).split("/");
      const p = anyCode(c || "");
      if (p.error || !PHOTO_ID.test(id || "")) return json({ error: "none" }, 404);
      if (p.plate) {
        // A plate's photos are public only once its story is approved; staff always see them.
        const pl = await db.get(plateKey(p.key), { type: "json" });
        if (!pl || !(pl.photos || []).includes(id)) return json({ error: "none" }, 404);
        if (pl.status !== "public" && !exportKeyOk(req, context) && !(await whoAmI(db, context))) return json({ error: "none" }, 404);
      }
      const img = await db.get(p.plate ? `pphoto/${p.key}/${id}` : `photo/${p.code}/${id}`, { type: "arrayBuffer" });
      if (!img) return json({ error: "none" }, 404);
      return new Response(img, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
    }
    if (url.searchParams.has("qr")) {
      // The QR code for a batch or plate as an SVG file, exactly as the factory form downloads it.
      // It's made from the code alone, so it's public: the code is printed under every QR anyway.
      const p = anyCode(url.searchParams.get("qr"));
      if (p.error) return json({ error: p.error }, 400);
      return new Response(await qrSvg(p.code), { headers: { "content-type": "image/svg+xml", "content-disposition": `inline; filename="${p.code}.svg"`, "cache-control": "public, max-age=31536000, immutable" } });
    }
    if (url.searchParams.has("plate")) {
      // The engraving file: 100 x 34 mm steel plate, marking only, all text as outlines. fmt=svg (default),
      // dxf or eps: same artwork, for whatever the plate maker's laser software opens.
      const p = anyCode(url.searchParams.get("plate"));
      if (p.error) return json({ error: p.error }, 400);
      const view = url.searchParams.has("view"), fmt = ["dxf", "eps"].includes(url.searchParams.get("fmt")) ? url.searchParams.get("fmt") : "svg";
      const body = fmt === "dxf" ? await plateDxf(p.code) : fmt === "eps" ? await plateEps(p.code) : await plateSvg(p.code, view);
      const type = { svg: "image/svg+xml", dxf: "application/dxf", eps: "application/postscript" }[fmt];
      let name;
      if (p.plate) {
        // Plates: Plate_7K4M-2QXH_2026-11-10_engrave.svg (the day the code was made)
        const pl = await db.get(plateKey(p.key), { type: "json" });
        const day = pl && pl.made ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(pl.made)) : "";
        name = ["Plate", p.code, day, "engrave"].filter(Boolean).join("_");
      } else {
        // File name with product and date, e.g. Sun-Lounger_AL-2610-976-B_2026-10-27_engrave.svg
        const b = await db.get(`batch/${p.code}`, { type: "json" });
        const product = b ? String(b.model || "").replace(/^The\s+/i, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") : "";
        const day = b && b.made ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(b.made)) : "";
        name = [product, p.code, day, "engrave"].filter(Boolean).join("_");
      }
      return new Response(body, { headers: { "content-type": type, "content-disposition": `${view && fmt === "svg" ? "inline" : "attachment"}; filename="${name}.${fmt}"`, "cache-control": "no-store" } });
    }
    if (url.searchParams.has("lphoto")) {
      // Lot photos are public only when the lot allows it; staff and the export key always see them.
      const [ln, id] = String(url.searchParams.get("lphoto")).replace(/^L/i, "").split("/");
      const n = parseLotId(ln);
      if (n == null || !PHOTO_ID.test(id || "")) return json({ error: "none" }, 404);
      const lot = await db.get(lotKey(n), { type: "json" });
      if (!lot || !(lot.photos || []).includes(id)) return json({ error: "none" }, 404);
      if (lot.publicPhotos === false && !exportKeyOk(req, context) && !(await whoAmI(db, context))) return json({ error: "none" }, 404);
      const img = await db.get(`lphoto/${n}/${id}`, { type: "arrayBuffer" });
      if (!img) return json({ error: "none" }, 404);
      return new Response(img, { headers: { "content-type": "image/jpeg", "cache-control": lot.publicPhotos === false ? "private, no-store" : "public, max-age=31536000, immutable" } });
    }
    if (url.searchParams.has("ldoc")) {
      // A lot document: staff of that lot's workshop, admin, or the export key.
      const [ln, id] = String(url.searchParams.get("ldoc")).split("/");
      const n = parseLotId(ln);
      if (n == null || !PHOTO_ID.test(id || "")) return json({ error: "none" }, 404);
      const lot = await db.get(lotKey(n), { type: "json" });
      const doc = lot && (lot.docs || []).find(d => d.id === id);
      if (!doc) return json({ error: "none" }, 404);
      if (!exportKeyOk(req, context) && !canSee(await whoAmI(db, context), lot)) return json({ error: "none" }, 404);
      const file = await db.get(`ldoc/${n}/${id}`, { type: "arrayBuffer" });
      if (!file) return json({ error: "none" }, 404);
      return new Response(file, { headers: { "content-type": doc.type, "content-disposition": `${url.searchParams.has("download") ? "attachment" : "inline"}; filename="${doc.name.replace(/"/g, "")}"`, "cache-control": "private, no-store" } });
    }
    if (url.searchParams.has("export")) {
      // Everything, for the master Google Sheet and the "Download everything" button.
      const me = exportKeyOk(req, context) ? { admin: true } : await whoAmI(db, context);
      if (!me?.admin) return json({ error: "auth" }, 401);
      const [batches, lotsByN, workshops, plates, deleted] = await Promise.all([readAll(db, "batch/"), allLots(db), readAll(db, "workshops/"), readAll(db, "plate/"), readAll(db, "trash/plate/")]);
      const names = Object.fromEntries(workshops.filter(w => w.active).map(w => [w.id, w.name]));
      batches.sort((a, b) => (a.made || "").localeCompare(b.made || ""));
      plates.sort((a, b) => (a.made || "").localeCompare(b.made || "") || a.code.localeCompare(b.code));
      const lots = Object.values(lotsByN).sort((a, b) => a.n - b.n);
      return json({ exported: new Date().toISOString(), site: url.origin, version: 2,
        workshops: workshops.map(w => ({ id: w.id, name: w.name, active: w.active, created: w.created })),
        lots: lots.map(l => ({ ...lotView(l, names, usedBy(l.n, batches, plates)) })),
        batches: batches.map(b => ({ ...staffView(applyLots(b, lotsByN), names), createdById: b.createdById || null })),
        plates: plates.map(p => ({ ...plateStaffView(p, lotsByN, names), linkedById: p.linkedById || null })),
        deletedPlates: deleted.map(p => ({ ...plateStaffView(p, lotsByN, names), linkedById: p.linkedById || null, deleted: p.deleted || null, deletedBy: p.deletedBy || null })) });
    }
    if (url.searchParams.has("me")) {
      const me = await whoAmI(db, context);
      const ws = me?.workshopId ? await db.get(`workshops/${me.workshopId}`, { type: "json" }) : null;
      return json({ staff: Boolean(me), admin: Boolean(me?.admin), name: me?.name || null, workshopId: me?.workshopId || null, workshop: ws?.name || null,
        adminReady: Boolean(Netlify.env.get("ADMIN_KEY")), testLogin: !isProd(context) });
    }
    if (url.searchParams.has("list") || url.searchParams.has("batches")) {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const [items, names, lotsByN] = await Promise.all([readAll(db, "batch/"), workshopNames(db), allLots(db)]);
      let mine = items.filter(b => canSee(me, b)).map(b => applyLots(b, lotsByN));
      mine.sort((a, b) => (b.made || "").localeCompare(a.made || ""));
      if (url.searchParams.has("list")) mine = mine.filter(b => statusOf(b) === "draft").concat(mine.filter(b => statusOf(b) !== "draft").slice(0, 30));
      return json({ batches: mine.map(b => staffView(b, names)) });
    }
    if (url.searchParams.has("staff")) {
      // One batch with all details, for the edit screen
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const b = await loadBatch(db, url.searchParams.get("staff"));
      if (!b || !canSee(me, b)) return json({ error: "none" }, 404);
      return json({ batch: staffView(applyLots(b, await lotsFor(db, b)), await workshopNames(db)) });
    }
    if (url.searchParams.has("lots")) {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const [lotsByN, names, batches, plates] = await Promise.all([allLots(db), workshopNames(db), readAll(db, "batch/"), readAll(db, "plate/")]);
      const lots = Object.values(lotsByN).filter(l => canSee(me, l)).sort((a, b) => b.n - a.n);
      // The list leaves out the material record (it can be long); a single lot (?lot=) has it all.
      return json({ lots: lots.map(l => ({ ...lotView(l, names, usedBy(l.n, batches, plates)), material: undefined, notes: undefined })) });
    }
    if (url.searchParams.has("lot")) {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const n = parseLotId(url.searchParams.get("lot"));
      const l = n == null ? null : await db.get(lotKey(n), { type: "json" });
      if (!l || !canSee(me, l)) return json({ error: "none" }, 404);
      const batches = (await readAll(db, "batch/")).filter(b => (b.lots || []).includes(n));
      const plates = (await readAll(db, "plate/")).filter(p => (p.lots || []).includes(n));
      plates.sort((a, b) => (b.linked || "").localeCompare(a.linked || ""));
      return json({ lot: lotView(l, await workshopNames(db), [...batches.map(b => b.code), ...plates.map(p => p.code)]),
        batches: batches.map(b => ({ code: b.code, model: b.model, qty: b.qty, made: b.made })),
        plates: plates.map(p => ({ code: p.code, status: p.status, linked: p.linked, linkedBy: p.linkedBy || null })) });
    }
    if (url.searchParams.has("share")) {
      // A plate maker's download link: the plate codes of one batch (or a selection). No login; the token is the key.
      const tok = String(url.searchParams.get("share") || "");
      const sh = /^[A-Za-z0-9_-]{16,40}$/.test(tok) ? await db.get(`share/${tok}`, { type: "json" }) : null;
      if (!sh || Date.parse(sh.expires) < Date.now()) return json({ error: "none" }, 404);
      return json({ codes: sh.codes, label: sh.label || "", created: sh.created, expires: sh.expires });
    }
    if (url.searchParams.has("trash")) {
      // Admin: deleted plates, kept as a backup so they can be put back.
      const me = await whoAmI(db, context);
      if (!me?.admin) return json({ error: "auth" }, 401);
      const [items, lotsByN, names] = await Promise.all([readAll(db, "trash/plate/"), allLots(db), workshopNames(db)]);
      items.sort((a, b) => (b.deleted || "").localeCompare(a.deleted || "") || a.code.localeCompare(b.code));
      return json({ plates: items.map(p => ({ ...plateStaffView(p, lotsByN, names), log: undefined, deleted: p.deleted, deletedBy: p.deletedBy || null })) });
    }
    if (url.searchParams.has("plates")) {
      // Admin: every plate. Workshop staff: the plates their workshop (or they) linked, and how many blank plates exist.
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const [plates, lotsByN, names] = await Promise.all([readAll(db, "plate/"), allLots(db), workshopNames(db)]);
      const mine = plates.filter(p => canSeePlate(me, p));
      mine.sort((a, b) => (b.linked || b.made || "").localeCompare(a.linked || a.made || "") || a.code.localeCompare(b.code));
      return json({ plates: mine.map(p => ({ ...plateStaffView(p, lotsByN, names), log: undefined })), blank: plates.filter(p => p.status === "blank").length });
    }
    if (url.searchParams.has("pstaff")) {
      // One plate with everything, for the link screen. Any staff member may open a blank plate to link it.
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const p = parsePlate(url.searchParams.get("pstaff"));
      if (p.error) return json({ error: p.error }, 400);
      const pl = await db.get(plateKey(p.key), { type: "json" });
      if (!pl) return json({ error: "none" }, 404);
      const lotsByN = await lotsFor(db, pl);
      if (pl.status !== "blank" && !canSeePlate(me, pl)) return json({ plate: { code: pl.code, status: pl.status, other: true, linked: pl.linked || null } });
      return json({ plate: plateStaffView(pl, lotsByN, await workshopNames(db)) });
    }
    if (url.searchParams.has("users")) {
      const me = await whoAmI(db, context);
      if (!me?.admin) return json({ error: "auth" }, 401);
      const { blobs } = await db.list({ prefix: "users/" });
      const users = (await Promise.all(blobs.map(b => db.get(b.key, { type: "json" })))).filter(u => u && u.active);
      users.sort((a, b) => a.created.localeCompare(b.created));
      const workshops = (await readAll(db, "workshops/")).filter(w => w.active).sort((a, b) => a.created.localeCompare(b.created));
      return json({ users: users.map(userView), workshops: workshops.map(w => ({ id: w.id, name: w.name, created: w.created })) });
    }
    return json({ error: "unknown" }, 400);
  }

  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body = {};
  try { body = await req.json(); } catch { return json({ error: "body" }, 400); }

  switch (body.action) {
    case "admin-login": {
      const key = Netlify.env.get("ADMIN_KEY");
      if (!key) return json({ error: "not-ready" }, 503);
      await new Promise(r => setTimeout(r, 500)); // slow down guessing
      if (!safeEqual(String(body.key || ""), key)) return json({ error: "wrong" }, 401);
      context.cookies.set({ name: ADMIN_COOKIE, value: await makeToken(key), path: "/", httpOnly: true, secure: true, sameSite: "Lax", expires: new Date(Date.now() + 30 * 864e5) });
      return json({ ok: true });
    }
    case "test-login": {
      if (isProd(context)) return json({ error: "unknown" }, 404);
      if (String(body.username || "").trim().toLowerCase() !== "test" || String(body.password || "") !== "test") return json({ error: "wrong" }, 401);
      context.cookies.set({ name: ADMIN_COOKIE, value: await makeToken(adminSecret(context), 1), path: "/", httpOnly: true, secure: true, sameSite: "Lax", expires: new Date(Date.now() + 864e5) });
      return json({ ok: true });
    }
    case "join": {
      const hash = await sha256(String(body.token || ""));
      const inv = await db.get(`invites/${hash}`, { type: "json" });
      if (!inv) return json({ error: "used" }, 404);
      await db.delete(`invites/${hash}`); // a link works once
      const user = await db.get(`users/${inv.userId}`, { type: "json" });
      if (!user || !user.active || inv.expires < Date.now() || user.inviteHash !== hash) return json({ error: "used" }, 404);
      const device = randomToken();
      const devHash = await sha256(device);
      await db.set(`devices/${devHash}`, user.id);
      user.devices = [...(user.devices || []), devHash];
      user.inviteHash = null; user.inviteExpires = null;
      user.joined = new Date().toISOString();
      await db.setJSON(`users/${user.id}`, user);
      context.cookies.set({ name: DEVICE_COOKIE, value: device, path: "/", httpOnly: true, secure: true, sameSite: "Lax", expires: new Date(Date.now() + DEVICE_DAYS * 864e5) });
      return json({ ok: true, name: user.name });
    }
    case "logout": {
      const dev = context.cookies.get(DEVICE_COOKIE);
      if (dev) {
        const devHash = await sha256(dev);
        const userId = await db.get(`devices/${devHash}`);
        await db.delete(`devices/${devHash}`);
        if (userId) {
          const user = await db.get(`users/${userId}`, { type: "json" });
          if (user) { user.devices = (user.devices || []).filter(d => d !== devHash); await db.setJSON(`users/${user.id}`, user); }
        }
      }
      context.cookies.delete({ name: DEVICE_COOKIE, path: "/" });
      context.cookies.delete({ name: ADMIN_COOKIE, path: "/" });
      return json({ ok: true });
    }
    case "create": {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const v = validateBatch(body);
      if (v.error) return json({ error: v.error }, 400);
      // Admin picks the workshop; workshop staff always make batches for their own workshop.
      let workshopId = me.admin ? String(body.workshopId || "") || null : me.workshopId;
      if (workshopId && !(await db.get(`workshops/${workshopId}`))) return json({ error: "workshop" }, 400);
      const cl = await checkLots(db, me, body.lots, workshopId);
      if (cl.error) return json({ error: cl.error }, 400);
      v.batch.lots = cl.lots;
      v.batch.status = statusOf(v.batch);
      const yymm = yymmNow();
      // A random free number this month (100–999), so a code doesn't reveal how many batches exist.
      // Written only if the key is still new.
      for (let tries = 0; tries < 25; tries++) {
        const n = randomInt(100, 999);
        const code = makeCode(yymm, n);
        if (await db.get(`batch/${code}`)) continue;
        const now = new Date().toISOString();
        const batch = { ...v.batch, code, made: now, createdBy: me.name, createdById: me.id || "admin", workshopId };
        if (batch.status === "complete") batch.completed = now;
        const res = await db.setJSON(`batch/${code}`, batch, { onlyIfNew: true });
        if (!res || res.modified !== false) return json({ batch: staffView(applyLots(batch, await lotsFor(db, batch)), await workshopNames(db)) }, 201);
      }
      return json({ error: "busy" }, 409);
    }
    case "update": {
      // Fill in or correct the details of a batch. The QR code never changes.
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const batch = await loadBatch(db, body.code);
      if (!batch || !canSee(me, batch)) return json({ error: "none" }, 404);
      const d = validateDetails(body);
      if (d.error) return json({ error: d.error }, 400);
      const prev = { ...batch };
      const wasDraft = statusOf(batch) === "draft";
      // Once a passport shows its story, the wood can be corrected but not removed again.
      if (!d.details.origin) delete d.details.origin;
      Object.assign(batch, d.details);
      if (me.admin) {
        if ("model" in body || "qty" in body) {
          const v = validateBatch({ model: body.model ?? batch.model, qty: body.qty ?? batch.qty });
          if (v.error) return json({ error: v.error }, 400);
          batch.model = v.batch.model; batch.qty = v.batch.qty;
        }
        if ("workshopId" in body) {
          const w = String(body.workshopId || "") || null;
          if (w && !(await db.get(`workshops/${w}`))) return json({ error: "workshop" }, 400);
          batch.workshopId = w;
        }
      }
      if ("lots" in body) {
        const cl = await checkLots(db, me, body.lots, batch.workshopId);
        if (cl.error) return json({ error: cl.error }, 400);
        // A batch that already shows its story keeps at least its origin when lots are removed.
        if (!cl.lots.length && (batch.lots || []).length && !batch.origin) {
          const old = await lotsFor(db, batch); const first = old[batch.lots[0]];
          if (first) batch.origin = first.origin;
        }
        batch.lots = cl.lots;
      }
      batch.status = statusOf(batch);
      batch.updated = new Date().toISOString(); batch.updatedBy = me.name;
      if (wasDraft && batch.status === "complete") batch.completed = batch.updated;
      await keepHistory(db, "batch", batch.code, prev);
      await db.setJSON(`batch/${batch.code}`, batch);
      return json({ batch: staffView(applyLots(batch, await lotsFor(db, batch)), await workshopNames(db)) });
    }
    case "add-lot": {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const v = validateLot(body, true);
      if (v.error) return json({ error: v.error }, 400);
      const workshopId = me.admin ? String(body.workshopId || "") || null : me.workshopId;
      if (workshopId && !(await db.get(`workshops/${workshopId}`))) return json({ error: "workshop" }, 400);
      // Number: arrival year and month + 2 random digits (2610-48), easy to read off a tag and say,
      // and it doesn't reveal how many lots exist.
      for (let tries = 0; tries < 40; tries++) {
        const n = lotNumber(v.lot.arrived);
        const now = new Date().toISOString();
        const lot = { status: "open", publicPhotos: true, ...v.lot, n, workshopId, photos: [], created: now, createdBy: me.name, createdById: me.id || "admin" };
        if (!lot.name) lot.name = defaultLotName(lot);
        if (!lot.arrived) lot.arrived = now.slice(0, 10);
        const res = await db.setJSON(lotKey(n), lot, { onlyIfNew: true });
        if (!res || res.modified !== false) return json({ lot: lotView(lot, await workshopNames(db)) }, 201);
      }
      return json({ error: "busy" }, 409);
    }
    case "update-lot": {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const n = parseLotId(body.n);
      const lot = n == null ? null : await db.get(lotKey(n), { type: "json" });
      if (!lot || !canSee(me, lot)) return json({ error: "none" }, 404);
      const v = validateLot(body);
      if (v.error) return json({ error: v.error }, 400);
      const prev = { ...lot };
      Object.assign(lot, v.lot);
      if (!lot.name) lot.name = defaultLotName(lot);
      if ("material" in body) {
        const mv = validateMaterial(body.material);
        if (mv.error) return json({ error: mv.error }, 400);
        lot.material = mv.material || {};
      }
      if (me.admin && "workshopId" in body) {
        const w = String(body.workshopId || "") || null;
        if (w && !(await db.get(`workshops/${w}`))) return json({ error: "workshop" }, 400);
        lot.workshopId = w;
      }
      lot.updated = new Date().toISOString(); lot.updatedBy = me.name;
      await keepHistory(db, "lot", n, prev);
      await db.setJSON(lotKey(n), lot);
      return json({ lot: lotView(lot, await workshopNames(db)) });
    }
    case "lot-doc":
    case "lot-doc-remove": {
      // Documents for a lot (papers, scans, saved copies of outside records). Internal only.
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const n = parseLotId(body.n);
      const lot = n == null ? null : await db.get(lotKey(n), { type: "json" });
      if (!lot || !canSee(me, lot)) return json({ error: "none" }, 404);
      lot.docs = lot.docs || [];
      if (body.action === "lot-doc") {
        if (lot.docs.length >= 40) return json({ error: "docs-full" }, 409);
        let bytes;
        try { bytes = Buffer.from(String(body.data || ""), "base64"); } catch { return json({ error: "doc" }, 400); }
        const type = docType(bytes);
        if (!type || bytes.length < 100 || bytes.length > MAX_DOC_BYTES) return json({ error: "doc" }, 400);
        const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
        await db.set(`ldoc/${n}/${id}`, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
        let name = cleanDocName(body.name);
        const ext = DOC_TYPES[type];
        if (!name.toLowerCase().endsWith("." + ext)) name += "." + ext;
        lot.docs.push({ id, name, type, size: bytes.length, added: new Date().toISOString(), addedBy: me.name, note: String(body.note || "").replace(/[<>]/g, "").slice(0, 300) });
      } else {
        const id = String(body.id || "");
        if (!lot.docs.some(d => d.id === id)) return json({ error: "none" }, 404);
        await keepHistory(db, "lot", n, { ...lot });
        lot.docs = lot.docs.filter(d => d.id !== id);
        // The file itself is kept (only unlisted), so a removed document can still be recovered.
      }
      lot.updated = new Date().toISOString(); lot.updatedBy = me.name;
      await db.setJSON(lotKey(n), lot);
      return json({ lot: lotView(lot, await workshopNames(db)) }, body.action === "lot-doc" ? 201 : 200);
    }
    case "lot-photo":
    case "lot-photo-remove": {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const n = parseLotId(body.n);
      const lot = n == null ? null : await db.get(lotKey(n), { type: "json" });
      if (!lot || !canSee(me, lot)) return json({ error: "none" }, 404);
      lot.photos = lot.photos || [];
      if (body.action === "lot-photo") {
        if (lot.photos.length >= 12) return json({ error: "photos-full" }, 409);
        const ph = await savePhoto(db, `lphoto/${n}`, body.image);
        if (ph.error) return json({ error: ph.error }, 400);
        lot.photos.push(ph.id);
      } else {
        const id = String(body.id || "");
        if (!lot.photos.includes(id)) return json({ error: "none" }, 404);
        lot.photos = lot.photos.filter(x => x !== id);
        await db.delete(`lphoto/${n}/${id}`);
      }
      await db.setJSON(lotKey(n), lot);
      return json({ lot: lotView(lot, await workshopNames(db)) }, body.action === "lot-photo" ? 201 : 200);
    }
    case "photo": {
      // Photos of the wood before it was remade, added by workshop staff to a batch.
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const p = parseCode(String(body.code || ""));
      if (p.error) return json({ error: "code" }, 400);
      const batch = await db.get(`batch/${p.code}`, { type: "json" });
      if (!batch || !canSee(me, batch)) return json({ error: "none" }, 404);
      batch.photos = batch.photos || [];
      if (batch.photos.length >= MAX_PHOTOS) return json({ error: "photos-full" }, 409);
      const ph = await savePhoto(db, `photo/${p.code}`, body.image);
      if (ph.error) return json({ error: ph.error }, 400);
      batch.photos.push(ph.id);
      await db.setJSON(`batch/${p.code}`, batch);
      return json({ batch: staffView(batch, await workshopNames(db)) }, 201);
    }
    case "photo-remove": {
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const p = parseCode(String(body.code || ""));
      const id = String(body.id || "");
      if (p.error || !PHOTO_ID.test(id)) return json({ error: "none" }, 404);
      const batch = await db.get(`batch/${p.code}`, { type: "json" });
      if (!batch || !canSee(me, batch) || !(batch.photos || []).includes(id)) return json({ error: "none" }, 404);
      batch.photos = batch.photos.filter(x => x !== id);
      await db.delete(`photo/${p.code}/${id}`);
      await db.setJSON(`batch/${p.code}`, batch);
      return json({ batch: staffView(batch, await workshopNames(db)) });
    }
    case "link-plate": {
      // Links a plate to the wood it was made from: one or more lots, or "not sure". Never a product.
      // Workshop staff link blank plates, and may correct their own until Another Life approves them.
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const pp = parsePlate(body.code);
      if (pp.error) return json({ error: "code" }, 400);
      const pl = await db.get(plateKey(pp.key), { type: "json" });
      if (!pl) return json({ error: "none" }, 404);
      if (pl.status === "public" && !me.admin) return json({ error: "plate-public" }, 409);
      if (pl.status === "linked" && !canSeePlate(me, pl)) return json({ error: "plate-linked" }, 409);
      const unsure = Boolean(body.unsure);
      const cl = unsure ? { lots: [] } : await checkLots(db, me, body.lots, me.admin ? null : me.workshopId);
      if (cl.error) return json({ error: cl.error }, 400);
      if (!cl.lots.length && !unsure) return json({ error: "wood" }, 400);
      const prev = { ...pl, log: [...(pl.log || [])] };
      const firstLot = cl.lots.length ? await db.get(lotKey(cl.lots[0]), { type: "json" }) : null;
      const wood = unsure ? "not sure" : cl.lots.map(lotLabel).join(" + ");
      pl.log = pl.log || [];
      if (pl.status === "blank") {
        pl.status = "linked"; pl.linked = new Date().toISOString(); pl.linkedBy = me.name; pl.linkedById = me.id || "admin";
        pl.log.push(logLine(me, `Linked to ${wood}`));
      } else pl.log.push(logLine(me, `Wood corrected to ${wood}`));
      pl.lots = cl.lots; pl.unsure = unsure;
      pl.workshopId = me.admin ? (firstLot?.workshopId || pl.workshopId || null) : me.workshopId;
      if (me.admin && body.approve && pl.status === "linked") {
        pl.status = "public"; pl.approved = new Date().toISOString(); pl.approvedBy = me.name;
        pl.log.push(logLine(me, "Approved and public"));
      }
      await keepHistory(db, "plate", pp.key, prev);
      await db.setJSON(plateKey(pp.key), pl);
      return json({ plate: plateStaffView(pl, await lotsFor(db, pl), await workshopNames(db)) });
    }
    case "plate-photo":
    case "plate-photo-remove": {
      // A photo of the finished piece. Staff can add one until the plate is approved; admin any time.
      const me = await whoAmI(db, context);
      if (!me) return json({ error: "auth" }, 401);
      const pp = parsePlate(body.code);
      if (pp.error) return json({ error: "code" }, 400);
      const pl = await db.get(plateKey(pp.key), { type: "json" });
      if (!pl || pl.status === "blank" || !canSeePlate(me, pl)) return json({ error: "none" }, 404);
      if (pl.status === "public" && !me.admin) return json({ error: "plate-public" }, 409);
      pl.photos = pl.photos || [];
      if (body.action === "plate-photo") {
        if (pl.photos.length >= MAX_PHOTOS) return json({ error: "photos-full" }, 409);
        const ph = await savePhoto(db, `pphoto/${pp.key}`, body.image);
        if (ph.error) return json({ error: ph.error }, 400);
        pl.photos.push(ph.id);
      } else {
        const id = String(body.id || "");
        if (!pl.photos.includes(id)) return json({ error: "none" }, 404);
        pl.photos = pl.photos.filter(x => x !== id); // the file is kept, only unlisted
      }
      await db.setJSON(plateKey(pp.key), pl);
      return json({ plate: plateStaffView(pl, await lotsFor(db, pl), await workshopNames(db)) }, body.action === "plate-photo" ? 201 : 200);
    }
  }

  // Rebuild from the master sheet: writes back workshops, lots, batches and photos with their
  // original codes, so every engraved QR code keeps working. Needs the export key or admin.
  if (body.action === "restore" || body.action === "restore-photo") {
    const ok = exportKeyOk(req, context) || (await whoAmI(db, context))?.admin;
    if (!ok) return json({ error: "auth" }, 401);
    const overwrite = Boolean(body.overwrite);
    if (body.action === "restore-photo") {
      const kind = ["lot", "doc"].includes(body.kind) ? body.kind : "batch";
      const id = String(body.id || "");
      if (!PHOTO_ID.test(id)) return json({ error: "photo" }, 400);
      if (kind === "doc") {
        const n = parseLotId(body.ref); if (n == null) return json({ error: "lot" }, 400);
        const key = `ldoc/${n}/${id}`;
        if (!overwrite && (await db.get(key))) return json({ ok: true, skipped: true });
        let bytes;
        try { bytes = Buffer.from(String(body.image || ""), "base64"); } catch { return json({ error: "doc" }, 400); }
        if (!docType(bytes) || bytes.length > MAX_DOC_BYTES) return json({ error: "doc" }, 400);
        await db.set(key, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
        return json({ ok: true });
      }
      let key;
      if (kind === "lot") { const n = parseLotId(body.ref); if (n == null) return json({ error: "lot" }, 400); key = `lphoto/${n}/${id}`; }
      else if (kind === "batch" && !parsePlate(body.ref).error) key = `pphoto/${parsePlate(body.ref).key}/${id}`;
      else { const p = parseCode(String(body.ref || "")); if (p.error) return json({ error: "code" }, 400); key = `photo/${p.code}/${id}`; }
      if (!overwrite && (await db.get(key))) return json({ ok: true, skipped: true });
      let bytes;
      try { bytes = Buffer.from(String(body.image || ""), "base64"); } catch { return json({ error: "photo" }, 400); }
      if (bytes.length < 100 || bytes.length > MAX_PHOTO_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) return json({ error: "photo" }, 400);
      await db.set(key, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      return json({ ok: true });
    }
    const done = { workshops: 0, lots: 0, batches: 0, skipped: 0, errors: [] };
    const put = async (key, rec) => {
      if (!overwrite && (await db.get(key))) { done.skipped++; return false; }
      const prev = await db.get(key, { type: "json" });
      if (prev) await db.setJSON(`history/restore/${key.replace(/\//g, "_")}/${new Date().toISOString()}`, prev);
      await db.setJSON(key, rec); return true;
    };
    for (const w of Array.isArray(body.workshops) ? body.workshops : []) {
      const id = String(w.id || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 20), name = cleanName(w.name);
      if (!id || !name) { done.errors.push(`workshop ${w.id}`); continue; }
      if (await put(`workshops/${id}`, { id, name, active: w.active !== false, created: String(w.created || new Date().toISOString()) })) done.workshops++;
    }
    for (const l of Array.isArray(body.lots) ? body.lots : []) {
      const n = parseLotId(l.n), v = validateLot({ ...l, status: l.status || "open", publicPhotos: l.publicPhotos !== false }, true);
      if (n == null || v.error) { done.errors.push(`lot ${l.n}`); continue; }
      const mv = validateMaterial(l.material);
      const docs = (Array.isArray(l.docs) ? l.docs : []).filter(d => d && PHOTO_ID.test(d.id || "") && DOC_TYPES[d.type])
        .map(d => ({ id: d.id, name: cleanDocName(d.name), type: d.type, size: Number(d.size) || 0, added: String(d.added || ""), addedBy: cleanName(d.addedBy) || null, note: String(d.note || "").slice(0, 300) }));
      const rec = { ...v.lot, n, material: mv.material || {}, docs, workshopId: l.workshopId || null, photos: (l.photos || []).filter(x => PHOTO_ID.test(x)),
        created: String(l.created || new Date().toISOString()), createdBy: cleanName(l.createdBy) || null, updated: l.updated || null, updatedBy: cleanName(l.updatedBy) || null };
      if (await put(lotKey(n), rec)) done.lots++;
    }
    for (const b of Array.isArray(body.batches) ? body.batches : []) {
      const p = parseCode(String(b.code || ""));
      const v = validateBatch({ model: b.model, qty: b.qty, origin: b.lots && b.lots.length ? "" : b.origin, region: b.lots && b.lots.length ? "" : b.region, maker: b.maker, kg: b.kg });
      if (p.error || v.error) { done.errors.push(`batch ${b.code}`); continue; }
      const rec = { ...v.batch, code: p.code, lots: (b.lots || []).map(parseLotId).filter(n => n != null), photos: (b.photos || []).filter(x => PHOTO_ID.test(x)),
        made: String(b.made || new Date().toISOString()), completed: b.completed || null, workshopId: b.workshopId || null,
        createdBy: cleanName(b.createdBy) || null, createdById: b.createdById || null, updated: b.updated || null, updatedBy: cleanName(b.updatedBy) || null };
      rec.status = statusOf(rec);
      if (await put(`batch/${p.code}`, rec)) done.batches++;
    }
    done.plates = 0;
    for (const x of Array.isArray(body.plates) ? body.plates : []) {
      const pp = parsePlate(x.code);
      if (pp.error || !["blank", "linked", "public"].includes(x.status)) { done.errors.push(`plate ${x.code}`); continue; }
      const iso = v => (v && !Number.isNaN(Date.parse(v)) ? String(v) : null);
      const rec = { code: pp.code, status: x.status, made: iso(x.made) || new Date().toISOString(), madeBy: cleanName(x.madeBy) || null, set: x.set ? String(x.set).slice(0, 40) : null,
        model: MODELS.includes(x.model) ? x.model : "",
        lots: (x.lots || []).map(parseLotId).filter(n => n != null), unsure: Boolean(x.unsure), workshopId: x.workshopId || null,
        linked: iso(x.linked), linkedBy: cleanName(x.linkedBy) || null, linkedById: x.linkedById || null, approved: iso(x.approved), approvedBy: cleanName(x.approvedBy) || null,
        photos: (x.photos || []).filter(id => PHOTO_ID.test(id)),
        log: (Array.isArray(x.log) ? x.log : []).slice(0, 500).map(e => ({ at: iso(e.at), by: cleanName(e.by) || null, text: String(e.text || "").replace(/[<>]/g, "").slice(0, 300), ...(e.public ? { public: true } : {}) })) };
      // A plate that was deleted goes back into the deleted plates, never onto the live site.
      if (x.deleted) { rec.deleted = iso(x.deleted); rec.deletedBy = cleanName(x.deletedBy) || null; }
      if (x.deleted && (await db.get(plateKey(pp.key)))) { done.skipped++; continue; }
      if (await put(x.deleted ? `trash/${plateKey(pp.key)}` : plateKey(pp.key), rec)) done.plates++;
    }
    return json(done);
  }

  // Admin-only actions below
  const me = await whoAmI(db, context);
  if (!me?.admin) return json({ error: "auth" }, 401);

  if (body.action === "add-user") {
    const name = cleanName(body.name);
    if (!name) return json({ error: "name" }, 400);
    const workshopId = String(body.workshopId || "") || null;
    if (workshopId && !(await db.get(`workshops/${workshopId}`))) return json({ error: "workshop" }, 400);
    const user = { id: randomToken(9), name, active: true, created: new Date().toISOString(), devices: [], workshopId };
    const token = await newInvite(db, user);
    await db.setJSON(`users/${user.id}`, user);
    return json({ user: userView(user), token }, 201);
  }
  if (body.action === "renumber-lot") {
    // Gives a lot a new random number. Only while no batch uses it, so no passport changes.
    const n = parseLotId(body.n);
    const lot = n == null ? null : await db.get(lotKey(n), { type: "json" });
    if (!lot) return json({ error: "none" }, 404);
    if ((await readAll(db, "batch/")).some(b => (b.lots || []).includes(n)) || (await readAll(db, "plate/")).some(p => (p.lots || []).includes(n))) return json({ error: "lot-used" }, 409);
    for (let tries = 0; tries < 40; tries++) {
      const m = lotNumber(lot.arrived);
      const moved = { ...lot, n: m, renumberedFrom: n, updated: new Date().toISOString(), updatedBy: me.name };
      const res = await db.setJSON(lotKey(m), moved, { onlyIfNew: true });
      if (res && res.modified === false) continue;
      for (const id of lot.photos || []) {
        const img = await db.get(`lphoto/${n}/${id}`, { type: "arrayBuffer" });
        if (img) { await db.set(`lphoto/${m}/${id}`, img); await db.delete(`lphoto/${n}/${id}`); }
      }
      for (const d of lot.docs || []) {
        const f = await db.get(`ldoc/${n}/${d.id}`, { type: "arrayBuffer" });
        if (f) { await db.set(`ldoc/${m}/${d.id}`, f); await db.delete(`ldoc/${n}/${d.id}`); }
      }
      await keepHistory(db, "lot", n, lot);
      await db.delete(lotKey(n));
      return json({ lot: lotView(moved, await workshopNames(db)) });
    }
    return json({ error: "busy" }, 409);
  }
  if (body.action === "add-workshop") {
    const name = cleanName(body.name);
    if (!name) return json({ error: "name" }, 400);
    const ws = { id: randomToken(6), name, active: true, created: new Date().toISOString() };
    await db.setJSON(`workshops/${ws.id}`, ws);
    return json({ workshop: { id: ws.id, name: ws.name, created: ws.created } }, 201);
  }
  if (body.action === "rename-workshop") {
    const ws = await db.get(`workshops/${String(body.id || "")}`, { type: "json" });
    const name = cleanName(body.name);
    if (!ws || !ws.active) return json({ error: "none" }, 404);
    if (!name) return json({ error: "name" }, 400);
    ws.name = name; await db.setJSON(`workshops/${ws.id}`, ws);
    return json({ ok: true });
  }
  if (body.action === "set-user-workshop") {
    const user = await db.get(`users/${String(body.id || "")}`, { type: "json" });
    if (!user || !user.active) return json({ error: "none" }, 404);
    const workshopId = String(body.workshopId || "") || null;
    if (workshopId && !(await db.get(`workshops/${workshopId}`))) return json({ error: "workshop" }, 400);
    user.workshopId = workshopId; await db.setJSON(`users/${user.id}`, user);
    return json({ user: userView(user) });
  }
  if (body.action === "new-link" || body.action === "remove-user") {
    const user = await db.get(`users/${String(body.id || "")}`, { type: "json" });
    if (!user || !user.active) return json({ error: "none" }, 404);
    // Both actions log out every phone this person has
    for (const d of user.devices || []) await db.delete(`devices/${d}`);
    user.devices = [];
    if (body.action === "remove-user") {
      if (user.inviteHash) await db.delete(`invites/${user.inviteHash}`);
      user.inviteHash = null; user.active = false; user.removed = new Date().toISOString();
      await db.setJSON(`users/${user.id}`, user);
      return json({ ok: true });
    }
    const token = await newInvite(db, user);
    await db.setJSON(`users/${user.id}`, user);
    return json({ user: userView(user), token });
  }
  if (body.action === "delete-plates" || body.action === "restore-plates") {
    // Admin. Deleting never destroys anything: the plate moves to trash/ with its photos untouched, and
    // "restore-plates" puts it back with the same code. A deleted plate's QR shows "not found" until then.
    if (String(body.confirm || "") !== "DELETE" && body.action === "delete-plates") return json({ error: "confirm" }, 400);
    const codes = Array.isArray(body.codes) ? body.codes.slice(0, 2000) : [];
    const restore = body.action === "restore-plates", now = new Date().toISOString();
    let done = 0;
    for (const c of codes) {
      const pp = parsePlate(c); if (pp.error) continue;
      const from = restore ? `trash/${plateKey(pp.key)}` : plateKey(pp.key), to = restore ? plateKey(pp.key) : `trash/${plateKey(pp.key)}`;
      const pl = await db.get(from, { type: "json" });
      if (!pl || (await db.get(to))) continue;
      pl.log = [...(pl.log || []), logLine(me, restore ? "Restored from deleted plates" : "Deleted (kept in deleted plates)")];
      if (restore) { delete pl.deleted; delete pl.deletedBy; } else { pl.deleted = now; pl.deletedBy = me.name; }
      await db.setJSON(to, pl); await db.delete(from); done++;
    }
    return json({ done });
  }
  if (body.action === "share-plates") {
    // Admin: a link for the plate maker to download these plates' engraving files himself. Valid 90 days.
    const codes = [...new Set((Array.isArray(body.codes) ? body.codes : []).map(c => parsePlate(c)).filter(p => !p.error).map(p => p.code))].slice(0, 2000);
    if (!codes.length) return json({ error: "codes" }, 400);
    const token = randomToken(18), now = new Date();
    await db.setJSON(`share/${token}`, { codes, label: String(body.label || "").replace(/[\u0000-\u001f<>]/g, " ").slice(0, 80), created: now.toISOString(), by: me.name,
      expires: new Date(now.getTime() + 90 * 864e5).toISOString() });
    return json({ token, expires: new Date(now.getTime() + 90 * 864e5).toISOString() }, 201);
  }
  if (body.action === "edit-plates") {
    // Admin: change many plates at once. lot: a lot number (plates become linked and public with that wood)
    // or "none" (back to blank). model: a product, or "" for none. Each change is written to the plate's history.
    const codes = Array.isArray(body.codes) ? body.codes.slice(0, 2000) : [];
    const setLot = "lot" in body && body.lot !== undefined && body.lot !== null && body.lot !== "";
    const toBlank = setLot && String(body.lot) === "none";
    const ln = setLot && !toBlank ? parseLotId(body.lot) : null;
    const lot = ln == null ? null : await db.get(lotKey(ln), { type: "json" });
    if (setLot && !toBlank && !lot) return json({ error: "lot" }, 400);
    const setModel = "model" in body;
    if (setModel && body.model !== "" && !MODELS.includes(body.model)) return json({ error: "model" }, 400);
    if (!setLot && !setModel) return json({ error: "nothing" }, 400);
    const now = new Date().toISOString();
    let done = 0;
    for (const c of codes) {
      const pp = parsePlate(c); if (pp.error) continue;
      const pl = await db.get(plateKey(pp.key), { type: "json" });
      if (!pl) continue;
      const prev = { ...pl, log: [...(pl.log || [])] };
      pl.log = pl.log || [];
      if (setModel && (pl.model || "") !== body.model) { pl.model = body.model; pl.log.push(logLine(me, body.model ? `Product set to ${body.model}` : "Product removed")); }
      if (toBlank && pl.status !== "blank") {
        Object.assign(pl, { status: "blank", lots: [], unsure: false, workshopId: null, linked: null, linkedBy: null, linkedById: null, approved: null, approvedBy: null });
        pl.log.push(logLine(me, "Wood removed, plate is blank again"));
      } else if (lot && !((pl.lots || []).length === 1 && pl.lots[0] === ln && pl.status === "public")) {
        const was = (pl.lots || []).map(lotLabel).join(" + ");
        Object.assign(pl, { status: "public", lots: [ln], unsure: false, workshopId: lot.workshopId || null });
        if (!pl.linked) Object.assign(pl, { linked: now, linkedBy: me.name, linkedById: me.id || "admin" });
        if (!pl.approved) Object.assign(pl, { approved: now, approvedBy: me.name });
        pl.log.push(logLine(me, was ? `Wood changed from ${was} to ${lotLabel(ln)}` : `Linked to ${lotLabel(ln)}`));
      }
      if (pl.log.length === prev.log.length) continue;
      await keepHistory(db, "plate", pp.key, prev);
      await db.setJSON(plateKey(pp.key), pl); done++;
    }
    return json({ done });
  }
  if (body.action === "make-plates") {
    // New blank plates: random codes, never reused. Each keeps the exact time it was made.
    // With a wood lot (the normal way) the plates are linked and public straight away: every plate in the
    // batch has its own code, and all of them tell that lot's story. Without one they start blank.
    const count = Number.parseInt(body.count, 10);
    if (!(count >= 1 && count <= 500)) return json({ error: "count" }, 400);
    const ln = body.lot == null || body.lot === "" ? null : parseLotId(body.lot);
    const lot = ln == null ? null : await db.get(lotKey(ln), { type: "json" });
    if (ln != null && !lot) return json({ error: "lot" }, 400);
    const model = MODELS.includes(body.model) ? body.model : "";
    const set = new Date().toISOString();
    const made = [];
    for (let i = 0, tries = 0; i < count && tries < count * 20; tries++) {
      let r = ""; for (let j = 0; j < 7; j++) r += PLATE_ALPHA[randomInt(0, PLATE_ALPHA.length - 1)];
      const { key, code } = makePlate(r);
      if (await db.get(`trash/${plateKey(key)}`)) continue; // a deleted code is never given out again
      const now = new Date().toISOString();
      const pl = lot
        ? { code, status: "public", made: now, madeBy: me.name, set, model, lots: [ln], unsure: false, workshopId: lot.workshopId || null, photos: [],
            linked: now, linkedBy: me.name, linkedById: me.id || "admin", approved: now, approvedBy: me.name,
            log: [logLine(me, `Plate code made for ${lotLabel(ln)}`)] }
        : { code, status: "blank", made: now, madeBy: me.name, set, model, lots: [], unsure: false, workshopId: null, photos: [], log: [logLine(me, "Plate code made")] };
      const res = await db.setJSON(plateKey(key), pl, { onlyIfNew: true });
      if (res && res.modified === false) continue;
      made.push(code); i++;
    }
    return json({ codes: made, set }, 201);
  }
  if (body.action === "approve-plate" || body.action === "reset-plate" || body.action === "plate-event") {
    const pp = parsePlate(body.code);
    if (pp.error) return json({ error: "code" }, 400);
    const pl = await db.get(plateKey(pp.key), { type: "json" });
    if (!pl) return json({ error: "none" }, 404);
    const prev = { ...pl, log: [...(pl.log || [])] };
    pl.log = pl.log || [];
    if (body.action === "approve-plate") {
      if (pl.status !== "linked") return json({ error: "plate-status" }, 409);
      pl.status = "public"; pl.approved = new Date().toISOString(); pl.approvedBy = me.name;
      pl.log.push(logLine(me, "Approved and public"));
    } else if (body.action === "reset-plate") {
      // A plate put on the wrong piece, before it was approved: back to blank. Its history stays.
      if (pl.status !== "linked") return json({ error: "plate-status" }, 409);
      pl.log.push(logLine(me, "Link removed, plate is blank again"));
      Object.assign(pl, { status: "blank", lots: [], unsure: false, workshopId: null, linked: null, linkedBy: null, linkedById: null });
    } else {
      // Something that happened to the piece later: a repair, a new part, a move. Shown on the passport.
      const text = String(body.text || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 200);
      if (text.length < 3) return json({ error: "text" }, 400);
      if (pl.status !== "public") return json({ error: "plate-status" }, 409);
      pl.log.push(logLine(me, text, { public: true }));
    }
    await keepHistory(db, "plate", pp.key, prev);
    await db.setJSON(plateKey(pp.key), pl);
    return json({ plate: plateStaffView(pl, await lotsFor(db, pl), await workshopNames(db)) });
  }
  return json({ error: "unknown" }, 400);
};
