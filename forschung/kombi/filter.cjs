// Filter für das Hoch-Signal (weniger Fehlalarme) – Auswahl nur 2020–2023, Prüfung ab 2024
const L = require('./lib.cjs'), { C, c, n, evaluate, smooth, combo, stretch } = L;
const IS = ['2020-10-12', '2023-12-31'], OOS = ['2024-01-01', '2026-11-28'];
const W = JSON.parse(require('fs').readFileSync(__dirname + '/kombi-weights.json')); const K = stretch(smooth(combo(W.keys, W.w), 5), 1.35); C.kombi = K;
const HW = JSON.parse(require('fs').readFileSync(__dirname + '/hoch-weights.json')); const HS = stretch(smooth(combo(HW.keys, HW.w), HW.k), HW.g);
const hiN = N => c.map((x, i) => { if (i < N) return null; let m = -Infinity; for (let j = i - N + 1; j <= i; j++) m = Math.max(m, c[j]); return x / m; });
const h30 = hiN(30), h60 = hiN(60);
const F = {
  'ohne Filter': i => true,
  'Kurs nahe 30-T-Hoch (≤3 %)': i => h30[i] >= .97,
  'Kurs nahe 30-T-Hoch (≤5 %)': i => h30[i] >= .95,
  'Kurs nahe 60-T-Hoch (≤5 %)': i => h60[i] >= .95,
  'Kombi ≥ 60': i => K[i] >= 60,
  'Kombi ≥ 55': i => K[i] >= 55,
  'Hoch-Signal ≥ 80': i => HS[i] >= 80,
  'Hoch-Signal ≥ 85': i => HS[i] >= 85,
  '30-T-Hoch ≤5 % + Kombi ≥ 55': i => h30[i] >= .95 && K[i] >= 55,
};
const fmt = R => `Hochs ${R.tops[0]}/${R.tops[1]} · Phasen an Hochs ${R.epT[0]}/${R.epT[1]} (${R.precT.toFixed(0)} %) · Zufall ${R.randT.toFixed(0)} % · über Zufall ${R.liftT.toFixed(0)}`;
for (const [name, f] of Object.entries(F)) { const s = HS.map((x, i) => x == null ? null : x >= 75 && f(i) ? 100 : Math.min(x, 74));
  console.log(name.padEnd(30), '| Auswahl', fmt(evaluate(s, ...IS)), '| Prüfung', fmt(evaluate(s, ...OOS))); }
// Alles-Modus: Hochs vom Hoch-Signal, Tiefs von der Kombi
const AL = HS.map((x, i) => x == null || K[i] == null ? null : K[i] < 25 ? K[i] : x >= 75 ? x : 50);
for (const [nm, r] of [['Auswahl', IS], ['Prüfung', OOS]]) { const R = evaluate(AL, ...r); console.log('Alles-Modus', nm, `Hochs ${R.tops[0]}/${R.tops[1]} Tiefs ${R.bots[0]}/${R.bots[1]} · Phasen Hoch ${R.epT[0]}/${R.epT[1]} Tief ${R.epB[0]}/${R.epB[1]} · über Zufall ${R.lift.toFixed(0)}`); }
for (const [nm, s] of [['Kombi', K], ['Original', C.orig]]) for (const [p, r] of [['Auswahl', IS], ['Prüfung', OOS]]) { const R = evaluate(s, ...r); console.log(nm, p, `Hochs ${R.tops[0]}/${R.tops[1]} Tiefs ${R.bots[0]}/${R.bots[1]} · Phasen Hoch ${R.epT[0]}/${R.epT[1]} Tief ${R.epB[0]}/${R.epB[1]} · über Zufall ${R.lift.toFixed(0)}`); }
