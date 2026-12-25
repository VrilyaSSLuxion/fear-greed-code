// V28: Kerzen-Speicher für das Backtest-Labor. Holt BTCUSDT-Kerzen einmal bei Binance (Spot), legt sie je Jahr als Datei ab und ergänzt danach nur neue.
// Die Dateien liegen auf der Website (fear-greed/data/candles), der Browser muss Binance nur noch nach den letzten Kerzen fragen.
import fs from 'fs';
import path from 'path';
const TF = { '15m': [9e5, Date.UTC(2024, 0, 1)], '1h': [36e5, Date.UTC(2017, 7, 17)], '4h': [144e5, Date.UTC(2017, 7, 17)], '1d': [864e5, Date.UTC(2017, 7, 17)] };
const yr = t => new Date(t).getUTCFullYear(), sleep = ms => new Promise(r => setTimeout(r, ms)), read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
export class CandleStore {
  constructor({ dir, log }) { this.dir = dir; this.log = log; this.n = 0; }
  async start() { for (;;) { let ok = true; try { await this.run(); } catch (e) { ok = false; this.log('Kerzen-Speicher:', e.message); } await sleep(ok ? 6 * 36e5 : 10 * 60e3); } }
  // je Kerzengröße: letzte Jahresdatei lesen, ab dort bis zur letzten abgeschlossenen Kerze ergänzen
  async run() { fs.mkdirSync(this.dir, { recursive: true }); const idx = { v: 1, src: 'Binance Spot BTCUSDT', tf: {} }; let neu = 0;
    for (const [tf, [ms, from]] of Object.entries(TF)) { const Y = new Map(), has = fs.readdirSync(this.dir).filter(f => f.startsWith(tf + '-')).map(f => +f.slice(tf.length + 1, -5)).sort(); let s = from;
      if (has.length) { const y = has.at(-1), j = read(path.join(this.dir, tf + '-' + y + '.json')); if (j?.r?.length) { Y.set(y, j.r); s = j.t0 + (j.r.at(-1)[0] + 1) * ms; } }
      const dirty = new Set();
      while (s + ms <= Date.now()) { const res = await fetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=' + tf + '&limit=1000&startTime=' + s, { signal: AbortSignal.timeout(20000) }); if (!res.ok) throw new Error('HTTP ' + res.status); const j = await res.json(); if (!j.length) break;
        for (const x of j) { if (+x[6] >= Date.now()) continue; const y = yr(x[0]); if (!Y.has(y)) Y.set(y, []); Y.get(y).push([Math.round((x[0] - Date.UTC(y, 0, 1)) / ms), +x[1], +x[2], +x[3], +x[4], +(+x[5]).toFixed(1)]); dirty.add(y); neu++; }
        s = j.at(-1)[0] + ms; await sleep(120); }
      for (const y of dirty) fs.writeFileSync(path.join(this.dir, tf + '-' + y + '.json'), JSON.stringify({ t0: Date.UTC(y, 0, 1), ms, r: Y.get(y) }));
      const years = [...new Set([...has, ...Y.keys()])].sort(); if (years.length) { const y = years.at(-1), R = Y.get(y); idx.tf[tf] = { y: years, last: Date.UTC(y, 0, 1) + R.at(-1)[0] * ms }; } }
    fs.writeFileSync(path.join(this.dir, 'index.json'), JSON.stringify(idx)); this.n = neu; if (neu > 50) this.log('Kerzen-Speicher: ' + neu + ' neue Kerzen abgelegt'); }
  copy(to) { try { if (fs.existsSync(path.join(this.dir, 'index.json'))) fs.cpSync(this.dir, to, { recursive: true }); } catch (e) { this.log('Kerzen nicht kopiert:', e.message); } }
}
