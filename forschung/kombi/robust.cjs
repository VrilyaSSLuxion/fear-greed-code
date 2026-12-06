const L = require('./lib.cjs'), { C, evaluate, smooth, combo, stretch } = L;
const H1 = ['2020-10-12', '2022-05-31'], H2 = ['2022-06-01', '2023-12-31'], IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'], ALL = ['2020-10-12', '2026-11-28'];
const J = R => R.lift + 0.5 * R.prec;
const top = JSON.parse(require('fs').readFileSync('search-is.json'));
const mk = r => stretch(smooth(combo(r.S.split('+')), r.k), r.g);
for (const r of top) { const s = mk(r); r.j1 = J(evaluate(s, ...H1)); r.j2 = J(evaluate(s, ...H2)); r.rob = Math.min(r.j1, r.j2); }
top.sort((a, b) => b.rob - a.rob);
const show = (name, s) => { const a = evaluate(s, ...IS), b = evaluate(s, ...OOS), c = evaluate(s, ...ALL); return `${name} | IS J ${J(a).toFixed(1)} | OOS J ${J(b).toFixed(1)} Lift ${b.lift.toFixed(0)} Präz ${b.prec.toFixed(0)} Ext ${b.ext.toFixed(0)} T ${b.tops.join('/')} B ${b.bots.join('/')} | ALLE T ${c.tops.join('/')} B ${c.bots.join('/')} Lift ${c.lift.toFixed(0)} Präz ${c.prec.toFixed(0)} Ext ${c.ext.toFixed(0)} Sig ${c.sig.toFixed(1)} SigX ${c.sigX.toFixed(1)}`; };
console.log(show('Original'.padEnd(44), C.orig)); console.log(show('alternative.me'.padEnd(44), C.alt)); console.log(show('Dein Nachbau'.padEnd(44), C.own));
for (const r of top.slice(0, 15)) console.log(show(`${r.S} k${r.k} g${r.g} rob ${r.rob.toFixed(0)}`.padEnd(44), mk(r)));
// Median OOS der IS-Top-25 (Glück oder echt?)
const t25 = JSON.parse(require('fs').readFileSync('search-is.json')).slice(0, 25).map(r => J(evaluate(mk(r), ...OOS))).sort((a, b) => a - b); console.log('OOS J der IS-Top-25: Median', t25[12].toFixed(1), 'Min', t25[0].toFixed(1), 'Max', t25[24].toFixed(1));
