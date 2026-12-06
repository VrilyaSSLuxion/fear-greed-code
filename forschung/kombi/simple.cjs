const L = require('./lib.cjs'), { C, n, evaluate, smooth, combo, stretch } = L;
const IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'], ALL = ['2020-10-12', '2026-11-28'];
const J = R => R.lift + 0.5 * R.prec;
const top = JSON.parse(require('fs').readFileSync('search-is.json')).slice(0, 10);
top.forEach((r, i) => console.log(i + 1, r.S, 'k' + r.k, 'g' + r.g, 'IS J', r.J.toFixed(1)));
const W = {}; let gs = 0; for (const r of top) { const S = r.S.split('+'); for (const k of S) W[k] = (W[k] || 0) + 1 / S.length / top.length; gs += r.g / top.length; }
console.log('Gewichte:', Object.entries(W).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v * 100).toFixed(1) + '%').join(', '), '| Streckung Ø', gs.toFixed(2));
const keys = Object.keys(W), w = keys.map(k => W[k]);
const show = (name, s) => { const a = evaluate(s, ...IS), b = evaluate(s, ...OOS), c = evaluate(s, ...ALL); return `${name.padEnd(22)} | IS J ${J(a).toFixed(1)} | OOS J ${J(b).toFixed(1)} Lift ${b.lift.toFixed(0)} Präz ${b.prec.toFixed(0)} Ext ${b.ext.toFixed(0)} T ${b.tops.join('/')} B ${b.bots.join('/')} | ALLE J ${J(c).toFixed(1)} Lift ${c.lift.toFixed(0)} Präz ${c.prec.toFixed(0)} Ext ${c.ext.toFixed(0)} T ${c.tops.join('/')} B ${c.bots.join('/')} Sig ${c.sig.toFixed(1)} SigX ${c.sigX.toFixed(1)} L${c.long.n}/${c.longX.n} S${c.short.n}/${c.shortX.n}`; };
console.log(show('Original', C.orig));
for (const k of [3, 5, 7]) for (const g of [1.25, 1.35, 1.5]) console.log(show(`gewichtet k${k} g${g}`, stretch(smooth(combo(keys, w), k), g)));
// Korrelation mit dem Original
const s = stretch(smooth(combo(keys, w), 5), 1.35); let a = [], b = []; for (let i = 0; i < n; i++) if (s[i] != null && C.orig[i] != null) { a.push(s[i]); b.push(C.orig[i]); }
const m = x => x.reduce((p, q) => p + q, 0) / x.length, ma = m(a), mb = m(b); let sab = 0, saa = 0, sbb = 0; a.forEach((x, i) => { sab += (x - ma) * (b[i] - mb); saa += (x - ma) ** 2; sbb += (b[i] - mb) ** 2; });
console.log('Korrelation mit Original r =', (sab / Math.sqrt(saa * sbb)).toFixed(3), '| Ø Abstand', m(a.map((x, i) => Math.abs(x - b[i]))).toFixed(1));
require('fs').writeFileSync('kombi-weights.json', JSON.stringify({ keys, w: w.map(x => +x.toFixed(4)), k: 5, g: 1.35 }));
