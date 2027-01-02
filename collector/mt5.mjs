// V30: Verbindung zu MetaTrader 5 (Indikator „VrilyaSS Liquidation Levels MT5“) über den gemeinsamen Ordner Common\Files – ohne Freigabe in MetaTrader.
// Der Indikator schreibt VLL-W-<id>.json (welche Level er braucht), das Programm antwortet mit VLL-A-<id>.txt (Format FG4, wie bei TradingView).
// Dazu hält es VLL-BTC-H1.csv (Stundenkerzen und Open Interest von Binance) aktuell, damit der Indikator auch ohne Programm rechnen kann. Nichts wird gehandelt.
// Indikator V2 („Historie“: true): dazu VLL-H-<id>.txt = Kerze und Level jeder vollen Stunde, damit seine Regel „Level zu Level“ mit genau den gezeigten Leveln rechnet, und „Freie Mischung“.
import fs from 'fs'; import path from 'path'; import { sel4, text4 } from './tvbridge4.mjs'; import { zeile } from './mt5hist.mjs';
const H = 3600e3, API = 'https://fapi.binance.com', J = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('Binance ' + r.status); return r.json(); };
export class Mt5Bridge {
  constructor({ log, levels, misch, verlauf, bild, dir = path.join(process.env.APPDATA || '', 'MetaQuotes', 'Terminal', 'Common', 'Files') }) { Object.assign(this, { log, levels, misch, verlauf, bild, dir }); this.bildT = new Map(); this.state = { n: 0, t: 0, err: null }; this.old = new Map(); this.hist = new Map(); this.csvT = 0; }
  start() { if (!process.env.APPDATA || !fs.existsSync(this.dir)) return; const run = async () => { try { await this.tick(); } catch (e) { this.state.err = e.message; } if (Date.now() - this.csvT > 3e5) { this.csvT = Date.now(); await this.daten().catch(e => { this.state.err = e.message; }); } setTimeout(run, 3000); }; run(); }
  async tick() {
    const now = Date.now(); let n = 0;
    for (const f of fs.readdirSync(this.dir)) { const m = /^VLL-W-([0-9A-F]{8})\.json$/.exec(f); if (!m) continue; const p = path.join(this.dir, f), A = path.join(this.dir, `VLL-A-${m[1]}.txt`), Hf = path.join(this.dir, `VLL-H-${m[1]}.txt`), age = now - fs.statSync(p).mtimeMs;
      if (age > 7 * 864e5) { fs.rmSync(p, { force: true }); fs.rmSync(A, { force: true }); fs.rmSync(Hf, { force: true }); fs.rmSync(path.join(this.dir, `VLL-B-${m[1]}.bin`), { force: true }); this.hist.delete(m[1]); continue; } if (age > 3e5) continue;   // Indikator ist zu
      let v; try { v = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; } const q = this.wahl(v); if (+v.Bild > 0) { const z = path.join(this.dir, `VLL-B-${m[1]}.bin`); if (q && this.bild && (now - (this.bildT.get(m[1]) || 0) > 60e3 || !fs.existsSync(z))) { const b = this.bild(q, Math.min(5256000, +v.Bild)); if (b && this.ab(z, b)) this.bildT.set(m[1], now); } n++; continue; }   // heatBild: Vorschaubild für V8
      const o = q && (q.src === 'F' ? await this.misch?.(q) : this.levels(q)); if (!o) continue; n++; const x = text4(q.src === 'F' ? { ...q, src: 'T' } : q, o);
      if (v.Historie && this.verlauf) await this.verlaufSchreiben(m[1], q, Math.max(200, Math.min(6000, +v.Stunden || 3000)), Hf);
      if (this.old.get(m[1]) === x && fs.existsSync(A)) continue; if (this.ab(A, x)) this.old.set(m[1], x); }
    if (n !== this.state.n) this.log(`MetaTrader 5: ${n} Auswahl(en) verbunden`); this.state = { ...this.state, n, t: now };
  }
  ab(f, x) { fs.writeFileSync(f + '.neu', x); try { fs.renameSync(f + '.neu', f); return true; } catch { fs.rmSync(f + '.neu', { force: true }); return false; } }   // gerade offen: nächste Runde
  // „Freie Mischung“ kennt nur MT5 V2: gleiche Auswahl wie Heatmap, dazu die Börsen
  wahl(v) { const F = String(v['Level von'] || '').startsWith('Freie'), q = sel4(F ? { ...v, 'Level von': 'Liquidation Heatmap' } : v); return F && q ? { ...q, src: 'F', key: 'F|' + sel4({ ...v, 'Level von': 'Ticker', 'Ticker-Auswahl': '' }).key.split('|')[1] + q.key.slice(1) } : q; }
  async verlaufSchreiben(id, q, std, f) {
    const voll = Math.floor(Date.now() / H) * 3600 - 3600, ab = voll - std * 3600; let h = this.hist.get(id); if (!h || h.key !== q.key || h.std !== std) h = { key: q.key, std, rows: [], gut: false }; const neu = q.src === 'F' || !h.rows.length, letzt = h.rows.at(-1)?.[0] || 0;
    if (letzt < voll && Date.now() - (h.t || 0) > 9000) { h.t = Date.now(); const r = await this.verlauf(q, neu ? ab : letzt); if (r?.length && r.at(-1)[0] > letzt) { h.rows = (neu ? r : h.rows.concat(r)).filter(x => x[0] > ab); h.gut = false; } }
    if (h.rows.length && (!h.gut || !fs.existsSync(f))) h.gut = this.ab(f, ['VH2', q.key, h.rows.at(-1)[0], h.rows.length].join(';') + '\n' + h.rows.map(zeile).join('\n')); this.hist.set(id, h);
  }
  last(f) { if (!fs.existsSync(f)) return 0; const L = fs.readFileSync(f, 'utf8').trim().split(/\r?\n/); return (+L.at(-1).split(';')[0] || 0) * 1000; }
  async daten() {
    const f = path.join(this.dir, 'VLL-BTC-H1.csv'), end = Math.floor(Date.now() / H) * H; const alt = end - 29 * 24 * H; let t = (this.last(f) || alt) + H;   // Open Interest gibt es nur 30 Tage zurück, ältere Stunden nur mit Kerze (0)
    while (t < end) { const b = Math.min(t + 489 * H, end - H), k = await J(`${API}/fapi/v1/klines?symbol=BTCUSDT&interval=1h&limit=500&startTime=${t}&endTime=${b}`), von = Math.max(t + H, alt), o = new Map(von > b + H ? [] : (await J(`${API}/futures/data/openInterestHist?symbol=BTCUSDT&period=1h&limit=500&startTime=${von}&endTime=${b + H}`)).map(x => [+x.timestamp, +x.sumOpenInterest]));
      let s = '', z = 0; for (const r of k) { if (r[0] < t || r[0] > b) continue; const oi = o.get(r[0] + H) || 0; if (!oi && end - r[0] < 3 * H) break; s += [r[0] / 1000, (+r[2]).toFixed(2), (+r[3]).toFixed(2), (+r[4]).toFixed(2), oi.toFixed(3)].join(';') + '\r\n'; z = r[0]; }
      if (!s || this.last(f) >= t) return; fs.appendFileSync(f, s); t = z + H; }
  }
}
