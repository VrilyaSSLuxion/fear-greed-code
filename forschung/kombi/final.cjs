const L = require('./lib.cjs'), { C, n, evaluate, smooth, combo, stretch } = L;
const W = JSON.parse(require('fs').readFileSync('kombi-weights.json')); const K = stretch(smooth(combo(W.keys, W.w), 5), 1.35);
const IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'];
const v = R => [R.tops[0], R.tops[1], R.bots[0], R.bots[1], Math.round(R.lift), isFinite(R.prec) ? Math.round(R.prec) : null, Math.round(R.ext)];
const out = {}; for (const [k, s] of [['orig', C.orig], ['kombi', K], ['alt', C.alt], ['own', C.own]]) { const a = evaluate(s, ...IS), b = evaluate(s, ...OOS); out[k] = { is: v(a), oos: v(b), sigIS: [a.sig, a.sigX].map(x => +x.toFixed(1)), sigOOS: [b.sig, b.sigX].map(x => +x.toFixed(1)) }; }
console.log(JSON.stringify(out));
require('fs').writeFileSync('kombi-series.json', JSON.stringify(Object.fromEntries(L.d.map((d, i) => [d, K[i] == null ? null : Math.round(K[i])]).filter(x => x[0] >= '2020-10-01'))));
