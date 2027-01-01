// Welche Wenden trifft die Kombi / das Original, wie nah kamen sie bei den verpassten?
const L = require('./lib.cjs'), { C, d, c, TURNS, smooth, combo, stretch } = L;
const W = JSON.parse(require('fs').readFileSync(__dirname + '/kombi-weights.json')); const K = stretch(smooth(combo(W.keys, W.w), 5), 1.35);
const win = (s, i, f) => { let best = null, bi = null; for (let j = i - 7; j <= i + 7; j++) { const x = s[j]; if (x == null) continue; if (best == null || f(x, best)) { best = x; bi = j; } } return [best, bi - i]; };
for (const x of TURNS) { if (d[x.i] < '2020-10-12') continue; const top = x.t === 'top', f = top ? (a, b) => a > b : (a, b) => a < b;
  const [k, kd] = win(K, x.i, f), [o, od] = win(C.orig, x.i, f), [a] = win(C.alt, x.i, f);
  const hitK = top ? k >= 75 : k < 25, hitO = o == null ? null : top ? o >= 74.5 : o < 24.5;
  console.log(d[x.i], top ? 'HOCH' : 'TIEF', Math.round(c[x.i]), '| Kombi', Math.round(k), hitK ? '✓' : '✗', '| Original', o == null ? '–' : Math.round(o), hitO ? '✓' : '✗', '| alt.me', a == null ? '–' : Math.round(a), d[x.i] >= '2024-01-01' ? '  [Prüfung]' : ''); }
