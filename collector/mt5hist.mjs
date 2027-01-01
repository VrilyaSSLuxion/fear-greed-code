// V30: Level-Verlauf für den MT5-Indikator V2 („Level zu Level“): zu jeder vollen Stunde genau die Level, die die Heatmap-Seite damals gezeigt hätte.
// Dazu „Freie Mischung“: Level aus dem Open Interest frei gewählter Börsen (stündlich), Hebel und Zeitraum. Es wird nichts gespeichert und nichts gehandelt.
import { levelList, HM_LEVS } from './shared.mjs';
const LG = Math.log(1.0025), warte = () => new Promise(r => setImmediate(r));
// m = SymbolModel (site/heatmap/engine.js), q = { levs, since (Minuten), each, n }, ab = nur Stunden nach diesem Zeitpunkt (Sekunden). Zeilen [t,o,h,l,c,oben,unten], Level [Preis, 10.000 $]
export async function verlauf(m, q, ab, mitLaufender = false) {
  const N = m.t.n, t = m.t.a, S = m.sStart.n, out = []; if (!N) return out; const sel = HM_LEVS.map(l => !q.levs?.length || q.levs.includes(l)), ends = new Map(), M = HM_LEVS.map(() => [new Map(), new Map()]);
  let i0 = 0; { let lo = 0, hi = N; while (lo < hi) { const k = (lo + hi) >> 1; if (t[k] * 60 < ab + 3600) lo = k + 1; else hi = k; } i0 = lo; } if (i0 >= N) return out;
  const add = (s, v) => { const p = m.sLiq.a[s], b = Math.floor(Math.log(p) / LG), K = M[m.sLev.a[s]][m.sSide.a[s] === 1 ? 1 : 0], x = K.get(b), u = m.sBase.a[s] * v; if (x) { x[0] += u; x[1] += u * p; x[2] += v; if (!x[2]) K.delete(b); } else K.set(b, [u, u * p, v]); };
  const bis = s => { let e = m.sEnd.a[s]; if (q.since) { const z = t[m.sStart.a[s]] + q.since; let lo = m.sStart.a[s], hi = N; while (lo < hi) { const k = (lo + hi) >> 1; if (t[k] <= z) lo = k + 1; else hi = k; } e = Math.min(e, lo); } return e; };   // ab diesem Index nicht mehr dabei
  let s = 0; const rein = i => { for (; s < S && m.sStart.a[s] <= i; s++) { if (!sel[m.sLev.a[s]]) continue; const e = bis(s); if (e <= i) continue; add(s, 1); if (e < N) { const a = ends.get(e); if (a) a.push(s); else ends.set(e, [s]); } } };
  for (let i = 0; i < i0; i += 20000) { rein(Math.min(i0 - 1, i + 19999)); await warte(); } for (const [e, a] of ends) if (e < i0) { for (const x of a) add(x, -1); ends.delete(e); }
  let b = null, n = 0;
  for (let i = i0; i < N; i++) { const a = ends.get(i); rein(i); if (a) { for (const x of a) add(x, -1); ends.delete(i); }
    const h = Math.floor(t[i] / 60) * 3600; if (!b || b[0] !== h) b = [h, m.o.a[i], m.h.a[i], m.l.a[i], m.c.a[i]]; else { b[2] = Math.max(b[2], m.h.a[i]); b[3] = Math.min(b[3], m.l.a[i]); b[4] = m.c.a[i]; }
    const letzte = i === N - 1, voll = letzte ? (mitLaufender || t[i] * 60 + (i && t[i] - t[i - 1] >= 60 ? 3600 : 60) >= h + 3600) : Math.floor(t[i + 1] / 60) * 3600 !== h; if (!voll) continue;
    out.push([...b, ...seiten(M, Math.exp(m.logf.a[i]), b[4], q)]); b = null; if (++n % 60 === 0) await warte(); }
  return out;
}
function seiten(M, f, px, q) {
  const E = k => [0, 1].flatMap(j => [...M[k][j].values()].filter(x => x[0] * f >= 5e3 && Math.abs(x[1] / x[0] / px - 1) < 0.36).map(x => [px >= 1000 ? +(x[1] / x[0]).toFixed(1) : +(x[1] / x[0]).toPrecision(6), Math.round(x[0] * f / 1e4) * 1e4, j ? 1 : -1]));
  const G = q.each ? M.map((_, k) => E(k)) : [M.flatMap((_, k) => E(k))];
  return [-1, 1].map(sd => G.flatMap((e, k) => { const a = levelList(e, px, sd); return (q.each ? a.sort((x, y) => y.usd - x.usd).slice(0, q.n || 2) : a).map(z => ({ p: z.p, u: Math.round(z.usd / 1e4), lev: q.each ? HM_LEVS[k] : 0 })); }).sort((x, y) => sd < 0 ? x.p - y.p : y.p - x.p));
}
// Freie Mischung: ser = { m: {börse: Map(ms → BTC)}, kl: Stundenkerzen }, alt = ältere Stundenkerzen. Änderungen der Börsen werden je Stunde zusammengezählt (wie im TradingView-Indikator)
export function mischModell(E, ser, alt, ex) {
  const Ms = ex.map(x => ser.m[x]).filter(x => x?.size), K = new Map(); if (!Ms.length) return null; const von = Math.min(...Ms.map(x => Math.min(...x.keys()))); for (const k of [...(alt || []).slice(-800), ...ser.kl]) if (+k[0] >= von - 3600e3) K.set(+k[0], k.map(Number));
  const R = [...K.values()].sort((a, b) => a[0] - b[0]), m = new E.SymbolModel('BTC'); if (R.length < 30) return null;
  for (const r of R) { m.t.push(r[0] / 60000); m.o.push(r[1]); m.h.push(r[2]); m.l.push(r[3]); m.c.push(r[4]); m.vol.push(r[7] || 0); m.tb.push(r[10] || 0); m.oi.push(0); } let lf = 0;
  R.forEach((r, i) => { let d = 0, p = 0; if (i) for (const o of Ms) { const a = o.get(r[0]), b = o.get(R[i - 1][0]); if (a > 0 && b > 0) { d += a - b; p += b; } } lf += (d < 0 && p > 0 ? Math.log1p(-Math.min(0.9, -d / p)) : 0) + m.decay * 60; m.logf.push(lf); if (d > 0) m._newSegments(i, d * r[4]); });
  m._resolveEndsBulk(); m.price = m.c.last; return { m, n: Ms.length };
}
export const zeile = r => [r[0], r[1], r[2], r[3], r[4], ...[r[5], r[6]].map(a => a.map(z => z.p + ':' + z.u).join(','))].join(';');
