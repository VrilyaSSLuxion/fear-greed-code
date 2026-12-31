// V27: Liquidations-Level der Heatmap-Seite im Hintergrund-Programm. Nutzt dieselbe Rechnung (site/heatmap/engine.js) und dieselben Daten
// (30 Tage Binance-Minutenkerzen + Open Interest, davor die lange Stunden-Historie). Ergebnis: Level über und unter dem Kurs, Mitte,
// und das Signal „Level geholt → Reaktion → Ziele = nächste Level auf der anderen Seite, Stop hinter dem nächsten Level darüber/darunter“.
import fs from 'fs';
import vm from 'vm';
import { levelList, HM_SINCE, hmPick } from './shared.mjs';
export { levelList };
const FAPI = 'https://fapi.binance.com', MIN = 60000, DAYS = 30;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, tries = 3) { for (let a = 0; ; a++) try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (r.status === 418 || r.status === 429) { await sleep(20000 * (a + 1)); throw new Error('HTTP ' + r.status); } if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } catch (e) { if (a >= tries - 1) throw e; await sleep(1500 * (a + 1)); } }
function engine(file) { const ctx = vm.createContext({ console }); vm.runInContext(fs.readFileSync(file, 'utf8') + '\n;globalThis.__E = { SymbolModel, CFG, LONG, SHORT };', ctx); return ctx.__E; }
export const SIG_DEF = { on: true, react: 1, brk: 1, hours: 24, buf: 0.2, tps: 4 };
// Ergebnis der Rückrechnung mit genau dieser Level-Liste (arbeit/v30/level-bt3.mjs, 08.2020–12.2026, Stundenkerzen, Bybit-OI, 0,1 % Kosten je Trade)
export const BT = { from: '2020-08', to: '2026-12', n: 2351, win: 45.1, tp1: 36.5, tp2: 11.7, r: -0.05, rnd: -0.05, note: 'Rückrechnung ohne Vorteil: im Schnitt −0,05 R je Trade, zufällige Level genauso −0,05 R.' };
// Kurzform für den TradingView-Indikator: FG1;Zeit;Kurs;oben(Preis:Mio,…);unten(…);Signal(L|S:Einstieg:SL:TP/TP/…)
export const tvText = o => ['FG1', Math.round(o.t / 1000), Math.round(o.price), o.above.map(x => x.p + ':' + Math.round(x.usd / 1e6)).join(','), o.below.map(x => x.p + ':' + Math.round(x.usd / 1e6)).join(','), o.signal ? [o.signal.up ? 'L' : 'S', o.signal.e, o.signal.sl, o.signal.tps.map(x => x.p).join('/')].join(':') : ''].join(';');
const N0 = v => Math.round(v).toLocaleString('de-DE') + ' $';
export function sigText(e) { const s = e.s, w = e.w;
  if (e.kind === 'touch') return { title: `👀 Level ${N0(w.lv.p)} angelaufen`, body: `${w.up ? 'Long' : 'Short'}-Liquidationen (≈ ${Math.round(w.lv.usd / 1e6)} Mio. $). Jetzt auf eine Reaktion nach ${w.up ? 'oben' : 'unten'} achten.` };
  if (e.kind === 'break') return { title: `➡️ Level ${N0(w.lv.p)} durchbrochen`, body: 'Keine Reaktion, der Kurs läuft weiter. Kein Signal.' };
  const d = s.up ? 'LONG' : 'SHORT';
  if (e.kind === 'react') return { title: `${s.up ? '🟢' : '🔴'} ${d}-Signal: Level ${N0(s.lv)} geholt, Reaktion nach ${s.up ? 'oben' : 'unten'}`, body: `Einstieg ≈ ${N0(s.e)}\nStop-Loss ${N0(s.sl)}${s.slLv ? ` (hinter dem nächsten Level ${N0(s.slLv)})` : ' (kein weiteres Level, 3 %)'}\n` + s.tps.map((x, i) => `TP${i + 1} ${N0(x.p)} (${String(x.r).replace('.', ',')} R)`).join('\n') + '\n\n' + BT.note + ' Keine Anlageberatung.' };
  if (e.kind === 'tp') return { title: `🎯 TP${e.n} erreicht: ${N0(s.tps[e.n - 1].p)}`, body: `${d} von ${N0(s.e)}${s.tps[e.n] ? ` – nächstes Ziel TP${e.n + 1} ${N0(s.tps[e.n].p)}` : ' – alle Ziele erreicht'}` };
  return { title: `🛑 Stop erreicht: ${N0(s.sl)}`, body: `${d} von ${N0(s.e)}${s.hit ? `, vorher ${s.hit} Ziel(e) erreicht` : ''}` }; }
// Zustand st: { w: angelaufenes Level, last: letztes Signal, hist: [] }; je abgeschlossene Minute einmal aufrufen. prev = Level VOR dieser Minute.
export function levelSignal(st, prev, cur, bar, o = SIG_DEF) {
  const ev = [], { t, h, l, c } = bar; st.hist ||= [];
  // offenes Signal weiterverfolgen (nur Anzeige und Meldung, das Programm handelt nicht)
  const S = st.sig; if (S) { const d = S.up ? 1 : -1; if (S.up ? l <= S.sl : h >= S.sl) { S.end = 'sl'; S.endT = t; } else while (S.hit < S.tps.length && (S.up ? h >= S.tps[S.hit].p : l <= S.tps[S.hit].p)) { S.hit++; ev.push({ kind: 'tp', n: S.hit, s: { ...S } }); }
    if (!S.end && S.hit >= S.tps.length) { S.end = 'tp'; S.endT = t; } if (!S.end && t - S.t > 30 * 864e5) { S.end = 'zeit'; S.endT = t; } if (S.end) { if (S.end === 'sl') ev.push({ kind: 'sl', s: { ...S } }); st.hist.push(S); if (st.hist.length > 200) st.hist.shift(); st.sig = null; } }
  if (!st.w && prev) { const U = prev.above[0], D = prev.below[0]; if (U && h >= U.p && !(D && l <= D.p)) st.w = { up: false, lv: U, ext: h, t }; else if (D && l <= D.p && !(U && h >= U.p)) st.w = { up: true, lv: D, ext: l, t }; if (st.w) ev.push({ kind: 'touch', w: { ...st.w } }); }
  const w = st.w; if (!w) return ev; w.ext = w.up ? Math.min(w.ext, l) : Math.max(w.ext, h);
  if (w.up ? c <= w.lv.p * (1 - o.brk / 100) : c >= w.lv.p * (1 + o.brk / 100)) { ev.push({ kind: 'break', w: { ...w } }); st.w = null; return ev; }
  if (t - w.t > o.hours * 3600e3) { st.w = null; return ev; }
  if (w.up ? c >= w.ext * (1 + o.react / 100) : c <= w.ext * (1 - o.react / 100)) { const own = (w.up ? cur.below : cur.above).find(x => w.up ? x.p < w.ext * 0.999 : x.p > w.ext * 1.001), opp = (w.up ? cur.above : cur.below).slice(0, o.tps);
    const sl = own ? own.p * (w.up ? 1 - o.buf / 100 : 1 + o.buf / 100) : c * (w.up ? 0.97 : 1.03), rk = Math.abs(c - sl);
    if (opp.length) { const s = { up: w.up, t, e: Math.round(c), lv: w.lv.p, ext: Math.round(w.ext), sl: Math.round(sl), slLv: own?.p || null, tps: opp.map(x => ({ p: x.p, usd: x.usd, r: +(Math.abs(x.p - c) / rk).toFixed(2) })), hit: 0 }; if (st.sig) { st.sig.end = 'neu'; st.sig.endT = t; st.hist.push(st.sig); } st.sig = s; ev.push({ kind: 'react', s: { ...s } }); }
    st.w = null; }
  return ev;
}
// Lücken im Open Interest geradlinig füllen (wie bootstrap in engine.js), damit Nachrechnen und Neustart dasselbe ergeben
function fillOi(R) { const K = []; R.forEach((r, i) => { if (!isNaN(r[7])) K.push(i); }); if (K.length < 2) return; let k = 0; for (let i = 0; i < R.length; i++) { if (i <= K[0]) { R[i][7] = R[K[0]][7]; continue; } if (i >= K.at(-1)) { R[i][7] = R[K.at(-1)][7]; continue; } while (K[k + 1] < i) k++; const a = K[k], b = K[k + 1]; R[i][7] = R[a][7] + (R[b][7] - R[a][7]) * (i - a) / (b - a); } }
export class HmLevels {
  constructor({ engineFile, cacheFile, long, log, onEvents }) { Object.assign(this, { engineFile, cacheFile, long, log, onEvents }); this.m = null; this.out = null; this.st = {}; this.err = null; }
  async start(st) { this.st = st || {}; for (;;) { try { await this.boot(); break; } catch (e) { this.err = e.message; this.log('Heatmap-Level (Start):', e.message); await sleep(60000); } } this.loop(); }
  async boot() {
    const E = this.E = engine(this.engineFile), end = Math.floor(Date.now() / MIN) * MIN, start = end - DAYS * 864e5; let K = [], O = [];
    try { const c = JSON.parse(fs.readFileSync(this.cacheFile, 'utf8')); K = c.k.filter(r => r[0] * MIN >= start); O = c.o.filter(r => r[0] * MIN >= start); } catch { }
    const have = new Set(K.map(r => r[0])); for (let t = K.length ? K.at(-1)[0] * MIN + MIN : start; t < end; t += 1500 * MIN) { for (const k of await get(`${FAPI}/fapi/v1/klines?symbol=BTCUSDT&interval=1m&startTime=${t}&endTime=${Math.min(end - 1, t + 1500 * MIN - 1)}&limit=1500`)) { const m = k[0] / MIN; if (+k[6] < end && !have.has(m)) { have.add(m); K.push([m, +k[1], +k[2], +k[3], +k[4], Math.round(+k[7]), Math.round(+k[10])]); } } await sleep(150); }
    const oi = new Map(O), oiHave = O.length ? Math.max(...oi.keys()) * MIN : 0; let e = end; while (e > start + 6e5) { const b = await get(`${FAPI}/futures/data/openInterestHist?symbol=BTCUSDT&period=5m&limit=500&endTime=${e}`).catch(() => null); if (!b?.length) break; for (const x of b) oi.set(Math.floor(x.timestamp / MIN), Math.round(+x.sumOpenInterestValue)); const f = +b[0].timestamp; if (f >= e || f <= oiHave) break; e = f - 1; await sleep(150); }
    K.sort((a, b) => a[0] - b[0]); this.K = K; this.O = oi; this.save();
    let rows = K.map(r => [...r, oi.has(r[0]) ? oi.get(r[0]) : NaN]); if (rows.length < 1000) throw new Error('zu wenig Minutenkerzen');
    // lange Historie davor, Open Interest an der Nahtstelle angeglichen (wie withLongHist auf der Seite)
    const L = this.long(), first = rows[0][0], om = new Map(L.oi || []), old = (L.kl || []).filter(k => +k[0] / MIN + 60 <= first).map(k => { const v = om.get(+k[0]); return [+k[0] / MIN, +k[1], +k[2], +k[3], +k[4], +k[7] || 0, +k[10] || 0, v ? v * +k[4] : NaN]; });
    if (old.length) { const fo = rows.find(r => r[7] > 0), lo = [...old].reverse().find(r => r[7] > 0), f = fo && lo ? fo[7] / lo[7] : 1; rows = old.map(r => [...r.slice(0, 7), r[7] > 0 ? r[7] * f : NaN]).concat(rows); }
    // V30: fehlende Zeit nachholen (Programm war aus) bzw. beim ersten Start die letzten 30 Tage nachrechnen – so ist die Liste der alten Signale lückenlos und überall gleich
    fillOi(rows); const st = this.st, from = st.m ? Math.max(st.m, first) : first + 60, cut = rows.findIndex(r => r[0] > from); this.m = new E.SymbolModel('BTC');
    if (cut > 0 && rows.length - cut > 3) { this.m.bootstrap(rows.slice(0, cut)); await this.replay(rows.slice(cut), !st.m); } else this.m.bootstrap(rows); this.calc(); st.m = this.m.t.last; this.err = null; this.log(`Heatmap-Level bereit (${K.length} Minuten, ${old.length} Stunden davor)`);
  }
  async replay(R, first) { const k = Math.max(1, Math.ceil(R.length / 3000)), t0 = Date.now(), n0 = (this.st.hist || []).length, o = { ...SIG_DEF, ...(this.opt?.() || {}) }; let prev = this.calc(), b = null;
    for (let i = 0; i < R.length; i++) { const r = R[i]; this.m.addMinute(...r); b = b ? { t: r[0] * MIN, h: Math.max(b.h, r[2]), l: Math.min(b.l, r[3]), c: r[4] } : { t: r[0] * MIN, h: r[2], l: r[3], c: r[4] };
      if ((i + 1) % k === 0 || i === R.length - 1) { const cur = this.calc(); if (o.on !== false) levelSignal(this.st, prev, cur, b, o); prev = cur; b = null; } if (i % 60 === 0) await new Promise(r => setImmediate(r)); }
    this.log(`Heatmap-Signale nachgerechnet: ${R.length} Minuten in ${k}-Minuten-Schritten, ${(this.st.hist || []).length - n0} Signale, ${Math.round((Date.now() - t0) / 1000)} s`); if (first) this.st.bf = R.at(-1)[0] * MIN; this.onReplay?.(); }
  save() { try { const cut = (Date.now() - DAYS * 864e5) / MIN; this.K = this.K.filter(r => r[0] >= cut); fs.writeFileSync(this.cacheFile, JSON.stringify({ k: this.K, o: [...this.O].filter(r => r[0] >= cut) })); this.saved = Date.now(); } catch { } }
  calc() { const m = this.m, { above, below } = hmPick(m.bins([0]), m.price, null, 0), top = a => a.reduce((x, y) => !x || y.usd > x.usd ? y : x, null), A = above[0], Bl = below[0], tA = top(above), tB = top(below);
    return this.out = { t: Date.now(), minute: m.t.last * MIN, coin: 'BTC', price: m.price, above, below, next: { above: A?.p ?? null, below: Bl?.p ?? null, mid: A && Bl ? Math.round((A.p + Bl.p) / 2) : null }, strong: { above: tA?.p ?? null, below: tB?.p ?? null, mid: tA && tB ? Math.round((tA.p + tB.p) / 2) : null } }; }
  // V29/V30: Mengen je Hebel und Zeitraum (Rechnung in site/heatmap/engine.js, damit Seite und Programm gleich rechnen)
  bins() { return { ...this.m.bins(HM_SINCE), src: 'Binance BTCUSDT' }; }
  async step(o) { const last = this.m.t.last, k = await get(`${FAPI}/fapi/v1/klines?symbol=BTCUSDT&interval=1m&startTime=${(last + 1) * MIN}&limit=500`, 2), now = Date.now(), done = k.filter(x => +x[6] < now); if (!done.length) return []; let oi = NaN; try { oi = +(await get(`${FAPI}/fapi/v1/openInterest?symbol=BTCUSDT`, 2)).openInterest * +done.at(-1)[4]; } catch { }
    const ev = []; done.forEach((x, i) => { const r = [x[0] / MIN, +x[1], +x[2], +x[3], +x[4], +x[7], +x[10]], prev = this.out, v = i === done.length - 1 ? oi : NaN; this.m.addMinute(...r, v); this.K.push(r); if (v > 0 && r[0] % 5 === 0) this.O.set(r[0], Math.round(v)); const cur = this.calc(); if (o.on !== false) ev.push(...levelSignal(this.st, prev, cur, { t: x[0], h: r[2], l: r[3], c: r[4] }, { ...SIG_DEF, ...o })); });
    this.st.m = this.m.t.last; if (now - (this.saved || 0) > 30 * MIN) this.save(); return ev; }
  async loop() { for (;;) { await sleep(MIN - (Date.now() - 2500) % MIN); try { if ((Date.now() / MIN - this.m.t.last) > 400) { await this.boot(); continue; } const ev = await this.step(this.opt?.() || {}); this.err = null; await this.onEvents?.(ev, this.out); } catch (e) { if (this.err !== e.message) this.log('Heatmap-Level:', e.message); this.err = e.message; } } }
}
