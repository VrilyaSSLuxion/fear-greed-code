// V30: Verbindung zu MetaTrader 5 (Indikator „VrilyaSS Liquidation Levels MT5“) über den gemeinsamen Ordner Common\Files – ohne Freigabe in MetaTrader.
// Der Indikator schreibt VLL-W-<id>.json (welche Level er braucht), das Programm antwortet mit VLL-A-<id>.txt (Format FG4, wie bei TradingView).
// Dazu hält es VLL-BTC-H1.csv (Stundenkerzen und Open Interest von Binance) aktuell, damit der Indikator auch ohne Programm rechnen kann. Nichts wird gehandelt.
import fs from 'fs'; import path from 'path'; import { sel4, text4 } from './tvbridge4.mjs';
const H = 3600e3, API = 'https://fapi.binance.com', J = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('Binance ' + r.status); return r.json(); };
export class Mt5Bridge {
  constructor({ log, levels, dir = path.join(process.env.APPDATA || '', 'MetaQuotes', 'Terminal', 'Common', 'Files') }) { Object.assign(this, { log, levels, dir }); this.state = { n: 0, t: 0, err: null }; this.old = new Map(); this.csvT = 0; }
  start() { if (!process.env.APPDATA || !fs.existsSync(this.dir)) return; const run = async () => { try { this.tick(); } catch (e) { this.state.err = e.message; } if (Date.now() - this.csvT > 3e5) { this.csvT = Date.now(); await this.daten().catch(e => { this.state.err = e.message; }); } setTimeout(run, 3000); }; run(); }
  tick() {
    const now = Date.now(); let n = 0;
    for (const f of fs.readdirSync(this.dir)) { const m = /^VLL-W-([0-9A-F]{8})\.json$/.exec(f); if (!m) continue; const p = path.join(this.dir, f), A = path.join(this.dir, `VLL-A-${m[1]}.txt`), age = now - fs.statSync(p).mtimeMs;
      if (age > 7 * 864e5) { fs.rmSync(p, { force: true }); fs.rmSync(A, { force: true }); continue; } if (age > 3e5) continue;   // Indikator ist zu
      let v; try { v = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; } const q = sel4(v), o = q && this.levels(q); if (!o) continue; n++; const x = text4(q, o); if (this.old.get(m[1]) === x && fs.existsSync(A)) continue;
      fs.writeFileSync(A + '.neu', x); try { fs.renameSync(A + '.neu', A); this.old.set(m[1], x); } catch { fs.rmSync(A + '.neu', { force: true }); } }   // gerade offen: nächste Runde
    if (n !== this.state.n) this.log(`MetaTrader 5: ${n} Auswahl(en) verbunden`); this.state = { ...this.state, n, t: now };
  }
  last(f) { if (!fs.existsSync(f)) return 0; const L = fs.readFileSync(f, 'utf8').trim().split(/\r?\n/); return (+L.at(-1).split(';')[0] || 0) * 1000; }
  async daten() {
    const f = path.join(this.dir, 'VLL-BTC-H1.csv'), end = Math.floor(Date.now() / H) * H; const alt = end - 29 * 24 * H; let t = (this.last(f) || alt) + H;   // Open Interest gibt es nur 30 Tage zurück, ältere Stunden nur mit Kerze (0)
    while (t < end) { const b = Math.min(t + 489 * H, end - H), k = await J(`${API}/fapi/v1/klines?symbol=BTCUSDT&interval=1h&limit=500&startTime=${t}&endTime=${b}`), von = Math.max(t + H, alt), o = new Map(von > b + H ? [] : (await J(`${API}/futures/data/openInterestHist?symbol=BTCUSDT&period=1h&limit=500&startTime=${von}&endTime=${b + H}`)).map(x => [+x.timestamp, +x.sumOpenInterest]));
      let s = '', z = 0; for (const r of k) { if (r[0] < t || r[0] > b) continue; const oi = o.get(r[0] + H) || 0; if (!oi && end - r[0] < 3 * H) break; s += [r[0] / 1000, (+r[2]).toFixed(2), (+r[3]).toFixed(2), (+r[4]).toFixed(2), oi.toFixed(3)].join(';') + '\r\n'; z = r[0]; }
      if (!s || this.last(f) >= t) return; fs.appendFileSync(f, s); t = z + H; }
  }
}
