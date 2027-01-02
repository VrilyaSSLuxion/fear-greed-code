// V30: TradingView-Brücke für „VrilyaSS Liquidation Levels V4“. Liest alle 6 Sekunden die Einstellungen des Indikators (Quelle, Hebel, zusammen/einzeln, Börsen, Zeitraum)
// und schreibt genau die Level der Webseite, das laufende Signal und die alten Signale in sein Textfeld. Nur TradingView Desktop mit Fernsteuerung (Port 9222) auf diesem PC;
// es wird nur dieser eine Indikator angefasst, nichts gehandelt und nichts anderes am Chart geändert.
import { EX3, PER3 } from './tvbridge3.mjs'; import { sigStats } from './shared.mjs';
export const NAME4 = 'VrilyaSS Liquidation Levels V4', NAME5 = 'VrilyaSS Liquidation Levels V5', NAME9 = 'VrilyaSS Liquidation Levels V9';   // V5: gleicher Level-Text, dazu „Alle Börsen“ und „Nur Binance“
const LEV = ['5x', '10x', '25x', '50x', '100x'];
// Einstellungen → Auswahl; key steht genauso im Indikator (KEY), damit er alte Level nach einer Umstellung nicht mehr zeigt
export function sel4(v) {
  const s = String(v['Level von'] || ''); if (v['Quelle'] === 'Nur eigene Rechnung' || s.startsWith('Freie')) return null;
  const T = s.startsWith('Ticker'), per = PER3[v['Zeitraum']] || PER3['Alle'], levs = LEV.filter(l => v[l]).map(l => parseInt(l)), ta = String(v['Ticker-Auswahl'] || ''), site = ta.startsWith('Wie'), an = x => ta === 'Alle Börsen' || (ta === 'Nur Binance' ? x === 'Binance' : !!v[x]), each = String(v['Mehrere Hebel'] || '').startsWith('Einzeln'), n = Math.max(1, Math.min(4, +v['Einzeln: Level je Hebel'] || 2)), fP = Math.max(5, Math.min(75, +v['Fernster höchstens'] || 20)), fS = Math.max(5, Math.min(100, +v['Fernster mindestens'] || 50)), fern = fP !== 20 || fS !== 50, zus = fern && (T ? !site : fP > 35) ? `|R${fP}-${fS}` : '';   // V9: Reichweite und Mindest-Größe des fernsten Levels
  return { ...(zus ? { farP: fP, farS: fS } : {}), src: T ? 'T' : 'H', site, each, n, levs, since: per[1], per: per[0], ex: Object.keys(EX3).filter(an).map(x => EX3[x]),
    key: T ? 'T|' + (site ? 'WEB' : Object.keys(EX3).map(x => an(x) ? 1 : 0).join('') + '|' + v['Zeitraum'] + zus) : 'H|' + LEV.map(l => v[l] ? 1 : 0).join('') + '|' + v['Zeitraum'] + (each ? '|E' + n : '') + (T ? '' : zus) };
}
const M = u => u >= 1e7 ? String(Math.round(u / 1e6)) : (u / 1e6).toFixed(1);
// FG4;Zeit;Kurs;Auswahl;oben(Preis:Mio:Name:Stern,…);unten(…);Signal(L|S:Zeit:Einstieg:SL:TP/TP:erreicht);alte Signale(L|S:Zeit:Einstieg:SL:TP/TP:erreicht:Ende:Endzeit,…);Zusatz;Statistik(Anzahl/TP1/TP2/TP3/Stop/ersetzt/seit)
export function text4(q, o) {
  const f = a => a.filter((x, i) => i < (q.farP ? 24 : 20) || x.top || /F$/.test(x.id || '')).map(x => [x.p, M(x.usd), x.id || (x.lev ? x.lev + 'x' : ''), x.top ? 1 : 0].join(':')).join(','), T = t => Math.round(t / 1000), g = s => [s.up ? 'L' : 'S', T(s.t), s.e, s.sl, s.tps.map(x => x.p).join('/'), s.hit || 0], s = o.signal, z = sigStats(o.hist || []);
  return ['FG4', T(o.t), Math.round(o.price), q.key, f(o.above), f(o.below), s ? g(s).join(':') : '', (o.hist || []).filter(h => h.tps?.length).slice(-30).map(h => [...g(h), h.end || '', T(h.endT || h.t)].join(':')).join(','), q.src === 'T' ? o.n + ' Börsen, ' + (Object.entries(PER3).find(([, v]) => v[0] === o.per)?.[0] || o.per) : '', [z.n, z.tp1, z.tp2, z.tp3, z.sl, z.neu, T(z.from || 0)].join('/')].join(';');
}
const js = P => `(() => { const api = window.TradingViewApi, out = [], P = ${JSON.stringify(P)}; if (!api) return out; const list = []; try { const c = api.chartsCount(); for (let i = 0; i < c; i++) list.push(api.chart(i)); } catch (e) { } if (!list.length) try { list.push(api._activeChartWidgetWV.value()); } catch (e) { }
  list.forEach((ch, ci) => { let S = []; try { S = ch.getAllStudies(); } catch (e) { } for (const s of S) { if (!${JSON.stringify([NAME4, NAME5, NAME9])}.some(n => String(s.name || '').includes(n))) continue; const id = ci + ':' + s.id;
    try { const st = ch.getStudyById(s.id), info = st.getInputsInfo(), val = Object.fromEntries(st.getInputValues().map(x => [x.id, x.value])), v = {}; let tf = null; for (const x of info) { const n = x.name || x.localizedName; if (n === 'Level-Text') tf = x.id; else v[n] = val[x.id]; }
      if (P[id] != null && tf) st.setInputValues([{ id: tf, value: P[id] }]); out.push({ id, v, txt: tf ? String(val[tf] || '').slice(0, 6000) : null }); } catch (e) { out.push({ id, err: String(e.message || e) }); } } });
  return out; })()`;
function evalIn(url, expression) { return new Promise((res, rej) => { const ws = new WebSocket(url), t = setTimeout(() => { try { ws.close(); } catch { } rej(new Error('keine Antwort')); }, 5000);
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); ws.onerror = () => { clearTimeout(t); rej(new Error('Verbindung')); };
  ws.onmessage = m => { const j = JSON.parse(m.data); if (j.id !== 1) return; clearTimeout(t); try { ws.close(); } catch { } j.result?.exceptionDetails ? rej(new Error(j.result.exceptionDetails.text)) : res(j.result?.result?.value || []); }; }); }
// neu schreiben, wenn sich Auswahl, ein Level (ab 0,02 %), das Signal oder die alten Signale ändern, sonst alle 5 Minuten (damit „Level geholt“ stimmt)
export const same4 = (a, b) => { const F = t => t.split(';'), x = F(a || ''), y = F(b); if (x[0] !== 'FG4' || x[3] !== y[3] || x[6] !== y[6] || x[7] !== y[7] || +y[1] - +x[1] >= 300) return false;
  return [4, 5].every(i => { const A = x[i].split(','), B = y[i].split(','); return A.length === B.length && A.every((q, k) => { const u = q.split(':'), w = B[k].split(':'); return u[2] === w[2] && u[3] === w[3] && (q === B[k] || Math.abs(+u[0] / +w[0] - 1) < 0.0002); }); }); };
export class TvBridge4 {
  constructor({ log, levels, port = 9222 }) { Object.assign(this, { log, levels, port }); this.state = { n: 0, t: 0, err: null }; }
  start() { const run = async () => { try { await this.tick(); } catch (e) { this.state.err = e.message; } setTimeout(run, this.state.n ? 6000 : 20000); }; run(); }
  async tick() {
    let L; try { L = await (await fetch(`http://127.0.0.1:${this.port}/json/list`, { signal: AbortSignal.timeout(1500) })).json(); } catch { if (this.state.n) this.log('Brücke V4: TradingView nicht (mehr) erreichbar'); this.state.n = 0; return; }
    let n = 0; for (const p of L.filter(x => x.type === 'page' && /tradingview\.com\/chart/.test(x.url || '') && x.webSocketDebuggerUrl)) {
      const S = await evalIn(p.webSocketDebuggerUrl, js({})).catch(() => []), W = {}; for (const s of S) { if (s.err) { this.state.err = s.err; continue; } n++; const q = sel4(s.v); if (!q) continue; const o = this.levels(q); if (!o) continue; const x = text4(q, o); if (!same4(s.txt, x)) W[s.id] = x; }
      if (Object.keys(W).length) await evalIn(p.webSocketDebuggerUrl, js(W)); }
    if (n !== this.state.n) this.log(`Brücke V4: ${n} Indikator(en) verbunden`); this.state = { n, t: Date.now(), err: null };
  }
}
