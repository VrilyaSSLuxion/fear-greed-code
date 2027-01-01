// V27: TradingView-Brücke. Schreibt die Level des Programms in das Textfeld des Indikators „VrilyaSS Liquidations-Level“,
// sobald TradingView Desktop mit Fernsteuerung (Port 9222, nur dieser PC) läuft. Es wird nur dieser eine Indikator angefasst,
// nichts gehandelt und nichts anderes am Chart geändert.
const NAME = 'VrilyaSS Liquidations-Level';
const js = txt => `(() => { const api = window.TradingViewApi; if (!api) return { charts: 0, n: 0 }; const out = { charts: 0, n: 0, err: null }, list = [];
  try { const c = typeof api.chartsCount === 'function' ? api.chartsCount() : 0; for (let i = 0; i < c; i++) list.push(api.chart(i)); } catch (e) { }
  if (!list.length) try { list.push(api._activeChartWidgetWV.value()); } catch (e) { }
  for (const ch of list) { out.charts++; let S = []; try { S = ch.getAllStudies(); } catch (e) { } for (const s of S) { if (!String(s.name || '').includes(${JSON.stringify(NAME)})) continue;
    try { const st = ch.getStudyById(s.id), v = st.getInputValues(), f = v.find(x => typeof x.value === 'string' && (x.value === '' || x.value.startsWith('FG1;')) && x.id !== 'text') || v.find(x => x.id === 'in_0'); if (!f) { out.err = 'Textfeld fehlt'; continue; } if (f.value !== ${JSON.stringify(txt)}) st.setInputValues([{ id: f.id, value: ${JSON.stringify(txt)} }]); out.n++; } catch (e) { out.err = String(e.message || e); } } }
  return out; })()`;
function evalIn(url, expression) { return new Promise((res, rej) => { const ws = new WebSocket(url), t = setTimeout(() => { try { ws.close(); } catch { } rej(new Error('keine Antwort')); }, 8000);
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
  ws.onmessage = m => { const j = JSON.parse(m.data); if (j.id !== 1) return; clearTimeout(t); try { ws.close(); } catch { } j.result?.exceptionDetails ? rej(new Error(j.result.exceptionDetails.text)) : res(j.result?.result?.value); }; ws.onerror = () => { clearTimeout(t); rej(new Error('Verbindung')); }; }); }
export class TvBridge {
  constructor({ log, port = 9222 }) { this.log = log; this.port = port; this.state = { running: false, charts: 0, n: 0, t: 0, err: null }; this.sent = ''; this.sentAt = 0; }
  // Text nur neu schreiben, wenn sich Level oder Signal wirklich ändern (oder alle 10 Minuten, damit das Alter stimmt)
  key(t) { return t.split(';').slice(3).map((x, i) => i < 2 ? x.split(',').map(y => Math.round(+y.split(':')[0] / 50)).join(',') : x).join(';'); }
  async push(txt) {
    let L; try { L = await (await fetch(`http://127.0.0.1:${this.port}/json/list`, { signal: AbortSignal.timeout(1500) })).json(); } catch { if (this.state.running) this.log('TradingView-Brücke: TradingView nicht (mehr) erreichbar'); this.state = { ...this.state, running: false, n: 0 }; this.sent = ''; return this.state; }
    const pages = L.filter(x => x.type === 'page' && /tradingview\.com/.test(x.url || '') && x.webSocketDebuggerUrl), k = this.key(txt), same = k === this.sent && Date.now() - this.sentAt < 10 * 60e3 && this.state.n > 0; if (same) return this.state;
    let n = 0, charts = 0, err = null; for (const p of pages) try { const r = await evalIn(p.webSocketDebuggerUrl, js(txt)); n += r?.n || 0; charts += r?.charts || 0; err = r?.err || err; } catch (e) { err = e.message; }
    if (n !== this.state.n || !this.state.running) this.log(`TradingView-Brücke: ${n} Indikator(en) in ${charts} Chart(s) mit Leveln gefüllt${err ? ' · ' + err : ''}`);
    this.state = { running: true, charts, n, t: Date.now(), err }; if (n) { this.sent = k; this.sentAt = Date.now(); } return this.state;
  }
}
