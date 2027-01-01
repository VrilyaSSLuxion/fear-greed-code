// Faire Suche NUR für Hochs (Gier-Seite): ausgewählt nur mit 10.2020–12.2023, geprüft ab 2024.
// Ziel A = über Zufall (Hochs) + 0,5 × Gier-Phasen an Hochs.  Ziel B = erst möglichst alle Hochs (Auswahl-Zeitraum), dann A.
const L = require('./lib.cjs'), { C, evaluate, smooth, combo, stretch } = L;
const IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'];
const POOL = ['rsi', 'st', 'k20', 'k50', 'k100', 'stoch', 'ma200', 'rng365', 'roc30', 'bb', 'fund90', 'fund365', 'oi30', 'oi90', 'oichg', 'alt', 'own', 'vol'];
const W = JSON.parse(require('fs').readFileSync(__dirname + '/kombi-weights.json')); const KOMBI = stretch(smooth(combo(W.keys, W.w), 5), 1.35);
C.kombi = KOMBI; POOL.push('kombi');
function* subsets(arr, kmax, start = 0, cur = []) { if (cur.length) yield cur.slice(); if (cur.length === kmax) return; for (let i = start; i < arr.length; i++) { cur.push(arr[i]); yield* subsets(arr, kmax, i + 1, cur); cur.pop(); } }
const res = []; let cnt = 0;
for (const S of subsets(POOL, 4)) { const base = combo(S); for (const k of [1, 3, 5]) { const sm = smooth(base, k); for (const g of [1, 1.25, 1.5, 1.75]) { const s = stretch(sm, g), R = evaluate(s, ...IS); cnt++; if (!isFinite(R.liftT) || !isFinite(R.precT)) continue;
  res.push({ S: S.join('+'), k, g, hit: R.tops[0], n: R.tops[1], A: R.liftT + 0.5 * R.precT, liftT: R.liftT, precT: R.precT, randT: R.randT }); } } }
console.log('geprüft', cnt);
const show = (title, arr) => { console.log('\n== ' + title); for (const r of arr.slice(0, 15)) { const s = stretch(smooth(combo(r.S.split('+')), r.k), r.g), Ro = evaluate(s, ...OOS);
  console.log(`${r.S.padEnd(30)} k${r.k} g${r.g} | Auswahl Hochs ${r.hit}/${r.n} Zufall ${r.randT.toFixed(0)}% Phasen ${r.precT.toFixed(0)}% A ${r.A.toFixed(0)} | Prüfung Hochs ${Ro.tops[0]}/${Ro.tops[1]} Zufall ${Ro.randT.toFixed(0)}% Phasen ${isFinite(Ro.precT) ? Ro.precT.toFixed(0) : '–'}% A ${(Ro.liftT + 0.5 * Ro.precT).toFixed(0)}`); } };
const ref = (name, s) => { const a = evaluate(s, ...IS), b = evaluate(s, ...OOS); console.log(`${name.padEnd(30)}       | Auswahl Hochs ${a.tops[0]}/${a.tops[1]} Zufall ${a.randT.toFixed(0)}% Phasen ${a.precT.toFixed(0)}% A ${(a.liftT + .5 * a.precT).toFixed(0)} | Prüfung Hochs ${b.tops[0]}/${b.tops[1]} Zufall ${b.randT.toFixed(0)}% Phasen ${b.precT.toFixed(0)}% A ${(b.liftT + .5 * b.precT).toFixed(0)}`); };
console.log('\n== Vergleich'); ref('Original', C.orig); ref('Kombi V25', KOMBI); ref('alternative.me', C.alt);
show('Ziel A (Treffer über Zufall + Phasen)', res.slice().sort((a, b) => b.A - a.A));
show('Ziel B (erst alle Hochs im Auswahl-Zeitraum, dann A)', res.slice().sort((a, b) => (b.hit / b.n - a.hit / a.n) || (b.A - a.A)));
require('fs').writeFileSync(__dirname + '/search-tops.json', JSON.stringify(res.sort((a, b) => b.A - a.A).slice(0, 300)));
