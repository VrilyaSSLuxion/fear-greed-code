const L = require('./lib.cjs'), { C, n, evaluate, smooth, combo, stretch } = L;
const H1 = ['2020-10-12', '2022-05-31'], H2 = ['2022-06-01', '2023-12-31'], IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'], ALL = ['2020-10-12', '2026-11-28'];
const J = R => R.lift + 0.5 * R.prec;
const top = JSON.parse(require('fs').readFileSync('search-is.json'));
const mk = r => stretch(smooth(combo(r.S.split('+')), r.k), r.g);
for (const r of top) { const s = mk(r); r.rob = Math.min(J(evaluate(s, ...H1)), J(evaluate(s, ...H2))); }
const avg = list => { const S = list.map(mk), out = new Array(n).fill(null); for (let i = 0; i < n; i++) { let t = 0, m = 0; for (const s of S) { if (s[i] == null) { m = -1; break; } t += s[i]; m++; } if (m > 0) out[i] = t / m; } return out; };
const show = (name, s) => { const a = evaluate(s, ...IS), b = evaluate(s, ...OOS), c = evaluate(s, ...ALL); return `${name.padEnd(26)} | IS J ${J(a).toFixed(1)} | OOS J ${J(b).toFixed(1)} Lift ${b.lift.toFixed(0)} Präz ${b.prec.toFixed(0)} Ext ${b.ext.toFixed(0)} T ${b.tops.join('/')} B ${b.bots.join('/')} Sig ${b.sig.toFixed(1)} SigX ${b.sigX.toFixed(1)} | ALLE Lift ${c.lift.toFixed(0)} Präz ${c.prec.toFixed(0)} Ext ${c.ext.toFixed(0)} T ${c.tops.join('/')} B ${c.bots.join('/')} SigX ${c.sigX.toFixed(1)}`; };
console.log(show('Original', C.orig));
const byJ = top.slice(), byR = top.slice().sort((a, b) => b.rob - a.rob);
for (const N of [5, 10, 25, 50]) { console.log(show(`Ensemble IS-J Top ${N}`, avg(byJ.slice(0, N)))); console.log(show(`Ensemble robust Top ${N}`, avg(byR.slice(0, N)))); }
// Häufigkeit der Bausteine in den IS-Top-50
const f = {}; for (const r of byJ.slice(0, 50)) for (const k of r.S.split('+')) f[k] = (f[k] || 0) + 1; console.log('Bausteine in IS-Top-50:', Object.entries(f).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '));
const g = {}; for (const r of byJ.slice(0, 50)) { g['k' + r.k] = (g['k' + r.k] || 0) + 1; g['g' + r.g] = (g['g' + r.g] || 0) + 1; } console.log('Glättung/Streckung:', JSON.stringify(g));
