const L = require('./lib.cjs'), { C, evaluate, smooth, combo, stretch } = L;
const IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'];
const POOL = ['rsi', 'st', 'k20', 'k50', 'k100', 'stoch', 'ma200', 'rng365', 'roc30', 'bb', 'fund90', 'fund365', 'oi30', 'oi90', 'oichg', 'alt', 'own'];
const J = R => R.lift + 0.5 * R.prec;               // Ziel: Wenden treffen (über Zufall) + Extrem-Phasen an echten Wenden
const res = [];
function* subsets(arr, kmax, start = 0, cur = []) { if (cur.length) yield cur.slice(); if (cur.length === kmax) return; for (let i = start; i < arr.length; i++) { cur.push(arr[i]); yield* subsets(arr, kmax, i + 1, cur); cur.pop(); } }
let cnt = 0;
for (const S of subsets(POOL, 5)) { const base = combo(S); for (const k of [1, 3, 5]) { const sm = smooth(base, k); for (const g of [1, 1.25, 1.5]) { const s = stretch(sm, g), R = evaluate(s, ...IS); cnt++; if (!isFinite(R.lift) || !isFinite(R.prec)) continue; res.push({ S: S.join('+'), k, g, J: J(R), lift: R.lift, prec: R.prec, ext: R.ext, sig: R.sig, sigX: R.sigX }); } } }
res.sort((a, b) => b.J - a.J);
require('fs').writeFileSync('search-is.json', JSON.stringify(res.slice(0, 400)));
console.log('geprüft', cnt);
const O = evaluate(C.orig, ...IS); console.log('Original IS: J', J(O).toFixed(1), 'Lift', O.lift.toFixed(1), 'Präz', O.prec.toFixed(1), 'Extrem', O.ext.toFixed(0), 'Sig', O.sig.toFixed(1), 'SigX', O.sigX.toFixed(1));
for (const r of res.slice(0, 25)) { const s = stretch(smooth(combo(r.S.split('+')), r.k), r.g), Ro = evaluate(s, ...OOS);
  console.log(`${r.S.padEnd(36)} k${r.k} g${r.g} | IS J ${r.J.toFixed(1)} Lift ${r.lift.toFixed(0)} Präz ${r.prec.toFixed(0)} Ext ${r.ext.toFixed(0)} SigX ${r.sigX.toFixed(1)} | OOS J ${J(Ro).toFixed(1)} Lift ${Ro.lift.toFixed(0)} Präz ${Ro.prec.toFixed(0)} Ext ${Ro.ext.toFixed(0)} Sig ${Ro.sig.toFixed(1)} SigX ${Ro.sigX.toFixed(1)}`); }
const Oo = evaluate(C.orig, ...OOS); console.log('Original OOS: J', J(Oo).toFixed(1), 'Lift', Oo.lift.toFixed(1), 'Präz', Oo.prec.toFixed(1), 'Extrem', Oo.ext.toFixed(0), 'Sig', Oo.sig.toFixed(1), 'SigX', Oo.sigX.toFixed(1));
