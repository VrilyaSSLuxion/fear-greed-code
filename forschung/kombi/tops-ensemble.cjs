// Hoch-Signal: die 10 besten Mischungen nach Ziel B (nur Auswahl-Zeitraum) zu einer Formel mitteln, dann ab 2024 prüfen
const L = require('./lib.cjs'), { C, d, evaluate, smooth, combo, stretch } = L;
const IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'];
const W = JSON.parse(require('fs').readFileSync(__dirname + '/kombi-weights.json')); C.kombi = stretch(smooth(combo(W.keys, W.w), 5), 1.35);
const all = JSON.parse(require('fs').readFileSync(__dirname + '/search-tops.json'));
// search-tops.json enthält nur die 300 besten nach A – für Ziel B neu sortieren wäre unvollständig; daher Ziel B hier neu berechnen
const POOL = ['rsi', 'st', 'k20', 'k50', 'k100', 'stoch', 'ma200', 'rng365', 'roc30', 'bb', 'fund90', 'fund365', 'oi30', 'oi90', 'oichg', 'alt', 'own', 'vol', 'kombi'];
function* subsets(arr, kmax, start = 0, cur = []) { if (cur.length) yield cur.slice(); if (cur.length === kmax) return; for (let i = start; i < arr.length; i++) { cur.push(arr[i]); yield* subsets(arr, kmax, i + 1, cur); cur.pop(); } }
const res = [];
for (const S of subsets(POOL, 4)) { const base = combo(S); for (const k of [1, 3, 5]) { const sm = smooth(base, k); for (const g of [1, 1.25, 1.5, 1.75]) { const R = evaluate(stretch(sm, g), ...IS); if (!isFinite(R.liftT) || !isFinite(R.precT)) continue; res.push({ S, k, g, hr: R.tops[0] / R.tops[1], A: R.liftT + 0.5 * R.precT }); } } }
res.sort((a, b) => (b.hr - a.hr) || (b.A - a.A));
const top = res.slice(0, 10), w = {}; for (const r of top) for (const x of r.S) w[x] = (w[x] || 0) + 1 / r.S.length / top.length;
const ks = Object.keys(w).sort((a, b) => w[b] - w[a]), kk = top.map(r => r.k), kMode = [1, 3, 5].sort((a, b) => kk.filter(x => x === b).length - kk.filter(x => x === a).length)[0], gMean = top.reduce((p, r) => p + r.g, 0) / top.length;
console.log('Gewichte:', ks.map(k => k + ' ' + (w[k] * 100).toFixed(1) + '%').join(' · '), '| Glättung', kMode, '| Streckung', gMean.toFixed(2));
const HS = stretch(smooth(combo(ks, ks.map(k => w[k])), kMode), +gMean.toFixed(2));
const line = (name, s) => { const a = evaluate(s, ...IS), b = evaluate(s, ...OOS), dayG = A => A.ext; // ext = beide Seiten
  const gShare = (rng) => { const ia = d.indexOf(rng[0]), ib = d.indexOf(rng[1]); let g = 0, m = 0; for (let i = ia; i <= ib; i++) { if (s[i] == null) continue; m++; if (s[i] >= 75) g++; } return g / m * 100; };
  console.log(`${name.padEnd(16)} Auswahl: Hochs ${a.tops[0]}/${a.tops[1]} Zufall ${a.randT.toFixed(0)}% Phasen ${a.precT.toFixed(0)}% (${a.epT[0]}/${a.epT[1]}) Tage Gier ${gShare(IS).toFixed(0)}% | Prüfung: Hochs ${b.tops[0]}/${b.tops[1]} Zufall ${b.randT.toFixed(0)}% Phasen ${b.precT.toFixed(0)}% (${b.epT[0]}/${b.epT[1]}) Tage Gier ${gShare(OOS).toFixed(0)}% über Zufall ${b.liftT.toFixed(0)} | Short-Signal 30T ${b.short.n}× ${(b.allR - b.short.r).toFixed(1)} Pp`); };
line('Original', C.orig); line('Kombi V25', C.kombi); line('Hoch-Signal neu', HS);
require('fs').writeFileSync(__dirname + '/hoch-weights.json', JSON.stringify({ keys: ks, w: ks.map(k => +w[k].toFixed(4)), k: kMode, g: +gMean.toFixed(2), top: top.map(r => r.S.join('+') + ' k' + r.k + ' g' + r.g) }, null, 1));
