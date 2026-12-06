// Gemeinsame Bausteine + Bewertung für die Kombi-Suche (alles kausal: Wert am Tag t nutzt nur Daten bis Tagesschluss t)
const fs = require('fs'), P = __dirname + '/';
const K = JSON.parse(fs.readFileSync(P + 'klines.json'));               // [d,o,h,l,c,v] ab 2017-08-17
const FUND = JSON.parse(fs.readFileSync(P + 'funding.json')), OI = JSON.parse(fs.readFileSync(P + 'oi.json')), ALT = JSON.parse(fs.readFileSync(P + 'alt.json'));
const ORIG = Object.fromEntries(JSON.parse(fs.readFileSync(P + 'orig.json')).hist);
const HIST = JSON.parse(fs.readFileSync(P + 'history.json')), HM = new Map(HIST.map(r => [r[0], r]));
const d = K.map(r => r[0]), o = K.map(r => r[1]), h = K.map(r => r[2]), l = K.map(r => r[3]), c = K.map(r => r[4]), v = K.map(r => r[5]), n = c.length;
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const nul = () => new Array(n).fill(null);
function pctRank(arr, W, minN = 20) { const out = nul(); for (let i = 0; i < n; i++) { if (arr[i] == null) continue; let k = 0, m = 0; for (let j = Math.max(0, i - W + 1); j <= i; j++) { const x = arr[j]; if (x == null) continue; m++; if (x < arr[i]) k++; else if (x === arr[i]) k += .5; } if (m >= minN) out[i] = k / m * 100; } return out; }
function sma(arr, N) { const out = nul(); let s = 0, m = 0; const q = []; for (let i = 0; i < n; i++) { const x = arr[i]; q.push(x); if (x != null) { s += x; m++; } if (q.length > N) { const y = q.shift(); if (y != null) { s -= y; m--; } } if (m === Math.min(N, q.length) && m > 0 && q.length === N) out[i] = s / m; } return out; }
// --- Preis-Bausteine ---
const C = {};
{ const r = nul(); let ag = 0, al = 0; for (let i = 1; i < n; i++) { const ch = c[i] - c[i - 1], g = Math.max(ch, 0), q = Math.max(-ch, 0); if (i <= 14) { ag += g / 14; al += q / 14; } else { ag = (ag * 13 + g) / 14; al = (al * 13 + q) / 14; } if (i >= 14) r[i] = 100 - 100 / (1 + ag / (al || 1e-9)); } C.rsi = r; }
{ const s = nul(); let atr = null, up = null, dn = null, dir = 1, trs = 0; for (let i = 1; i < n; i++) { const tr = Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])); if (i <= 10) { trs += tr; if (i < 10) continue; atr = trs / 10; } else atr = (atr * 9 + tr) / 10; const m = (h[i] + l[i]) / 2, bu = m + 3 * atr, bd = m - 3 * atr, nu = (up == null || bu < up || c[i - 1] > up) ? bu : up, nd = (dn == null || bd > dn || c[i - 1] < dn) ? bd : dn; if (dir === 1 && c[i] < nd) dir = -1; else if (dir === -1 && c[i] > nu) dir = 1; up = nu; dn = nd; const line = dir === 1 ? dn : up; s[i] = clamp(50 + (c[i] - line) / atr * 12.8); } C.st = s; }
for (const N of [20, 50, 100]) { const a = nul(); for (let i = N; i < n; i++) { let k = 0; for (let j = i - N; j < i; j++) if (c[j] < c[i]) k++; a[i] = k / N * 100; } C['k' + N] = a; }
{ const a = nul(); for (let i = 13; i < n; i++) { let lo = Infinity, hi = -Infinity; for (let j = i - 13; j <= i; j++) { lo = Math.min(lo, l[j]); hi = Math.max(hi, h[j]); } a[i] = hi > lo ? (c[i] - lo) / (hi - lo) * 100 : 50; } C.stoch = sma(a, 3); }
{ const m = sma(c, 200), r = c.map((x, i) => m[i] ? x / m[i] : null); C.ma200 = pctRank(r, 365, 100); }
{ const a = nul(); for (let i = 364; i < n; i++) { let lo = Infinity, hi = -Infinity; for (let j = i - 364; j <= i; j++) { lo = Math.min(lo, l[j]); hi = Math.max(hi, h[j]); } a[i] = (c[i] - lo) / (hi - lo) * 100; } C.rng365 = a; }
{ const r = c.map((x, i) => i >= 30 ? x / c[i - 30] - 1 : null); C.roc30 = pctRank(r, 365, 100); }
{ const m = sma(c, 20), a = nul(); for (let i = 19; i < n; i++) { let s = 0; for (let j = i - 19; j <= i; j++) s += (c[j] - m[i]) ** 2; const sd = Math.sqrt(s / 20); a[i] = sd ? clamp((c[i] - (m[i] - 2 * sd)) / (4 * sd) * 100) : 50; } C.bb = a; }
{ const vr = v.map((x, i) => { if (i < 20) return null; let s = 0; for (let j = i - 20; j < i; j++) s += v[j]; return x / (s / 20); }); const dirv = vr.map((x, i) => x == null ? null : (c[i] >= o[i] ? 1 : -1) * Math.log(x)); C.vol = pctRank(dirv, 365, 100); }
// --- Futures-Bausteine (Binance Funding ab 09.2019, Open Interest in BTC ab 07.2020) ---
const fu = d.map(x => FUND[x] ?? null), oi = d.map(x => OI[x] ?? null);
C.fund90 = pctRank(fu, 90, 30); C.fund365 = pctRank(fu, 365, 90);
C.oi30 = pctRank(oi, 30, 20); C.oi90 = pctRank(oi, 90, 30);
{ const ch = oi.map((x, i) => i >= 7 && x != null && oi[i - 7] != null ? x / oi[i - 7] - 1 : null); C.oichg = pctRank(ch, 365, 60); }
// --- fertige Indizes ---
C.alt = d.map(x => ALT[x] ?? null);
C.own = d.map(x => HM.get(x)?.[1] ?? null);           // Dein Nachbau (binance, 7-Tage-Mittel) – wie im Vergleich
C.ownRaw = d.map(x => HM.get(x)?.[12] ?? null);
C.orig = d.map(x => ORIG[x] ?? null);
C.cmc = d.map(x => HM.get(x)?.[5] ?? null);
// --- Wenden (Zickzack auf Tagesschluss) ---
function turns(p) { const T = []; let dir = 0, ei = 0; for (let i = 1; i < n; i++) { if (dir >= 0) { if (c[i] > c[ei]) ei = i; if (c[i] < c[ei] * (1 - p)) { T.push({ i: ei, t: 'top' }); dir = -1; ei = i; } } else { if (c[i] < c[ei]) ei = i; if (c[i] > c[ei] * (1 + p)) { T.push({ i: ei, t: 'bot' }); dir = 1; ei = i; } } } return T; }
const TURNS = turns(0.2);
const idx = x => d.indexOf(x);
// --- Bewertung eines Index s (Array Länge n) im Zeitraum [a, b] (Datum) ---
const fwdN = 30, FW = c.map((x, i) => i + fwdN < n ? (c[i + fwdN] / x - 1) * 100 : null);
function evaluate(s, a, b, hiT = 75, loT = 25) {
  const ia = Math.max(idx(a), 7), ib = Math.min(idx(b), n - 8);
  const G = s.map(x => x != null && x >= hiT ? 1 : 0), F = s.map(x => x != null && x < loT ? 1 : 0), V = s.map(x => x != null ? 1 : 0);
  const pre = A => { const p = [0]; for (const x of A) p.push(p.at(-1) + x); return p; }, pG = pre(G), pF = pre(F), pV = pre(V);
  const win = (p, i) => p[Math.min(n, i + 8)] - p[Math.max(0, i - 7)];
  let hT = 0, aT = 0, hB = 0, aB = 0, rT = 0, rB = 0, nR = 0, ext = 0;
  for (const x of TURNS) { if (x.i < ia || x.i > ib || !win(pV, x.i)) continue; if (x.t === 'top') { aT++; if (win(pG, x.i)) hT++; } else { aB++; if (win(pF, x.i)) hB++; } }
  for (let i = ia; i <= ib; i++) { if (s[i] == null) continue; nR++; if (win(pG, i)) rT++; if (win(pF, i)) rB++; if (G[i] || F[i]) ext++; }
  // Episoden (Läufe im Extrem, Lücken ≤ 3 Tage zusammengefasst): wie viele liegen an einer passenden Wende (±7 Tage)?
  const tIdx = { top: new Set(), bot: new Set() }; for (const x of TURNS) for (let j = x.i - 7; j <= x.i + 7; j++) tIdx[x.t].add(j);
  const epi = (A, kind) => { let e = 0, good = 0, i = ia; while (i <= ib) { if (!A[i]) { i++; continue; } let j = i, last = i; while (j <= ib && (A[j] || j - last <= 3)) { if (A[j]) last = j; j++; } e++; let ok = false; for (let q = i; q <= last; q++) if (tIdx[kind].has(q)) { ok = true; break; } if (ok) good++; i = j; } return [good, e]; };
  const [gT, eT] = epi(G, 'top'), [gB, eB] = epi(F, 'bot');
  // Signale: Eintritt in Extreme Angst = Long, in Extreme Gier = Short → Kurs 30 Tage später
  const all = [], lo = [], sh = [], lx = [], sx = []; for (let i = ia; i <= ib; i++) { if (FW[i] == null || s[i] == null) continue; all.push(FW[i]); if (F[i] && !F[i - 1]) lo.push(FW[i]); if (G[i] && !G[i - 1]) sh.push(FW[i]); if (!F[i] && F[i - 1] && s[i - 1] != null) lx.push(FW[i]); if (!G[i] && G[i - 1] && s[i - 1] != null) sx.push(FW[i]); }
  const m = A => A.length ? A.reduce((p, q) => p + q, 0) / A.length : NaN;
  const R = { tops: [hT, aT], bots: [hB, aB], randT: rT / nR * 100, randB: rB / nR * 100, ext: ext / nR * 100, epT: [gT, eT], epB: [gB, eB], nDays: nR,
    long: { n: lo.length, r: m(lo) }, short: { n: sh.length, r: m(sh) }, longX: { n: lx.length, r: m(lx) }, shortX: { n: sx.length, r: m(sx) }, allR: m(all) };
  R.liftT = aT ? hT / aT * 100 - R.randT : NaN; R.liftB = aB ? hB / aB * 100 - R.randB : NaN; R.lift = (R.liftT + R.liftB) / 2;
  R.precT = eT ? gT / eT * 100 : NaN; R.precB = eB ? gB / eB * 100 : NaN; R.prec = (R.precT + R.precB) / 2;
  R.sig = ((R.long.n ? R.long.r - R.allR : 0) + (R.short.n ? R.allR - R.short.r : 0)) / 2; R.sigX = ((R.longX.n ? R.longX.r - R.allR : 0) + (R.shortX.n ? R.allR - R.shortX.r : 0)) / 2;
  return R;
}
function smooth(s, k) { if (k <= 1) return s; const out = nul(); for (let i = 0; i < n; i++) { let t = 0, m = 0; for (let j = i - k + 1; j <= i; j++) { if (j < 0 || s[j] == null) { m = -1; break; } t += s[j]; m++; } if (m === k) out[i] = t / k; } return out; }
function combo(keys, w) { const out = nul(); for (let i = 0; i < n; i++) { let t = 0, ws = 0; for (let q = 0; q < keys.length; q++) { const x = C[keys[q]][i]; if (x == null) { ws = -1; break; } const ww = w ? w[q] : 1; t += x * ww; ws += ww; } if (ws > 0) out[i] = t / ws; } return out; }
const stretch = (s, g) => g === 1 ? s : s.map(x => x == null ? null : clamp(50 + (x - 50) * g));
module.exports = { C, d, c, n, TURNS, evaluate, smooth, combo, stretch, clamp, idx };
