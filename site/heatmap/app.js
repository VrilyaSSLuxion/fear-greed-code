"use strict";
// Liquidation Heatmap – Oberfläche (reines Canvas, keine Fremdbibliotheken)

const $ = (id) => document.getElementById(id);
const S = {
  coin: "BTC", tf: 60, range: 4320, levs: [5, 10, 25, 50, 100], sides: ["long", "short"], since: 0,
  hl: true, layers: { volume: true, bubbles: true, walls: true }, autoY: true,
  meta: null, data: null, state: null, alerts: [],
  view: { x0: 0, x1: 100, p0: 0, p1: 1 }, follow: true,
  mouse: null, heatImg: null, activeInput: null, dir: "buy",
};
const COLORS = { green: "#22d3a6", red: "#ff4d6d", teal: "#2de0c8", gold: "#ffb23f", gold2: "#ffd36b", violet: "#b48cff" };
// V21: Einstellungen der Seite (bleiben im Browser): Raster (Standard aus), Farbstärke der Heatmap, Breite des Volumenprofils, Schwellen für Bubbles und Orderwände
const LS = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const LSset = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
S.grid = LS("hm_grid", "0") === "1"; S.inten = +LS("hm_inten", "1") || 1; S.profW = +LS("hm_profw", "110") || 110;
// V21b: Farben und Linien des Volumenprofils (Kauf, Verkauf, POC, VAH/VAL, Deckkraft in/außerhalb der Value Area)
const VPC = Object.assign({ up: "#2de0c8", dn: "#ff4d6d", poc: "#ffd36b", va: "#7aa7ff", vaL: true, ext: false, vaO: 0.4, oO: 0.18 }, (() => { try { return JSON.parse(LS("hm_vpc", "{}")) || {}; } catch (e) { return {}; } })());
const BOTTOM_H = 28; let AXIS_W = 70, PROF_W = 150;   // V27: am Handy schmaler (siehe size)
// V30: Auswahl bleibt im Browser; lm = Hebel zusammen ('sum') oder einzeln ('each'), ln = Level je Seite, le = Level je Hebel und Seite
S.lm = LS("hm_lm", "sum") === "each" ? "each" : "sum"; S.ln = Math.min(8, Math.max(1, +LS("hm_ln", "5") || 5)); S.le = Math.min(4, Math.max(1, +LS("hm_le", "2") || 2));
{ const a = LS("hm_levs", "").split(",").map(Number).filter((l) => S.levs.includes(l)); if (a.length) S.levs = a; const q = +LS("hm_since", "0"); if ([0, 240, 1440, 4320, 10080, 43200].includes(q)) S.since = q; }
const LEVC = { 5: "#ff5fd2", 10: "#ffb23f", 25: "#ffe45c", 50: "#4fd8ff", 100: "#22d3a6" };
// V22: alles, was im Chart gezeichnet wird, merkt sich seine Stelle – für die Erklärungen beim Drüberfahren
const HIT = [];
const TL = (de, en, ar) => { const l = window.SITE_LANG || "de"; return l === "en" ? en : l === "ar" ? (ar || en) : de; };
const TFS = [1, 3, 5, 15, 30, 60, 120, 240, 360, 720, 1440, 4320, 10080];
const DAYS = ["So.", "Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa."];

// ---------------------------------------------------------------- Formatierung
function fmtPrice(p) {
  if (p == null || isNaN(p)) return "–";
  const d = p >= 1000 ? 0 : p >= 1 ? 2 : 5;
  return p.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function fmtUsd1(v) { return v >= 1e6 && v < 1e7 ? (v / 1e6).toFixed(1).replace(".", ",") + " Mio. $" : fmtUsd(v); }
function fmtUsd(v) {
  if (v == null || isNaN(v)) return "–";
  if (v >= 1e9) return (v / 1e9).toLocaleString("de-DE", { maximumFractionDigits: 2 }) + " Mrd. $";
  if (v >= 1e6) return Math.round(v / 1e6).toLocaleString("de-DE") + " Mio. $";
  if (v >= 1e3) return Math.round(v / 1e3).toLocaleString("de-DE") + " Tsd. $";
  return Math.round(v) + " $";
}
function fmtUsdShort(v) {
  if (v >= 1e9) return (v / 1e9).toFixed(1).replace(".", ",") + " Mrd";
  if (v >= 1e6) return (v / 1e6).toFixed(1).replace(".", ",") + " Mio";
  return Math.round(v / 1e3) + " Tsd";
}
const pad2 = (n) => String(n).padStart(2, "0");
function fmtTime(sec, withDate) {
  const d = new Date(sec * 1000);
  if (withDate === "full") return `${DAYS[d.getDay()]}, ${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if (withDate) return `${DAYS[d.getDay()]}, ${pad2(d.getDate())}.`;
  return `${DAYS[d.getDay()]}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
const numLoose = (v) => { // akzeptiert 81.000 / 81000,5 / 81000.5
  if (v == null || v === "") return null;
  let s = String(v).trim();
  if (/,\d+$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const x = parseFloat(s); return isNaN(x) ? null : x;
};

// ---------------------------------------------------------------- Farbskala
const LUT = (() => {
  const stops = [[0, [13, 7, 22, 0]], [0.06, [40, 10, 62, 255]], [0.25, [78, 20, 110, 255]], [0.45, [128, 32, 140, 255]],
    [0.62, [196, 52, 130, 255]], [0.76, [245, 98, 70, 255]], [0.88, [255, 168, 60, 255]], [1, [255, 240, 150, 255]]];
  const out = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1];
    const f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    for (let j = 0; j < 4; j++) out[i * 4 + j] = c0[j] + (c1[j] - c0[j]) * f;
  }
  out[3] = 0;
  return out;
})();
const lutColor = (t, a = 1) => { const i = Math.max(0, Math.min(255, Math.round(t * 255))) * 4; return `rgba(${LUT[i]},${LUT[i + 1]},${LUT[i + 2]},${a})`; };

// ---------------------------------------------------------------- API
// Alle Daten kommen direkt aus dem Browser (local.js), es gibt keinen eigenen Server.
const api = (path, opts) => Local.api(path, opts);
function chartUrl() {
  const rows = Math.round(Math.min(900, Math.max(300, plotRect().h * 1.1)));
  let url = `/api/chart?coin=${S.coin}&tf=${S.tf}&range=${S.range}&levs=${S.levs.join(",")}&sides=${S.sides.join(",")}&since=${S.since}&rows=${rows}&auto=1`;
  if (S.data && !S.fresh) { const pad = (S.view.p1 - S.view.p0) * 0.3; url += `&pmin=${Math.max(S.data.price * 0.01, S.view.p0 - pad)}&pmax=${S.view.p1 + pad}`; }
  return url;
}
let loadSeq = 0;
async function loadChart(resetView) {
  const seq = ++loadSeq; if (resetView) S.fresh = true;
  try {
    const d = await api(chartUrl());
    if (seq !== loadSeq) return;
    if (!d.ready) { $("loading").textContent = Local.statusText; setTimeout(() => loadChart(resetView), 1000); return; }
    $("loading").style.display = "none";
    const prev = S.data, prevN = prev ? prev.candles.t.length : 0; S.fresh = false;
    S.data = d;
    buildHeatImage();
    const n = d.candles.t.length;
    if (resetView || !prevN) { fitView(true); if (S.keepW) { const w = Math.min(S.keepW, S.view.x1 - S.view.x0); if (w >= 20) S.view.x0 = S.view.x1 - w; S.keepW = 0; } }
    else { // V27: gleiche Stelle im Bild behalten, auch wenn links ältere Kerzen dazukommen oder rechts eine neue
      const a = prev.candles.t, b = d.candles.t; let sh = 0; if (S.follow) sh = n - prevN; else if (b.length && a.length) { const k = b.indexOf(a[0]); sh = k >= 0 ? k : -Math.max(0, a.indexOf(b[0])); }
      S.view.x0 += sh; S.view.x1 += sh; }
    if (S.autoY) autoFitY(); gxLatestBtn();
    renderZones(); renderLv(); renderNear(); renderLegend(); draw();
  } catch (e) {
    $("loading").style.display = "grid"; $("loading").textContent = "Fehler: " + e.message;
    setTimeout(() => loadChart(resetView), 5000);
  }
}
async function loadState() {
  try {
    const s = await api(`/api/state?coin=${S.coin}`);
    S.stT = Date.now(); S.state = s; renderState();
  } catch (e) {}
}
async function loadAlerts() { try { S.alerts = await api("/api/alerts"); renderAlerts(); draw(); } catch (e) {} }

// ---------------------------------------------------------------- Heatmap-Bild
function buildHeatImage() {
  const h = S.data.heat;
  if (!h) { S.heatImg = null; return; }
  const bytes = h.bytes;
  S.heatBytes = bytes;
  const cv = document.createElement("canvas"); cv.width = h.cols; cv.height = h.rows;
  const cx = cv.getContext("2d"); const img = cx.createImageData(h.cols, h.rows);
  // Daten sind zeilenweise (rows x cols), Zeile 0 = oben
  const fI = S.inten || 1;
  for (let i = 0; i < bytes.length; i++) { const q = Math.min(255, Math.round(bytes[i] * fI)) * 4; const o = i * 4; img.data[o] = LUT[q]; img.data[o + 1] = LUT[q + 1]; img.data[o + 2] = LUT[q + 2]; img.data[o + 3] = LUT[q + 3]; }
  cx.putImageData(img, 0, 0);
  S.heatImg = cv;
}
function heatValueAt(col, price) {
  const d = S.data, h = d && d.heat; if (!h || col < 0 || col >= h.cols) return 0;
  const row = Math.floor((d.pmax - price) / (d.pmax - d.pmin) * h.rows);
  if (row < 0 || row >= h.rows) return 0;
  const q = S.heatBytes[row * h.cols + col] / 255;
  return h.vmax * Math.pow(q, 1 / h.gamma);
}

// ---------------------------------------------------------------- Geometrie
const cv = $("chart"), ctx = cv.getContext("2d");
function size() { const r = $("wrap").getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); S.W = r.width; S.H = r.height;
  const small = r.width < 560; AXIS_W = small ? 56 : 70; PROF_W = small ? 70 : 150; const b = $("toLast"); if (b) b.style.right = AXIS_W + PROF_W + 14 + "px"; }
function plotRect() { const W = S.W || 800, H = S.H || 500; return { x: 0, y: 0, w: W - AXIS_W - PROF_W, h: H - BOTTOM_H }; }
const xOf = (i) => { const r = plotRect(); return (i - S.view.x0) / (S.view.x1 - S.view.x0) * r.w; };
const iOf = (x) => { const r = plotRect(); return S.view.x0 + x / r.w * (S.view.x1 - S.view.x0); };
const yOf = (p) => { const r = plotRect(); return (S.view.p1 - p) / (S.view.p1 - S.view.p0) * r.h; };
const pOf = (y) => { const r = plotRect(); return S.view.p1 - y / r.h * (S.view.p1 - S.view.p0); };
function candleIndexForTime(sec) {
  const t = S.data.candles.t; let lo = 0, hi = t.length - 1;
  if (sec < t[0]) return -1;
  if (sec >= t[t.length - 1] + S.tf * 60) return t.length - 1 + (sec - t[t.length - 1]) / (S.tf * 60);
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (t[m] <= sec) lo = m; else hi = m - 1; }
  return lo + Math.min(0.999, (sec - t[lo]) / (S.tf * 60));
}

function fitView(all) {
  const n = S.data.candles.t.length;
  if (all) { S.view.x0 = -1; S.view.x1 = n - 1 + Math.max(4, n * 0.12); }
  S.follow = true; autoFitY();
}
function autoFitY() {
  const c = S.data.candles, n = c.t.length;
  const a = Math.max(0, Math.floor(S.view.x0)), b = Math.min(n - 1, Math.ceil(S.view.x1));
  let lo = Infinity, hi = -Infinity;
  for (let i = a; i <= b; i++) { lo = Math.min(lo, c.l[i]); hi = Math.max(hi, c.h[i]); }
  if (!isFinite(lo)) return;
  const p = S.data.price || c.c[n - 1];
  const z = Math.min(1, Math.max(0, (b - a) / Math.max(20, n - 1))), k = Math.pow(z, 1.5);   // 1 = alles im Bild, 0 = stark hineingezoomt
  const span = Math.max(hi - lo, p * (0.0015 + 0.0185 * k));
  const padv = Math.max(span * (0.18 + 0.37 * k), p * 0.045 * k);
  S.view.p0 = Math.max(p * 0.01, lo - padv); S.view.p1 = hi + padv;
}

// ---------------------------------------------------------------- Zeichnen
let drawPending = false;
function draw() { if (!drawPending) { drawPending = true; requestAnimationFrame(() => { drawPending = false; drawNow(); }); } }
function drawNow() {
  if (!S.W) size();
  const W = S.W, H = S.H, r = plotRect(), d = S.data;
  ctx.clearRect(0, 0, W, H); HIT.length = 0;
  ctx.fillStyle = "#0d0716"; ctx.fillRect(0, 0, W, H);
  if (!d) return;
  const c = d.candles, n = c.t.length;
  const cw = r.w / (S.view.x1 - S.view.x0);

  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, r.w, r.h); ctx.clip();
  // Heatmap
  if (S.heatImg) {
    const h = d.heat;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "low";
    const x = xOf(-0.5), y = yOf(d.pmax), w = h.cols * cw, hh = yOf(d.pmin) - y;
    ctx.drawImage(S.heatImg, x, y, w, hh);
  }
  drawGrid(r);
  if (S.layers.volume) drawVolumeProfile(r);
  // Kerzen
  const a = Math.max(0, Math.floor(S.view.x0) - 1), b = Math.min(n - 1, Math.ceil(S.view.x1) + 1);
  const bw = Math.max(1, cw * 0.62);
  for (let i = a; i <= b; i++) {
    const up = c.c[i] >= c.o[i], x = xOf(i);
    ctx.strokeStyle = ctx.fillStyle = up ? COLORS.green : COLORS.red;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(Math.round(x) + 0.5, yOf(c.h[i])); ctx.lineTo(Math.round(x) + 0.5, yOf(c.l[i])); ctx.stroke();
    const y1 = yOf(Math.max(c.o[i], c.c[i])), y2 = yOf(Math.min(c.o[i], c.c[i]));
    ctx.fillRect(x - bw / 2, y1, bw, Math.max(1, y2 - y1));
  }
  if (S.layers.bubbles) drawBubbles(r);
  if (S.layers.walls) drawWalls(r, cw);
  ctx.restore();

  drawProfiles(r);
  drawAxes(r, cw);
  drawLevelLines(r);
  drawCrosshair(r);
}

// Waagerechte Linien (Preis, Zonen, Hyperliquid, Alarme) wie bei TradingView bis zur Preisachse,
// mit farbigem Preis-Label auf der Achse und Kerzen-Countdown unter dem aktuellen Preis.
function drawLevelLines(r) {
  const d = S.data, right = r.w + PROF_W, lines = [];
  // V30: dieselben Level und Nummern wie in der Tabelle; ★ und durchgezogene Linie = stärkstes
  const LVW = lvView(), lvBoxes = [];
  for (const z of LVW.list) { const L = { p: z.p, col: z.lev ? LEVC[z.lev] : z.up ? COLORS.gold : COLORS.violet, alpha: z.top ? 0.95 : 0.6, w: z.top ? 2 : 1, dash: z.top ? null : [7, 5], kind: "zone", z, lbox: `${lvTag(z)} ${fmtPrice(z.p)} $ · ${fmtUsd1(z.usd)}` }; lines.push(L); lvBoxes.push(L); }
  if (S.hl) for (const z of d.hl_levels || []) lines.push({ p: z.price, col: COLORS.teal, alpha: 0.7, dash: [3, 4],
    box: `HL ${fmtPrice(z.price)} $ · ${fmtUsd(z.usd)}`, kind: "hl", z });
  for (const a of S.alerts) {
    if (a.coin !== S.coin || a.status === "closed") continue;
    if (a.simple) { lines.push({ p: +a.trigger.value, col: COLORS.gold2, alpha: 1, dash: [6, 3], kind: "sal", a, tag: "🔔 " + fmtPrice(+a.trigger.value) + (a.repeat ? " 🔁" : "") }); continue; }
    const ref = a.entry || (a.trigger.type === "price" ? a.trigger.value : null);
    if (ref) lines.push({ p: +ref, col: "#ffffff", alpha: 0.85, dash: [6, 3], kind: "al", a,
      tag: (a.direction === "buy" ? "Kauf " : "Verkauf ") + (a.status === "armed" ? "(wartet)" : "Einstieg") });
    lines.push({ p: a.sl, col: COLORS.red, alpha: 0.9, dash: [6, 3], tag: "SL", kind: "sl", a });
    a.tps.forEach((t, k) => lines.push({ p: t, col: COLORS.green, alpha: 0.9, dash: [6, 3], kind: "tp", a,
      tag: `TP${k + 1}` + (a.hits.includes(`TP${k + 1}`) ? " ✓" : "") }));
  }
  lines.push(...lvLines());
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, S.W, r.h); ctx.clip();
  for (const L of lines) {
    const y = Math.round(yOf(L.p)) + 0.5; if (y < 0 || y > r.h) continue;
    ctx.globalAlpha = L.alpha; ctx.strokeStyle = L.col; ctx.lineWidth = L.w || 1; ctx.setLineDash(L.dash || []);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(right, y); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.setLineDash([]);
  // Preislinie
  const py = Math.round(yOf(d.price)) + 0.5;
  ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(right, py); ctx.stroke(); ctx.setLineDash([]);
  // Boxen im Chart und Markierungen der Alarme
  const placed = lvPlace(r, lvBoxes, d.price);
  for (const L of lines) {
    const y = yOf(L.p); if (y < 10 || y > r.h - 10) continue;
    if (L.kind) HIT.push({ k: L.kind === "sal" ? "al" : "lvl", y, L, a: L.a });
    if (L.box) boxLabel(r.w - 8, y, L.box, L.col, placed);
    if (L.tag) { ctx.font = "bold 11px Inter, sans-serif"; const w = ctx.measureText(L.tag).width + 10;
      ctx.fillStyle = L.col; roundRect(130, y - 9, w, 18, 4); ctx.fill();
      ctx.fillStyle = "#0d0716"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(L.tag, 135, y + 0.5);
      if (L.kind === "sal") { const x0 = 130 + w + 3; ctx.fillStyle = "#2a1d3d"; roundRect(x0, y - 9, 18, 18, 4); ctx.fill(); ctx.strokeStyle = L.col; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("✕", x0 + 9, y + 0.5); HIT.push({ k: "alx", x0, x1: x0 + 18, y0: y - 9, y1: y + 9, a: L.a }); } }
  }
  // Labels auf der Preisachse
  for (const L of lines) { const y = yOf(L.p); if (y < 8 || y > r.h - 8) continue;
    label(right + 4, y, fmtPrice(L.p), L.col, L.col === "#ffffff" || L.col === COLORS.gold || L.col === COLORS.gold2 || L.col === COLORS.teal || L.col === COLORS.green ? "#0d0716" : "#fff"); }
  ctx.restore();
  priceLabel(right + 4, py, d.price);
}
// V30: Beschriftungen der Level so stapeln, dass sich nichts überdeckt (vom Kurs weg nach außen), mit Verbindungsstrich zur Linie; Level außerhalb des Bildes stehen klein am Rand
function lvPlace(r, B, price) {
  const py = yOf(price), used = [py], H = 23, out = { up: [], dn: [] };
  for (const up of [true, false]) { const A = B.filter((L) => L.z.up === up).sort((a, b) => up ? a.p - b.p : b.p - a.p); let last = up ? py + 1 : py - 1; const V = [];
    for (const L of A) { const y = yOf(L.p); if (y < 0 || y > r.h) { out[up ? "up" : "dn"].push(L); continue; } last = up ? Math.min(y, last - H) : Math.max(y, last + H); V.push([L, y, last]); }
    // reicht der Platz nicht, wird von außen her zurückgeschoben
    let lim = up ? (out.up.length ? 34 : 12) : r.h - (out.dn.length ? 34 : 12); for (let i = V.length - 1; i >= 0; i--) { V[i][2] = up ? Math.max(V[i][2], lim) : Math.min(V[i][2], lim); lim = V[i][2] + (up ? H : -H); }
    for (const [L, y, yy] of V) { ctx.font = "bold 12px Inter, Segoe UI, sans-serif"; const w = ctx.measureText(L.lbox).width + 16, xR = r.w - 8; if (Math.abs(yy - y) > 1) { ctx.strokeStyle = L.col; ctx.globalAlpha = 0.8; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xR - w - 14, y); ctx.lineTo(xR - w, yy); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = "rgba(14,8,22,.92)"; roundRect(xR - w, yy - 11, w, 22, 6); ctx.fill(); ctx.strokeStyle = L.col; ctx.lineWidth = L.z.top ? 1.8 : 1; ctx.stroke(); ctx.fillStyle = L.col; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(L.lbox, xR - w + 8, yy + 0.5); used.push(yy); } }
  for (const [k, y] of [["up", 13], ["dn", r.h - 13]]) if (out[k].length) { const n = r.w < 560 ? 2 : 4, t = (k === "up" ? "↑ " : "↓ ") + out[k].slice(0, n).map((L) => `${lvTag(L.z)} ${fmtPrice(L.p)}`).join("  ·  ") + (out[k].length > n ? "  …" : ""); ctx.font = "bold 11.5px Inter, Segoe UI, sans-serif"; const w = ctx.measureText(t).width + 16; ctx.fillStyle = "rgba(14,8,22,.92)"; roundRect(r.w - 8 - w, y - 10, w, 20, 6); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = k === "up" ? COLORS.gold : COLORS.violet; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(t, r.w - w, y + 0.5); used.push(y); }
  return used;
}
function countdown() {
  const sec = S.tf * 60, now = Date.now() / 1000;
  let left = Math.max(0, Math.ceil((Math.floor(now / sec) + 1) * sec - now));
  const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), s2 = left % 60;
  if (S.tf >= 1440) { const dd = Math.floor(h / 24); return dd ? `${dd}T ${pad2(h % 24)}:${pad2(m)}` : `${pad2(h)}:${pad2(m)}:${pad2(s2)}`; }
  return h ? `${pad2(h)}:${pad2(m)}:${pad2(s2)}` : `${pad2(m)}:${pad2(s2)}`;
}
function priceLabel(x, y, price) {
  const c = S.data.candles, n = c.t.length; const up = n ? c.c[n - 1] >= c.o[n - 1] : true;
  const bg = up ? COLORS.green : COLORS.red, w = AXIS_W - 6;
  ctx.fillStyle = bg; roundRect(x, y - 10, w, 36, 5); ctx.fill(); HIT.push({ k: "plabel", x0: x, x1: x + w, y0: y - 10, y1: y + 26 });
  ctx.fillStyle = "#0d0716"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.font = "bold 12px Inter, Segoe UI, sans-serif"; ctx.fillText(fmtPrice(price), x + 6, y + 0.5);
  ctx.font = "11px Inter, Segoe UI, sans-serif"; ctx.fillText(countdown(), x + 6, y + 16);
}

function drawGrid(r) {
  if (!S.grid) return;
  ctx.strokeStyle = "rgba(255,255,255,.04)"; ctx.lineWidth = 1;
  for (const p of priceTicks()) { const y = Math.round(yOf(p)) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(r.w, y); ctx.stroke(); }
}
function priceTicks() {
  const span = S.view.p1 - S.view.p0; const raw = span / 6; const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw);
  const out = []; for (let p = Math.ceil(S.view.p0 / step) * step; p <= S.view.p1; p += step) out.push(p); return out;
}
function drawAxes(r, cw) {
  ctx.fillStyle = "#0d0716"; ctx.fillRect(r.w + PROF_W, 0, AXIS_W, S.H); ctx.fillRect(0, r.h, S.W, BOTTOM_H);
  ctx.fillStyle = "#9a8db0"; ctx.font = "12px Inter, Segoe UI, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  for (const p of priceTicks()) ctx.fillText(fmtPrice(p), r.w + PROF_W + (AXIS_W < 70 ? 5 : 10), yOf(p));
  // Zeitachse
  const c = S.data.candles; if (!c.t.length) return;
  const steps = [5, 15, 30, 60, 120, 240, 360, 720, 1440, 2880, 10080, 43200, 129600, 262800, 525600].filter((s) => s >= S.tf);   // V22: bis zu 1 Jahr Abstand (lange Zeiträume)
  const pxPerMin = cw / S.tf; const step = steps.find((s) => s * pxPerMin >= 110) || steps[steps.length - 1];
  const t0 = c.t[Math.max(0, Math.floor(S.view.x0))] || c.t[0];
  const tz = new Date().getTimezoneOffset() * 60;
  let t = Math.ceil((t0 - tz) / (step * 60)) * step * 60 + tz;
  ctx.textAlign = "center";
  const tEnd = c.t[c.t.length - 1] + (S.view.x1 - c.t.length) * S.tf * 60;
  for (let k = 0; k < 60 && t <= tEnd; k++, t += step * 60) {
    const i = candleIndexForTime(t); if (i < 0) continue; const x = xOf(Math.floor(i) + (i % 1) - 0.5 + 0.5);
    if (x < 30 || x > r.w - 20) continue;
    ctx.fillText(step >= 43200 ? ((d) => `${pad2(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`)(new Date(t * 1000)) : fmtTime(t, step >= 1440), x, r.h + BOTTOM_H / 2);
  }
}
function label(x, y, text, bg, fg, axis) {
  ctx.font = "bold 12px Inter, Segoe UI, sans-serif"; const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = bg; roundRect(x, y - 10, w, 20, 5); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(text, x + 6, y + 0.5);
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function rowY(row) { const d = S.data; return yOf(d.pmax - (row + 0.5) / d.rows * (d.pmax - d.pmin)); }
function drawVolumeProfile(r) {
  const vp = S.data.volume; if (!vp) return;
  const rows = S.data.rows, maxW = Math.min(S.profW || 110, r.w * 0.3);
  let mx = 0; for (let i = 0; i < rows; i++) mx = Math.max(mx, vp.buy[i] + vp.sell[i]);
  if (!mx) return;
  const rh = Math.max(1, Math.abs(yOf(S.data.pmin) - yOf(S.data.pmax)) / rows);
  for (let i = 0; i < rows; i++) {
    const tot = vp.buy[i] + vp.sell[i]; if (!tot) continue;
    const y = yOf(S.data.pmin + (i + 0.5) / rows * (S.data.pmax - S.data.pmin)); if (y < -2 || y > r.h + 2) continue;
    const wb = vp.buy[i] / mx * maxW, ws = vp.sell[i] / mx * maxW;
    const inVA = i >= vp.val && i <= vp.vah;
    ctx.globalAlpha = inVA ? VPC.vaO : VPC.oO; ctx.fillStyle = VPC.up; ctx.fillRect(0, y - rh / 2, wb, rh);
    ctx.fillStyle = VPC.dn; ctx.fillRect(wb, y - rh / 2, ws, rh); ctx.globalAlpha = 1;
  }
  // V21b: POC, VAH und VAL wie TradingView (Linien bis an den rechten Rand auf Wunsch), Farben in den Einstellungen
  const yAt = (row) => yOf(S.data.pmin + row / rows * (S.data.pmax - S.data.pmin)), pAt = (row) => S.data.pmin + row / rows * (S.data.pmax - S.data.pmin);
  const line = (y, col, txt, dash) => { if (y < -2 || y > r.h + 2) return; ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VPC.ext ? r.w : maxW + 30, y); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    ctx.fillStyle = col; ctx.font = "bold 10.5px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText(txt, maxW + 34, y - 2); };
  line(yAt(vp.poc + 0.5), VPC.poc, "POC " + fmtPrice(pAt(vp.poc + 0.5)), [2, 3]);
  if (VPC.vaL) { line(yAt(vp.vah + 1), VPC.va, "VAH " + fmtPrice(pAt(vp.vah + 1)), [5, 4]); line(yAt(vp.val), VPC.va, "VAL " + fmtPrice(pAt(vp.val)), [5, 4]); }
  HIT.push({ k: "vp", x1: maxW, poc: { y: yAt(vp.poc + 0.5), p: pAt(vp.poc + 0.5) }, vah: VPC.vaL ? { y: yAt(vp.vah + 1), p: pAt(vp.vah + 1) } : null, val: VPC.vaL ? { y: yAt(vp.val), p: pAt(vp.val) } : null, x2: VPC.ext ? r.w : maxW + 110 });
}
function drawProfiles(r) {
  const d = S.data, rows = d.rows, x0 = r.w, small = PROF_W < 100, mid = x0 + (small ? 20 : 52);
  ctx.fillStyle = "#0b0612"; ctx.fillRect(x0, 0, PROF_W, r.h);
  ctx.strokeStyle = "rgba(255,255,255,.05)"; ctx.beginPath(); ctx.moveTo(x0 + 0.5, 0); ctx.lineTo(x0 + 0.5, r.h); ctx.stroke();
  const rh = Math.max(1, Math.abs(yOf(d.pmin) - yOf(d.pmax)) / rows);
  const pr = d.profile; let mx = 0;
  for (let i = 0; i < rows; i++) mx = Math.max(mx, pr.longs[i] + pr.shorts[i]);
  const maxW = PROF_W - (small ? 24 : 60);
  if (mx) for (let i = 0; i < rows; i++) {
    const v = pr.longs[i] + pr.shorts[i]; if (!v) continue;
    const y = yOf(d.pmin + (i + 0.5) / rows * (d.pmax - d.pmin)); if (y < 0 || y > r.h) continue;
    const t = Math.pow(v / mx, 0.6);
    ctx.fillStyle = lutColor(0.45 + t * 0.55, 0.95); ctx.fillRect(mid + 2, y - rh / 2, t * maxW, Math.max(1, rh));
  }
  if (S.hl) {
    const hp = d.hl_profile; let hm = 0; for (let i = 0; i < rows; i++) hm = Math.max(hm, hp.longs[i] + hp.shorts[i]);
    if (hm) for (let i = 0; i < rows; i++) {
      const v = hp.longs[i] + hp.shorts[i]; if (!v) continue;
      const y = yOf(d.pmin + (i + 0.5) / rows * (d.pmax - d.pmin)); if (y < 0 || y > r.h) continue;
      const w = Math.pow(v / hm, 0.6) * (small ? 18 : 48);
      ctx.fillStyle = "rgba(45,224,200,.85)"; ctx.fillRect(mid - w, y - rh / 2, w, Math.max(1, rh));
    }
    ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(small ? "HL" : "Hyperliquid", mid - (small ? 10 : 24), 12);
  }
  ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("Modell", mid + (small ? 24 : 40), 12);
}
function boxLabel(xRight, y, text, col, placed) {
  ctx.font = "bold 12px Inter, Segoe UI, sans-serif"; const w = ctx.measureText(text).width + 16;
  let yy = y; for (const p of placed) if (Math.abs(p - yy) < 22) yy = p + 22 * Math.sign(yy - p || 1);
  placed.push(yy);
  ctx.fillStyle = "rgba(14,8,22,.92)"; roundRect(xRight - w, yy - 11, w, 22, 6); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = col; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(text, xRight - w + 8, yy + 0.5);
}
function drawBubbles(r) {
  const bs = S.data.bubbles || []; const c = S.data.candles; if (!c.t.length) return;
  const zoom = Math.min(1.4, Math.max(0.5, Math.sqrt((r.w / (S.view.x1 - S.view.x0)) / 8)));
  const groups = new Map();
  for (const b of bs) {
    const i = Math.floor(candleIndexForTime(b.t / 1000)); if (i < S.view.x0 - 1 || i > S.view.x1 + 1) continue;
    const k = i + "|" + b.side + "|" + b.kind; const g = groups.get(k);
    if (g) { g.pv += b.price * b.usd; g.usd += b.usd; } else groups.set(k, { i, side: b.side, kind: b.kind, usd: b.usd, pv: b.price * b.usd });
  }
  const list = [...groups.values()].sort((a, b) => b.usd - a.usd).slice(0, 400).reverse();
  for (const b of list) {
    b.price = b.pv / b.usd;
    const x = xOf(b.i), y = yOf(b.price); if (y < -30 || y > r.h + 30) continue;
    const rad = Math.min(30, Math.max(3, Math.sqrt(b.usd / 1e5) * 2.2)) * zoom; HIT.push({ k: "bub", x, y, rad, b });
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
    if (b.kind === "liq") { ctx.fillStyle = "rgba(255,214,0,.12)"; ctx.strokeStyle = "rgba(255,214,0,.9)"; }
    else if (b.side === "buy") { ctx.fillStyle = "rgba(34,211,166,.28)"; ctx.strokeStyle = "rgba(34,211,166,.9)"; }
    else { ctx.fillStyle = "rgba(255,77,109,.28)"; ctx.strokeStyle = "rgba(255,77,109,.9)"; }
    ctx.lineWidth = 1.2; ctx.fill(); ctx.stroke();
    if (rad > 13) { ctx.fillStyle = "#fff"; ctx.font = "bold 10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(fmtUsdShort(b.usd), x, y); }
  }
}
function drawWalls(r, cw) {
  const n = S.data.candles.t.length; const x = xOf(n - 1) + cw * 1.2; if (x > r.w) return;
  let mx = 0; for (const w of S.data.walls || []) mx = Math.max(mx, w.usd);
  for (const w of S.data.walls || []) {
    const y = yOf(w.price); if (y < 0 || y > r.h) continue;
    const room = r.w - x - 8; if (room < 20) continue;
    const len = Math.min(room - 46, 14 + w.usd / mx * 46);
    ctx.fillStyle = w.side === "bid" ? "rgba(34,211,166,.85)" : "rgba(255,77,109,.85)";
    ctx.fillRect(x, y - 2, Math.max(6, len), 4); HIT.push({ k: "wall", x0: x - 3, x1: x + Math.max(6, len) + (room > 70 ? 56 : 4), y, w });
    if (room > 70) { ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(fmtUsdShort(w.usd) + " $", x + Math.max(6, len) + 4, y); }
  }
}
// V22: Fadenkreuz plus Erklärung zu allem unter der Maus (Orderbuch-Wände, Bubbles, Zonen, Alarme, Volumenprofil, Profile, Achsen)
function hoverInfo(r, m) {
  const d = S.data, out = [], p = pOf(m.y), side = (s) => s === "short" ? "Short" : "Long";
  const box = (title, body, col) => out.push(`<div class="tt"><b style="color:${col || "#ffd36b"}">${title}</b>${body ? `<div class="tb">${body}</div>` : ""}</div>`);
  // je Art nur das Nächste – liegen mehrere Orderbuch-Wände übereinander, stehen sie in einer Box (höchstens 4)
  const walls = HIT.filter((h) => h.k === "wall" && m.x >= h.x0 && m.x <= h.x1 && Math.abs(m.y - h.y) <= 6).sort((a, b) => Math.abs(m.y - a.y) - Math.abs(m.y - b.y)).slice(0, 4);
  if (walls.length) { const bid0 = walls[0].w.side === "bid";
    box(walls.length > 1 ? TL("🧱 Orderbuch-Wände", "🧱 Order book walls", "🧱 جدران دفتر الأوامر") : bid0 ? TL("🧱 Orderbuch-Wand · Kaufaufträge (Bid)", "🧱 Order book wall · buy orders (bid)", "🧱 جدار دفتر الأوامر · أوامر شراء") : TL("🧱 Orderbuch-Wand · Verkaufsaufträge (Ask)", "🧱 Order book wall · sell orders (ask)", "🧱 جدار دفتر الأوامر · أوامر بيع"),
      walls.map((h) => `<span style="color:${h.w.side === "bid" ? COLORS.green : COLORS.red}">${fmtUsd(h.w.usd)} @ ${fmtPrice(h.w.price)} $ · ${h.w.side === "bid" ? TL("Kauf", "buy", "شراء") : TL("Verkauf", "sell", "بيع")}</span>`).join("<br>") + "<br>"
      + TL("Große Limit-Orders im Binance-Orderbuch (Stufen ±0,05 % zusammengefasst): grün = Kaufaufträge unter dem Kurs (Unterstützung), rot = Verkaufsaufträge darüber (Widerstand). Sie können den Kurs bremsen – aber auch jederzeit wieder verschwinden.", "Large limit orders in the Binance order book (levels ±0.05 % combined): green = buy orders below the price (support), red = sell orders above (resistance). They can slow the price down – but can also be pulled at any time.", "أوامر كبيرة في دفتر أوامر Binance: أخضر شراء (دعم)، أحمر بيع (مقاومة). قد تُسحب في أي وقت."), bid0 ? COLORS.green : COLORS.red); }
  const bub = HIT.filter((h) => h.k === "bub" && Math.hypot(m.x - h.x, m.y - h.y) <= h.rad + 3).sort((a, b) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(m.x - b.x, m.y - b.y))[0];
  const lvl = HIT.filter((h) => h.k === "lvl" && Math.abs(m.y - h.y) <= 5).sort((a, b) => Math.abs(m.y - a.y) - Math.abs(m.y - b.y))[0];
  for (const h of HIT) {
    if (h.k === "al" && Math.abs(m.y - h.y) <= 5) { box(TL("🔔 Preis-Alarm", "🔔 Price alert", "🔔 تنبيه سعر"), `${fmtPrice(h.L.p)} $<br>` + TL("Linie ziehen = verschieben · ✕ = löschen", "Drag the line = move · ✕ = delete", "اسحب الخط للتحريك · ✕ للحذف"), COLORS.gold2); continue; }
    if (h.k === "wall") continue;
    else if (h.k === "bub" && h === bub) { const b = h.b;
      if (b.kind === "liq") box(b.side === "long" ? TL("🟡 Liquidierte Longs", "🟡 Liquidated longs", "🟡 تصفية مراكز شراء") : TL("🟡 Liquidierte Shorts", "🟡 Liquidated shorts", "🟡 تصفية مراكز بيع"),
        `${fmtUsd(b.usd)} · Ø ${fmtPrice(b.price)} $<br>` + TL(`${side(b.side)}-Positionen wurden in dieser Kerze zwangsgeschlossen (Binance).`, `${side(b.side)} positions were force-closed in this candle (Binance).`, "مراكز أُغلقت قسراً في هذه الشمعة (Binance)."), "#ffd600");
      else box(b.side === "buy" ? TL("🟢 Große Market-Käufe", "🟢 Large market buys", "🟢 مشتريات سوقية كبيرة") : TL("🔴 Große Market-Verkäufe", "🔴 Large market sells", "🔴 مبيعات سوقية كبيرة"),
        `${fmtUsd(b.usd)} · Ø ${fmtPrice(b.price)} $<br>` + TL("Aggressive Trades in dieser Kerze (Binance, Trades ab der Bubble-Schwelle in den Einstellungen).", "Aggressive trades in this candle (Binance, trades above the bubble threshold in the settings).", "صفقات قوية في هذه الشمعة (Binance)."), b.side === "buy" ? COLORS.green : COLORS.red); }
    else if (h.k === "lvl" && h === lvl) { const L = h.L, z = L.z;
      if (L.kind === "zone") box((z.top ? "★ " : "🔥 ") + TL(`Level ${lvTag(z)}`, `Level ${lvTag(z)}`, `المستوى ${lvTag(z)}`) + (z.top ? TL(z.lev ? ` (stärkstes bei ${z.lev}x)` : " (stärkstes dieser Seite)", z.lev ? ` (strongest at ${z.lev}x)` : " (strongest of this side)", " (الأقوى)") : ""), `≈ ${fmtUsd1(z.usd)} @ ${fmtPrice(z.p)} $ (${z.pct >= 0 ? "+" : ""}${z.pct.toFixed(1).replace(".", ",")} %)<br>` + TL(`Geschätzte offene ${z.up ? "Short" : "Long"}-Positionen, die hier liquidiert würden (Modell aus Open Interest und Hebel). Der Kurs läuft oft zu solchen Zonen – keine Garantie.`, `Estimated open ${z.up ? "short" : "long"} positions that would be liquidated here (model from open interest and leverage). Price often moves towards such zones – no guarantee.`, "مراكز مفتوحة تقديرية ستُصفّى هنا (نموذج). لا ضمان."), L.col);
      else if (L.kind === "hl") box(TL("🐋 Hyperliquid – echte Liquidationspreise", "🐋 Hyperliquid – real liquidation prices", "🐋 Hyperliquid – أسعار تصفية حقيقية"), `≈ ${fmtUsd(z.usd)} @ ${fmtPrice(z.price)} $<br>` + TL("Liquidationspreise der Positionen der größten Wallets auf Hyperliquid (öffentlich einsehbar).", "Liquidation prices of the positions of the largest wallets on Hyperliquid (public data).", "أسعار تصفية أكبر المحافظ على Hyperliquid."), L.col);
      else box(TL("🔔 Dein Alarm", "🔔 Your alert", "🔔 تنبيهك") + ` · ${L.tag}`, `${fmtPrice(L.p)} $` + (L.a ? ` · ${L.a.direction === "buy" ? TL("Kauf", "Buy", "شراء") : TL("Verkauf", "Sell", "بيع")} ${L.a.coin}` : ""), L.col); }
    else if (h.k === "plabel" && m.x >= h.x0 && m.x <= h.x1 && m.y >= h.y0 && m.y <= h.y1) box(TL("Aktueller Preis", "Current price", "السعر الحالي"), TL("Darunter: Zeit bis zum Schluss der laufenden Kerze.", "Below: time until the current candle closes.", "تحته: الوقت حتى إغلاق الشمعة."), "#fff");
    else if (h.k === "vp" && S.layers.volume && m.x <= h.x2) {
      for (const [k, v, txt] of [["POC", h.poc, TL("Point of Control – Preis mit dem meisten gehandelten Volumen im Zeitraum.", "Point of control – price with the most traded volume in the range.", "السعر صاحب أعلى حجم تداول.")], ["VAH", h.vah, TL("Value Area High – obere Grenze der 70 % des Volumens.", "Value area high – upper edge of 70 % of the volume.", "الحد الأعلى لمنطقة القيمة (70 %).")], ["VAL", h.val, TL("Value Area Low – untere Grenze der 70 % des Volumens.", "Value area low – lower edge of 70 % of the volume.", "الحد الأدنى لمنطقة القيمة (70 %).")]])
        if (v && Math.abs(m.y - v.y) <= 5) box(`${k} · ${fmtPrice(v.p)} $`, txt, k === "POC" ? VPC.poc : VPC.va);
      if (m.x <= h.x1 && d.volume) { const row = Math.floor((p - d.pmin) / (d.pmax - d.pmin) * d.rows), vb = d.volume.buy[row] || 0, vs = d.volume.sell[row] || 0;
        if (vb + vs > 0) box(TL("📊 Volumenprofil", "📊 Volume profile", "📊 ملف الحجم"), TL(`In diesem Preisbereich gehandelt: Kauf ${fmtUsd(vb)} · Verkauf ${fmtUsd(vs)}`, `Traded in this price band: buy ${fmtUsd(vb)} · sell ${fmtUsd(vs)}`, `الحجم هنا: شراء ${fmtUsd(vb)} · بيع ${fmtUsd(vs)}`), VPC.up); } }
  }
  if (m.x > r.w && m.x <= r.w + PROF_W) { const row = Math.floor((p - d.pmin) / (d.pmax - d.pmin) * d.rows), pr = d.profile, hp = d.hl_profile, L = pr.longs[row] || 0, Sh = pr.shorts[row] || 0;
    box(TL("Seitenprofil bei ", "Side profile at ", "الملف الجانبي عند ") + fmtPrice(p) + " $", TL(`Modell (rechts): geschätzt offen ${fmtUsd(L + Sh)}${L + Sh ? ` (Long ${fmtUsd(L)} · Short ${fmtUsd(Sh)})` : ""}`, `Model (right): estimated open ${fmtUsd(L + Sh)}${L + Sh ? ` (long ${fmtUsd(L)} · short ${fmtUsd(Sh)})` : ""}`, `النموذج: ${fmtUsd(L + Sh)}`)
      + (S.hl && hp ? "<br>" + TL(`Hyperliquid (links, türkis): echte Positionen ${fmtUsd((hp.longs[row] || 0) + (hp.shorts[row] || 0))}`, `Hyperliquid (left, teal): real positions ${fmtUsd((hp.longs[row] || 0) + (hp.shorts[row] || 0))}`, `Hyperliquid: ${fmtUsd((hp.longs[row] || 0) + (hp.shorts[row] || 0))}`) : ""), COLORS.gold); }
  if (m.x > r.w + PROF_W && !out.length) box(TL("Preisachse", "Price axis", "محور السعر"), TL("Ziehen = Preis zoomen · Mausrad = Preis zoomen · Doppelklick = automatisch", "Drag = zoom price · wheel = zoom price · double-click = auto", "اسحب للتكبير · نقر مزدوج = تلقائي"), "#fff");
  return out;
}
function drawCrosshair(r) {
  const m = S.mouse; const tip = $("tip");
  if (!m || !S.data || S.dragging) { tip.style.display = "none"; return; }
  if (m.y > r.h) { tip.innerHTML = `<div class="tt"><b>${TL("Zeitachse", "Time axis", "محور الزمن")}</b><div class="tb">${TL("Ziehen = Zeit strecken · Doppelklick = ganze Ansicht", "Drag = stretch time · double-click = full view", "اسحب لتكبير الزمن")}</div></div>`; tip.style.display = "block"; tip.style.left = Math.min(m.x + 14, S.W - 240) + "px"; tip.style.top = (r.h - 70) + "px"; return; }
  if (m.x <= r.w + PROF_W) { ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); if (m.x <= r.w) { ctx.moveTo(m.x, 0); ctx.lineTo(m.x, r.h); } ctx.moveTo(0, m.y); ctx.lineTo(r.w + PROF_W, m.y); ctx.stroke(); ctx.setLineDash([]); }
  const p = pOf(m.y); label(r.w + PROF_W + 4, m.y, fmtPrice(p), "#2a1d3d", "#fff");
  { const x0 = r.w + PROF_W - 22; ctx.fillStyle = "#2a1d3d"; roundRect(x0, m.y - 10, 20, 20, 5); ctx.fill(); ctx.strokeStyle = COLORS.gold2; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = COLORS.gold2; ctx.font = "bold 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("+", x0 + 10, m.y + 1); HIT.push({ k: "plus", x0, x1: x0 + 20, y0: m.y - 10, y1: m.y + 10, y: m.y }); }   // V27: „+“ an der Preisachse = Alarm-Menü
  const c = S.data.candles; const i = Math.round(iOf(m.x)), parts = hoverInfo(r, m);
  if (m.x <= r.w && i >= 0 && i < c.t.length) { const est = heatValueAt(i, p);
    parts.push(`<div class="tt"><b>${fmtTime(c.t[i], "full")}</b><div class="tb">${TL("Preis", "Price", "السعر")} ${fmtPrice(p)} $ · ${TL("Heatmap: geschätzt offen", "Heatmap: estimated open", "تقدير مفتوح")} <b>${fmtUsd(est)}</b><br>O ${fmtPrice(c.o[i])} · H ${fmtPrice(c.h[i])} · L ${fmtPrice(c.l[i])} · C ${fmtPrice(c.c[i])} · Vol ${fmtUsd(c.v[i])}</div></div>`); }
  if (!parts.length) { tip.style.display = "none"; return; }
  tip.innerHTML = parts.join(""); tip.style.display = "block";
  const tw = tip.offsetWidth || 260, th = tip.offsetHeight || 120, tx = m.x + 18 + tw > S.W - 4 ? m.x - tw - 14 : m.x + 18;
  tip.style.left = Math.max(4, tx) + "px"; tip.style.top = Math.max(4, Math.min(r.h - th - 4, m.y + 14)) + "px";
}

// V22: Farbskala der Heatmap (Wert je Feld) und Liquidationen nahe am Kurs (±2 / 5 / 10 %)
function renderLegend() {
  const el = $("hmLeg"); if (!el || !S.data) return; const h = S.data.heat;
  if (!el.dataset.g) { const st = [0.06, 0.25, 0.45, 0.62, 0.76, 0.88, 1].map((t) => `${lutColor(t)} ${Math.round(t * 100)}%`).join(","); el.querySelector("i").style.background = `linear-gradient(90deg,${lutColor(0.03)} 0%,${st})`; el.dataset.g = "1"; }
  $("hmLegMax").textContent = h ? fmtUsd(h.vmax) : "–";
}
function renderNear() {
  const el = $("nearLiq"); if (!el || !S.data) return; const N = S.data.near || [];
  if (!N.length) { el.innerHTML = `<div class="muted small">–</div>`; return; }
  el.innerHTML = `<table class="neart"><tr><th></th><th class="l">${TL("Longs darunter", "Longs below", "شراء تحت")}</th><th class="s">${TL("Shorts darüber", "Shorts above", "بيع فوق")}</th></tr>` +
    N.map((x) => { const tot = x.L + x.S || 1, pl = Math.round(x.L / tot * 100); return `<tr><td>±${x.k} %</td><td class="l">${fmtUsd(x.L)}</td><td class="s">${fmtUsd(x.S)}</td></tr><tr class="nbar"><td></td><td colspan="2"><div class="b-bar"><div class="b-bar-l" style="width:${pl}%"></div><div class="b-bar-s" style="width:${100 - pl}%"></div></div></td></tr>`; }).join("") + `</table>`;
}
// ---------------------------------------------------------------- Seitenleiste & Kopf
// V30: die stärksten Level aus derselben Liste wie Chart und Tabelle (mit denselben Nummern)
function renderZones() {
  const el = $("zones"), V = lvView(), pick = (up) => V.all.filter((z) => z.up === up).sort((a, b) => b.usd - a.usd).slice(0, 2), zs = [...pick(true), ...pick(false)].sort((a, b) => b.p - a.p);
  if (!zs.length) { el.innerHTML = `<div class="muted small">${TL("Noch keine Zonen.", "No zones yet.", "لا مناطق بعد.")}</div>`; return; }
  const p = S.data.price, now = `<div class="now">${TL("Preis", "Price", "السعر")} ${fmtPrice(p)} $</div>`; let html = "", done = false;
  for (const z of zs) { if (!done && !z.up) { html += now; done = true; }
    html += `<div class="z"><div><div class="zp ${z.up ? "short" : "long"}">${lvTag(z)} ${fmtPrice(z.p)} $</div><div class="zs">${z.up ? "Short" : "Long"}-${TL("Liquidationen", "liquidations", "تصفيات")} · ${z.pct >= 0 ? "+" : ""}${z.pct.toFixed(1).replace(".", ",")} %</div></div><div class="zu">${fmtUsd1(z.usd)} <button class="zal" data-zal="${z.p}" title="${TL("Alarm an dieser Zone", "Alert at this zone", "تنبيه")}">🔔</button></div></div>`; }
  el.innerHTML = html + (done ? "" : now);
}
function renderState() {
  const s = S.state; if (!s) return;
  $("coinName").textContent = { XAU: TL("Gold", "Gold", "الذهب"), XAG: TL("Silber", "Silver", "الفضة") }[s.coin] || s.coin; $("coinIcon").textContent = { BTC: "₿", ETH: "Ξ", SOL: "◎", XAU: "Au", XAG: "Ag" }[s.coin] || s.coin[0]; $("coinIcon").style.background = { XAU: "radial-gradient(circle at 35% 30%, #ffe28a, #c9961f)", XAG: "radial-gradient(circle at 35% 30%, #f3f6fa, #8f9bab)" }[s.coin] || "";
  $("priceBig").textContent = fmtPrice(s.price) + " $";
  $("bPrice").textContent = "$" + (s.price ? s.price.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–");
  const ch = s.change24 || 0; const el = $("chg");
  el.textContent = `${ch >= 0 ? "+" : ""}${ch.toFixed(1).replace(".", ",")} % · 24 Std.`; el.className = "chg " + (ch >= 0 ? "up" : "down");
  if (s.oi_all && s.oi_all.total) { $("oiAll").textContent = fmtUsd(s.oi_all.total); $("oiSource").textContent = s.oi_all.source || "alle Börsen"; }
  else if (s.oi_binance) { $("oiAll").textContent = fmtUsd(s.oi_binance); $("oiSource").textContent = "Binance"; }
  const d = new Date(s.updated_ms || Date.now());
  $("stand").textContent = `Stand ${pad2(d.getHours())}:${pad2(d.getMinutes())} · jede Minute neu`;
  // V21b: bei Bitcoin die 24-Stunden-Summen vom PC-Programm (wie im Fear-&-Greed-Ticker) – vorher nur ab dem Öffnen der Seite gezählt, darum oft 0
  const FL = s.coin === "BTC" && window.FG_LIQ24 ? (window.FG_LIQ24.binance || window.FG_LIQ24.multi) : null;
  const L = FL ? FL.L : s.liq24.longs, Sh = FL ? FL.S : s.liq24.shorts, tot = L + Sh || 1;
  $("liqLongs").textContent = Math.round(L).toLocaleString("de-DE"); $("liqShorts").textContent = Math.round(Sh).toLocaleString("de-DE");
  $("barL").style.width = (L / tot * 100) + "%"; $("barS").style.width = (Sh / tot * 100) + "%";
  const hl = s.hl || {};
  if (s.coin === "XAU" || s.coin === "XAG") $("hlInfo").textContent = TL("Für Gold und Silber gibt es hier keine Hyperliquid-Positionen.", "No Hyperliquid positions for gold and silver here.", "لا توجد مراكز Hyperliquid للذهب والفضة هنا.");
  else if (hl.error) $("hlInfo").textContent = hl.error;
  else if (hl.count != null) {
    const share = hl.share_pct != null ? `, das sind ${hl.share_pct.toFixed(0)} % aller offenen ${s.coin}-Positionen dort` : "";
    const t = new Date(hl.updated_ms);
    $("hlInfo").innerHTML = `${hl.count} offene ${s.coin}-Positionen der ${hl.wallets} größten Wallets, zusammen ${fmtUsd(hl.total_usd)}${share}.<br>Long ${fmtUsd(hl.long_usd)} · Short ${fmtUsd(hl.short_usd)}<br>Stand ${pad2(t.getHours())}:${pad2(t.getMinutes())}`;
  }
}
function renderAlerts() {
  const el = $("alertList");
  if (!S.alerts.length) { el.innerHTML = '<div class="muted small">Noch keine Alarme.</div>'; return; }
  const trigText = (t) => ({ now: "sofort", price: `Kurs ${t.op === "above" ? "über" : "unter"} ${fmtPrice(+t.value)} $`, zone: `Zone ab ${fmtUsd(+t.min_usd)}`, liq_wave: `Liq.-Welle ab ${fmtUsd(+t.min_usd)}`, big_order: `Order ab ${fmtUsd(+t.min_usd)}` }[t.type]);
  const st = { armed: "wartet", active: "aktiv", closed: "beendet" };
  const hm = (t) => { const d = new Date(t); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}. ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  el.innerHTML = S.alerts.map((a) => a.simple ? `<div class="al sal ${a.status}"><div class="h"><span class="dir">🔔 ${a.coin} ${fmtPrice(+a.trigger.value)} $</span><span>${a.status === "closed" ? `<button class="x" data-rearm="${a.id}" title="Alarm wieder einschalten">↻</button>` : ""}<button class="x" data-del="${a.id}" title="Löschen">✕</button></span></div>
    <div class="muted">${a.status === "closed" ? TL("ausgelöst", "triggered", "تم التفعيل") + " " + hm(a.triggered_at) : TL("wartet", "waiting", "بانتظار") + (a.repeat ? " · " + TL("meldet jedes Mal", "every time", "كل مرة") : "") + (a.triggered_at ? " · " + TL("zuletzt", "last", "آخر مرة") + " " + hm(a.triggered_at) : "")}</div></div>` : `<div class="al">
    <div class="h"><span class="dir ${a.direction}">${a.direction === "buy" ? "KAUF" : "VERKAUF"} ${a.coin}</span>
    <span><span class="st ${a.status}">${st[a.status]}</span> <button class="x" data-del="${a.id}" title="Löschen">✕</button></span></div>
    <div class="muted">${trigText(a.trigger)}${a.entry ? " · Einstieg " + fmtPrice(a.entry) : ""}</div>
    <div>SL ${fmtPrice(a.sl)} · TP ${a.tps.map(fmtPrice).join(" / ")}</div>
    ${a.hits.length ? `<div class="muted">Erreicht: ${a.hits.join(", ")}${a.result_r != null ? ` · Ergebnis ${a.result_r > 0 ? "+" : ""}${String(a.result_r).replace(".", ",")} R` : ""}</div>` : ""}
    ${a.note ? `<div class="muted">${escapeHtml(a.note)}</div>` : ""}</div>`).join("");
}
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(title, text) {
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = `<b>${escapeHtml(title)}</b>${escapeHtml(text)}`;
  $("toasts").appendChild(t); setTimeout(() => t.remove(), 20000); beep();
  if ("Notification" in window && Notification.permission === "granted") { try { new Notification(title, { body: text }); } catch (e) {} }
}

// ---------------------------------------------------------------- Bedienung
function segHandler(id, attr, fn) {
  $(id).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || !b.dataset[attr]) return;
    [...$(id).querySelectorAll("button")].forEach((x) => x.classList.toggle("on", x === b)); fn(b.dataset[attr]); });
}
function setup() {
  segHandler("tfSeg", "tf", (v) => { S.tf = +v; S.range = Math.min(S.tf * 3000, Math.max(S.range, S.tf * 200)); gxRangeBtn(); S.keepW = S.data ? S.view.x1 - S.view.x0 : 0; loadChart(true); });
  // V21b: lange Zeiträume brauchen größere Kerzen (höchstens ~2500 Kerzen) – Kerzengröße passt sich an
  segHandler("rangeSeg", "range", (v) => { S.range = +v; if (S.range / S.tf > 2500) { const ok = TFS.find((x) => S.range / x <= 2500) || 10080; S.tf = ok; document.querySelectorAll("#tfSeg button").forEach((b) => b.classList.toggle("on", +b.dataset.tf === ok)); } loadChart(true); });
  segHandler("sinceChips", "since", (v) => { S.since = +v; LSset("hm_since", v); loadChart(); renderLv(); });
  document.querySelectorAll("#sinceChips button").forEach((b) => b.classList.toggle("on", +b.dataset.since === S.since));
  const lmShow = () => { document.querySelectorAll("#lmChips button").forEach((b) => b.classList.toggle("on", b.dataset.lm === S.lm)); $("lnSum").style.display = S.lm === "sum" ? "" : "none"; $("lnEach").style.display = S.lm === "each" ? "" : "none"; };
  const lvAll = () => { renderZones(); renderLv(); draw(); };
  $("lmChips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.lm = b.dataset.lm; LSset("hm_lm", S.lm); lmShow(); lvAll(); }); lmShow();
  for (const [id, k, key, mx] of [["lnIn", "ln", "hm_ln", 8], ["leIn", "le", "hm_le", 4]]) { const el = $(id); el.value = S[k]; el.addEventListener("change", () => { S[k] = Math.min(mx, Math.max(1, Math.round(+el.value) || S[k])); el.value = S[k]; LSset(key, String(S[k])); lvAll(); }); }
  segHandler("hlChips", "hl", (v) => { S.hl = v === "1"; draw(); });
  $("levChips").innerHTML = S.meta.leverages.map((l) => `<button class="chip${S.levs.includes(l) ? " on" : ""}" data-lev="${l}">${l}x</button>`).join("");
  $("levChips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    b.classList.toggle("on"); S.levs = [...$("levChips").querySelectorAll(".on")].map((x) => +x.dataset.lev);
    if (!S.levs.length) { b.classList.add("on"); S.levs = [+b.dataset.lev]; } LSset("hm_levs", S.levs.join(",")); loadChart(); renderLv(); });
  $("sideChips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    b.classList.toggle("on"); S.sides = [...$("sideChips").querySelectorAll(".on")].map((x) => x.dataset.side);
    if (!S.sides.length) { b.classList.add("on"); S.sides = [b.dataset.side]; } loadChart(); renderLv(); });
  $("layerChips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    b.classList.toggle("on"); S.layers[b.dataset.layer] = b.classList.contains("on"); draw(); });
  const sel = $("coinSelect"); sel.innerHTML = S.meta.coins.map((c) => `<option value="${c}">${{ XAU: TL("Gold (XAU)", "Gold (XAU)", "الذهب (XAU)"), XAG: TL("Silber (XAG)", "Silver (XAG)", "الفضة (XAG)") }[c] || c}</option>`).join("");
  sel.addEventListener("change", () => { S.coin = sel.value; S.data = null; $("loading").style.display = "grid"; loadState(); loadChart(true); renderLv(); });
  $("zoomIn").onclick = () => { gxZoomX(0.75, plotRect().w * 0.85); gxDone(); };
  $("zoomOut").onclick = () => { gxZoomX(1.33, plotRect().w * 0.85); gxDone(); };
  $("autoBtn").onclick = () => { gxAuto(!S.autoY); gxDone(); };
  $("fitBtn").onclick = gxReset;

  // V27: Maus, Finger, Tastatur wie TradingView → gesten.js
  setupGestures(); setupPriceAlarm();
  window.addEventListener("resize", () => { size(); if (S.data && S.autoY) autoFitY(); draw(); });

  setupAlertForm(); setupV21();
}
let reloadTimer = null;
function reloadSoon() { // Heatmap passend zum sichtbaren Preisbereich neu laden, sobald der Nutzer kurz pausiert
  const d = S.data; if (!d) return;
  const span = S.view.p1 - S.view.p0, cur = d.pmax - d.pmin;
  if (S.view.p0 >= d.pmin && S.view.p1 <= d.pmax && span > cur * 0.4) return;
  clearTimeout(reloadTimer); reloadTimer = setTimeout(() => (S.dragging ? reloadSoon() : loadChart()), 260);
}
// ---------------------------------------------------------------- Alarm-Formular
// V21: Alarm-Formular öffnen und mit Preis und Richtung vorbelegen (Rechtsklick im Chart)
function openAlertAt(kind, p) {
  const f = $("alertForm"); f.classList.remove("hidden");
  const dir = kind === "sell" ? "sell" : "buy", b = f.querySelector(`.chips button[data-dir="${dir}"]`); if (b) b.click();
  f.trigger.value = p > (S.data ? S.data.price : p) ? "price_above" : "price_below"; f.trigger.dispatchEvent(new Event("change"));
  const v = String(Math.round(p)); f.tvalue.value = v; if (kind !== "price") f.entry.value = v; updateRR();
  f.scrollIntoView({ behavior: "smooth", block: "nearest" }); f.tvalue.focus();
}
// V21: weitere Einstellungen (Raster, Farbstärke, Volumenprofil, Schwellen)
function setupV21() {
  const g = $("gridChips"); if (g) { g.querySelectorAll("button").forEach((b) => b.classList.toggle("on", (b.dataset.grid === "1") === S.grid));
    g.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.grid = b.dataset.grid === "1"; LSset("hm_grid", S.grid ? "1" : "0"); g.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); draw(); }); }
  const rng = (id, key, sk, fn) => { const el = $(id); if (!el) return; el.value = S[sk]; const out = $(id + "V"); const show = () => { if (out) out.textContent = fn ? fn(+el.value) : el.value; }; show();
    el.addEventListener("input", () => { S[sk] = +el.value; LSset(key, el.value); show(); if (sk === "inten" && S.data) buildHeatImage(); draw(); }); };
  rng("intenR", "hm_inten", "inten", (v) => Math.round(v * 100) + " %"); rng("profR", "hm_profw", "profW", (v) => v + " px");
  // V21b: Volumenprofil-Farben und -Linien
  document.querySelectorAll("[data-vpc]").forEach((el) => { const k = el.dataset.vpc; if (el.type === "checkbox") el.checked = !!VPC[k]; else el.value = VPC[k];
    el.addEventListener(el.type === "checkbox" ? "change" : "input", () => { VPC[k] = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value; LSset("hm_vpc", JSON.stringify(VPC)); draw(); }); });
  for (const [id, key, d] of [["wallIn", "hm_wall", "1.5"], ["bubIn", "hm_bub", "0.25"]]) { const el = $(id); if (!el) continue; el.value = LS(key, d);
    el.addEventListener("change", () => { const v = parseFloat(String(el.value).replace(",", ".")); if (v > 0) LSset(key, String(v)); }); }
}
function setupAlertForm() {
  const f = $("alertForm");
  const showTv = () => { const t = f.trigger.value; f.querySelectorAll(".tv").forEach((l) => l.classList.toggle("hidden", !l.dataset.for.split(" ").includes(t))); };
  f.trigger.addEventListener("change", showTv); showTv();
  $("newAlert").onclick = () => { f.classList.toggle("hidden"); if (!f.classList.contains("hidden") && "Notification" in window && Notification.permission === "default") Notification.requestPermission(); };
  $("cancelAlert").onclick = () => { f.classList.add("hidden"); S.activeInput = null; };
  f.querySelectorAll(".chips button[data-dir]").forEach((b) => b.onclick = () => {
    S.dir = b.dataset.dir; f.querySelectorAll(".chips button[data-dir]").forEach((x) => x.classList.toggle("on", x === b)); });
  f.querySelectorAll("input").forEach((inp) => {
    if (["tvalue", "entry", "sl", "tp1", "tp2", "tp3"].includes(inp.name)) inp.addEventListener("focus", () => S.activeInput = inp);
    inp.addEventListener("input", updateRR);
  });
  $("suggestBtn").onclick = async () => {
    try {
      const s = await api(`/api/alerts/suggest?coin=${S.coin}&direction=${S.dir}`);
      const r0 = (v) => String(Math.round(v * (v > 100 ? 1 : 1000)) / (v > 100 ? 1 : 1000));
      f.entry.value = r0(s.entry); f.sl.value = r0(s.sl);
      ["tp1", "tp2", "tp3"].forEach((k, i) => f[k].value = s.tps[i] ? r0(s.tps[i]) : "");
      if (f.trigger.value.startsWith("price") && !f.tvalue.value) { f.trigger.value = "now"; f.trigger.dispatchEvent(new Event("change")); }
      updateRR();
    } catch (e) { $("alertErr").textContent = e.message; }
  };
  $("alertList").addEventListener("click", async (e) => { const b = e.target.closest("[data-del]"); if (!b) return;
    await api(`/api/alerts/${b.dataset.del}`, { method: "DELETE" }); loadAlerts(); });
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); $("alertErr").textContent = "";
    const t = f.trigger.value; let trigger;
    if (t === "price_above" || t === "price_below") trigger = { type: "price", op: t === "price_above" ? "above" : "below", value: numLoose(f.tvalue.value) };
    else if (t === "zone") trigger = { type: "zone", min_usd: (numLoose(f.zone_min.value) || 0) * 1e6, within_pct: numLoose(f.zone_pct.value) || 0.3 };
    else if (t === "liq_wave" || t === "big_order") trigger = { type: t, min_usd: (numLoose(f.usd_min.value) || 0) * 1e6 };
    else trigger = { type: "now" };
    const body = { coin: S.coin, direction: S.dir, trigger, entry: numLoose(f.entry.value), sl: numLoose(f.sl.value),
      tps: [numLoose(f.tp1.value), numLoose(f.tp2.value), numLoose(f.tp3.value)].filter((x) => x), note: f.note.value };
    try { await api("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      f.classList.add("hidden"); S.activeInput = null; loadAlerts(); }
    catch (err) { $("alertErr").textContent = err.message; }
  });
}
function updateRR() {
  const f = $("alertForm"); const e = numLoose(f.entry.value) || (S.data && S.data.price); const sl = numLoose(f.sl.value);
  const tps = [f.tp1.value, f.tp2.value, f.tp3.value].map(numLoose).filter((x) => x);
  if (!e || !sl || !tps.length) return;
  const risk = Math.abs(e - sl); if (!risk) return;
  $("rrInfo").textContent = "Chance-Risiko: " + tps.map((t, i) => `TP${i + 1} ${(Math.abs(t - e) / risk).toFixed(2).replace(".", ",")} R`).join(" · ") + ` · Risiko ${(risk / e * 100).toFixed(2).replace(".", ",")} %`;
}

// ---------------------------------------------------------------- Live
function connectWs() {
  Local.subscribe((m) => {
    if (m.type === "price" && m.coin === S.coin && S.data) {
      const c = S.data.candles, n = c.t.length; S.data.price = m.price;
      const bucket = Math.floor(Date.now() / 1000 / (S.tf * 60)) * S.tf * 60;
      if (n && c.t[n - 1] === bucket) { c.c[n - 1] = m.price; c.h[n - 1] = Math.max(c.h[n - 1], m.price); c.l[n - 1] = Math.min(c.l[n - 1], m.price); }
      else if (n && bucket > c.t[n - 1]) { c.t.push(bucket); c.o.push(m.price); c.h.push(m.price); c.l.push(m.price); c.c.push(m.price); c.v.push(0); if (S.follow) { S.view.x0++; S.view.x1++; } }
      if (S.state) { S.state.price = m.price; $("priceBig").textContent = fmtPrice(m.price) + " $"; $("bPrice").textContent = "$" + m.price.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
      draw();
    } else if (m.type === "bubble" && m.coin === S.coin && S.data) { S.data.bubbles.push(m.bubble); draw(); }
    else if (m.type === "minute" && m.coin === S.coin) { loadChart(); loadState(); }
    else if (m.type === "alert") { toast(m.title, m.text); loadAlerts(); }
  });
}

(async function init() {
  size();
  S.meta = await api("/api/meta");
  S.coin = S.meta.coins[0];
  if (S.meta.demo) $("demoBadge").classList.remove("hidden");
  const tg = Alerts.telegram(); $("tgToken").value = tg.token || ""; $("tgChat").value = tg.chat || "";
  $("tgSave").onclick = () => { Alerts.setTelegram($("tgToken").value, $("tgChat").value); Alerts.test(); };
  setup();
  await loadState();
  await loadChart(true);
  loadAlerts();
  connectWs(); setupLevels();
  setInterval(() => { if (!(S.state && S.state.price > 0) || Date.now() - (S.stT || 0) > 9500) loadState(); }, 2000);   // V32: Kopfzeile sofort füllen, sobald die Münze geladen ist
  setInterval(draw, 1000); // Kerzen-Countdown
  setInterval(() => loadChart(), 60000);
})();
