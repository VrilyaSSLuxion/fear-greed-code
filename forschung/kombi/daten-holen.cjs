// Holt die Daten für die Kombi-Suche in diesen Ordner (öffentliche Börsen-Daten; nicht im Repo, weil sie jederzeit neu holbar sind).
// Aufruf im Ordner V25:  node forschung/kombi/daten-holen.cjs   (das Programm muss einmal gelaufen sein: data/longhist.json, www/fear-greed/data/*.json)
const fs = require('fs'), P = __dirname + '/', V = __dirname + '/../../';
(async () => {
  const UA = { headers: { 'user-agent': 'fear-greed-dashboard' } };
  const out = []; let start = Date.UTC(2019, 8, 10);
  for (let i = 0; i < 12; i++) { const d = await (await fetch('https://fapi.binance.com/fapi/v1/fundingRate?symbol=BTCUSDT&startTime=' + start + '&limit=1000', UA)).json(); out.push(...d.map(x => [x.fundingTime, +x.fundingRate * 100])); if (d.length < 1000) break; start = d.at(-1).fundingTime + 1; }
  const m = {}; for (const [t, v] of out) (m[new Date(t).toISOString().slice(0, 10)] ||= []).push(v);
  fs.writeFileSync(P + 'funding.json', JSON.stringify(Object.fromEntries(Object.entries(m).map(([k, a]) => [k, a.reduce((p, q) => p + q, 0) / a.length]))));
  const K = []; let s = Date.UTC(2017, 7, 17);
  for (let i = 0; i < 5; i++) { const d = await (await fetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1d&startTime=' + s + '&limit=1000', UA)).json(); K.push(...d.map(x => [new Date(x[0]).toISOString().slice(0, 10), +x[1], +x[2], +x[3], +x[4], +x[5]])); if (d.length < 1000) break; s = d.at(-1)[0] + 864e5; }
  fs.writeFileSync(P + 'klines.json', JSON.stringify(K));
  const a = await (await fetch('https://api.alternative.me/fng/?limit=0', UA)).json();
  fs.writeFileSync(P + 'alt.json', JSON.stringify(Object.fromEntries(a.data.map(x => [new Date(x.timestamp * 1000).toISOString().slice(0, 10), +x.value]))));
  const lh = JSON.parse(fs.readFileSync(V + 'data/longhist.json', 'utf8')), oi = {}; for (const [t, v] of lh.oi) oi[new Date(t).toISOString().slice(0, 10)] = v;   // Bybit-OI (BTC), letzter Stundenwert je Tag
  fs.writeFileSync(P + 'oi.json', JSON.stringify(oi));
  fs.copyFileSync(V + 'www/fear-greed/data/history.json', P + 'history.json'); fs.copyFileSync(V + 'www/fear-greed/data/orig.json', P + 'orig.json');
  console.log('fertig: funding, klines, alt, oi, history, orig');
})();
