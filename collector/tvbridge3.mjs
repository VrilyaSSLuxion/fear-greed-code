// V29: TradingView-Brücke für „VrilyaSS Liquidation Levels V3“. Liest alle 6 Sekunden die Einstellungen des Indikators (Level-Quelle, Hebel, Börsen,
// Zeitraum), rechnet genau diese Level und schreibt sie in sein Textfeld. Nur TradingView Desktop mit Fernsteuerung (Port 9222) auf diesem PC;
// es wird nur dieser eine Indikator angefasst, nichts gehandelt und nichts anderes am Chart geändert.
export const NAME3 = 'VrilyaSS Liquidation Levels V3';
export const EX3 = { 'Binance': 'binance', 'Binance Coin-M': 'binancecm', 'Bybit': 'bybit', 'Bybit invers': 'bybitinv', 'OKX': 'okx', 'OKX invers': 'okxinv', 'Bitget': 'bitget', 'HTX': 'htx', 'Kraken': 'kraken', 'Deribit': 'deribit', 'Hyperliquid': 'hyperliquid', 'Coinbase': 'coinbase', 'Gate.io*': 'gate', 'Bitfinex*': 'bitfinex', 'KuCoin*': 'kucoin', 'BingX*': 'bingx', 'Aster*': 'aster', 'Phemex*': 'phemex' };
export const PER3 = { 'Alle': ['all', 0], '1 Stunde': ['1h', 60], '4 Stunden': ['4h', 240], '12 Stunden': ['12h', 720], '1 Tag': ['1d', 1440], '3 Tage': ['3d', 4320], '1 Woche': ['1w', 10080], '2 Wochen': ['2w', 20160], '1 Monat': ['1mo', 43200], '3 Monate': ['3mo', 131040], '6 Monate': ['6mo', 262080], '12 Monate': ['1y', 525600] };
const LEV = ['5x', '10x', '25x', '50x', '100x'];
// Einstellungen → Auswahl; key steht genauso im Indikator (f_key), damit er alte Level nach einer Umstellung nicht mehr zeigt
export function sel3(v) {
  const s = String(v['Level von'] || ''); if (v['Quelle'] === 'Nur eigene Rechnung' || s.startsWith('Freie')) return null;
  const T = s.startsWith('Ticker'), per = PER3[v['Zeitraum']] || PER3['Alle'], levs = LEV.filter(l => v[l]).map(l => parseInt(l)), ex = Object.keys(EX3).filter(n => v[n]);
  return { src: T ? 'T' : 'H', levs, since: per[1], per: per[0], ex: ex.map(n => EX3[n]), key: T ? 'T|' + Object.keys(EX3).map(n => v[n] ? 1 : 0).join('') + '|' + v['Zeitraum'] : 'H|' + LEV.map(l => v[l] ? 1 : 0).join('') + '|' + v['Zeitraum'] };
}
export const text3 = (q, o) => { const f = a => a.map(x => x.p + ':' + Math.round(x.usd / 1e6) + (x.id ? ':' + x.id : '')).join(','), s = o.signal; return ['FG3', Math.round(o.t / 1000), Math.round(o.price), q.key, f(o.above), f(o.below), s ? [s.up ? 'L' : 'S', s.e, s.sl, s.tps.map(x => x.p).join('/')].join(':') : ''].join(';'); };
// alle Charts eines Fensters nach dem Indikator durchsuchen; mit P = { Studien-Nummer: Text } schreiben, sonst nur lesen
const js = P => `(() => { const api = window.TradingViewApi, out = [], P = ${JSON.stringify(P)}; if (!api) return out; const list = []; try { const c = api.chartsCount(); for (let i = 0; i < c; i++) list.push(api.chart(i)); } catch (e) { } if (!list.length) try { list.push(api._activeChartWidgetWV.value()); } catch (e) { }
  list.forEach((ch, ci) => { let S = []; try { S = ch.getAllStudies(); } catch (e) { } for (const s of S) { if (!String(s.name || '').includes(${JSON.stringify(NAME3)})) continue; const id = ci + ':' + s.id;
    try { const st = ch.getStudyById(s.id), info = st.getInputsInfo(), val = Object.fromEntries(st.getInputValues().map(x => [x.id, x.value])), v = {}; let tf = null; for (const x of info) { const n = x.name || x.localizedName; if (n === 'Level-Text') tf = x.id; else v[n] = val[x.id]; }
      if (P[id] != null && tf) st.setInputValues([{ id: tf, value: P[id] }]); out.push({ id, v, txt: tf ? String(val[tf] || '').slice(0, 2000) : null }); } catch (e) { out.push({ id, err: String(e.message || e) }); } } });
  return out; })()`;
function evalIn(url, expression) { return new Promise((res, rej) => { const ws = new WebSocket(url), t = setTimeout(() => { try { ws.close(); } catch { } rej(new Error('keine Antwort')); }, 5000);
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); ws.onerror = () => { clearTimeout(t); rej(new Error('Verbindung')); };
  ws.onmessage = m => { const j = JSON.parse(m.data); if (j.id !== 1) return; clearTimeout(t); try { ws.close(); } catch { } j.result?.exceptionDetails ? rej(new Error(j.result.exceptionDetails.text)) : res(j.result?.result?.value || []); }; }); }
// was sich wirklich geändert hat: Auswahl, Level (auf 50 $ gerundet) oder Signal; sonst nur alle 10 Minuten neu schreiben
const same = (a, b) => { const k = t => { const f = t.split(';'); return [f[3], ...[f[4], f[5]].map(x => (x || '').split(',').map(y => Math.round(+y.split(':')[0] / 50)).join()), f[6]].join('|'); }; return a?.startsWith('FG3;') && k(a) === k(b) && +b.split(';')[1] - +a.split(';')[1] < 600; };
export class TvBridge3 {
  constructor({ log, levels, port = 9222 }) { Object.assign(this, { log, levels, port }); this.state = { n: 0, t: 0, err: null }; }
  start() { const run = async () => { try { await this.tick(); } catch (e) { this.state.err = e.message; } setTimeout(run, this.state.n ? 6000 : 20000); }; run(); }
  async tick() {
    let L; try { L = await (await fetch(`http://127.0.0.1:${this.port}/json/list`, { signal: AbortSignal.timeout(1500) })).json(); } catch { if (this.state.n) this.log('Brücke V3: TradingView nicht (mehr) erreichbar'); this.state.n = 0; return; }
    let n = 0; for (const p of L.filter(x => x.type === 'page' && /tradingview\.com\/chart/.test(x.url || '') && x.webSocketDebuggerUrl)) {
      const S = await evalIn(p.webSocketDebuggerUrl, js({})).catch(() => []), W = {}; for (const s of S) { if (s.err) { this.state.err = s.err; continue; } n++; const q = sel3(s.v); if (!q) continue; const o = this.levels(q); if (!o) continue; const x = text3(q, o); if (!same(s.txt, x)) W[s.id] = x; }
      if (Object.keys(W).length) await evalIn(p.webSocketDebuggerUrl, js(W)); }
    if (n !== this.state.n) this.log(`Brücke V3: ${n} Indikator(en) mit wählbaren Leveln verbunden`); this.state = { n, t: Date.now(), err: null };
  }
}
