// V30: Vorschaubild der Liquidation Heatmap für den MT5-Indikator V8 (gleiche Rechnung und Farben wie die Heatmap-Seite). Reine Anzeige.
// Datei: 8 × int32 (Kennung „VLB1“, Breite, Höhe, von, bis, Zeitraum in Minuten, Stand, 0), 2 × double (Preis unten, oben), danach Breite × Höhe Bildpunkte (0xAARRGGBB, von oben)
import { HM_LEVS } from './shared.mjs';
const ST = [[0, [12, 13, 20]], [0.06, [40, 10, 62]], [0.25, [78, 20, 110]], [0.45, [128, 32, 140]], [0.62, [196, 52, 130]], [0.76, [245, 98, 70]], [0.88, [255, 168, 60]], [1, [255, 240, 150]]];
const RGB = (r, g, b) => (0xff000000 | (r << 16) | (g << 8) | b) >>> 0, LUT = Array.from({ length: 256 }, (_, i) => { const t = i / 255; let k = 0; while (k < ST.length - 2 && t > ST[k + 1][0]) k++; const [a, p] = ST[k], [b, q] = ST[k + 1], f = Math.min(1, Math.max(0, (t - a) / (b - a))); return RGB(...p.map((x, j) => Math.round(x + (q[j] - x) * f))); });
const TF = [5, 15, 30, 60, 120, 240, 720, 1440, 4320, 10080];
export function heatBild(m, q, range, W = 640, H = 360) {
  if (!m?.n || !(m.price > 0)) return null; const step = m.n > 2 ? m.t.a[m.n - 1] - m.t.a[m.n - 2] : 1, tf = TF.find(x => x >= Math.min(60, step) && range / x <= 215) || 10080, K = m.candles(tf, range), n = K.t.length; if (n < 2) return null;
  const lo = Math.min(...K.l), hi = Math.max(...K.h), pad = (hi - lo) * 0.15 + m.price * 0.04, pmin = lo - pad, pmax = hi + pad, rows = 120, levs = (q.levs?.length ? q.levs : HM_LEVS).map(l => HM_LEVS.indexOf(l)), g = m.heatmap(tf, range, pmin, pmax, rows, levs, [1, -1], q.since || 0); if (!g.grid) return null;
  const S = g.grid.filter(x => x > 0).sort(), vmax = Math.max(1, S.length ? S[Math.min(S.length - 1, Math.floor(S.length * 0.995))] : 1), px = new Uint32Array(W * H), cw = W / Math.max(n, g.cols), y = p => Math.round((pmax - p) / (pmax - pmin) * (H - 1));
  for (let v = 0; v < H; v++) { const r = rows - 1 - Math.min(rows - 1, Math.floor(v / H * rows)); for (let u = 0; u < W; u++) { const c = Math.min(g.cols - 1, Math.floor(u / cw)); px[v * W + u] = LUT[Math.round(Math.pow(Math.min(1, g.grid[r * g.cols + c] / vmax), 0.75) * 255)]; } }
  const P = (u, v, c) => { if (u >= 0 && v >= 0 && u < W && v < H) px[v * W + u] = c; }, up = RGB(38, 200, 170), dn = RGB(239, 83, 80), bw = Math.max(1, Math.floor(cw * 0.7));
  for (let i = 0; i < n; i++) { const x0 = Math.floor(i * cw + (cw - bw) / 2), xm = x0 + (bw >> 1), c = K.c[i] >= K.o[i] ? up : dn, a = y(Math.max(K.o[i], K.c[i])), b = y(Math.min(K.o[i], K.c[i])); for (let v = y(K.h[i]); v <= y(K.l[i]); v++) P(xm, v, c); for (let u = x0; u < x0 + bw; u++) for (let v = a; v <= b; v++) P(u, v, c); }
  const yp = y(m.price); for (let u = 0; u < W; u += 1) if (u % 8 < 4) P(u, yp, RGB(255, 255, 255));
  const B = Buffer.alloc(48 + W * H * 4); [0x31424c56, W, H, K.t[0], K.t[n - 1] + tf * 60, range, Math.floor(Date.now() / 1000), 0].forEach((x, i) => B.writeInt32LE(x, i * 4)); B.writeDoubleLE(pmin, 32); B.writeDoubleLE(pmax, 40); Buffer.from(px.buffer).copy(B, 48); return B;
}
