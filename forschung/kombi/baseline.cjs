const L = require('./lib.cjs'), { C, d, TURNS, evaluate } = L;
const PER = { IS: ['2020-10-12', '2023-12-31'], OOS: ['2024-01-01', '2026-11-28'], ALL: ['2020-10-12', '2026-11-28'] };
for (const [p, [a, b]] of Object.entries(PER)) { const T = TURNS.filter(x => d[x.i] >= a && d[x.i] <= b); console.log(`${p} ${a}..${b}: Tops ${T.filter(x => x.t == 'top').length}, Böden ${T.filter(x => x.t == 'bot').length}`); }
const f = x => isNaN(x) ? '  –' : (x >= 0 ? ' ' : '') + x.toFixed(0).padStart(2);
const row = (name, s) => { const out = [name.padEnd(16)]; for (const [p, [a, b]] of Object.entries(PER)) { const R = evaluate(s, a, b); out.push(`${p}: Tops ${R.tops.join('/')} Böden ${R.bots.join('/')} Lift ${f(R.lift)} Präz ${f(R.prec)} Extrem ${f(R.ext)}% Sig ${R.sig.toFixed(1)} (L${R.long.n} ${R.long.r.toFixed(1)} S${R.short.n} ${R.short.r.toFixed(1)} alle ${R.allR.toFixed(1)})`); } console.log(out.join(' | ')); };
for (const k of ['orig', 'alt', 'own', 'cmc']) row(k, C[k]);
console.log('--- einzelne Bausteine ---');
for (const k of Object.keys(C).filter(k => !['orig', 'alt', 'own', 'ownRaw', 'cmc'].includes(k))) row(k, C[k]);
