// V23: Bitcoin-Dominanz und Altcoin-Rotation
// - stündliche Aufzeichnung der echten Dominanz (CoinGecko /global, Ersatz CoinLore) – die eigene Historie wächst mit der Zeit
// - Näherung für die lange Historie: Altcoin-Korb gegen Bitcoin (Binance-Tageskerzen ab 2018, gleich gewichtet).
//   Steigt der Korb gegen BTC, fällt die BTC-Dominanz (Stablecoins sind darin nicht enthalten).
// - Phasen (BTC-Trend × Dominanz-Trend) und Rotations-Signale mit Backtest gegen den Durchschnitt aller Tage, Mitlauf der eigenen Einschätzungen
const BASKET = ['ETH', 'BNB', 'XRP', 'ADA', 'LTC', 'LINK', 'TRX', 'XLM', 'DOGE', 'SOL', 'DOT', 'AVAX', 'ATOM', 'ETC', 'BCH', 'NEO', 'VET', 'XTZ', 'ALGO', 'NEAR'];
const START = Date.UTC(2018, 0, 1), DAY = 864e5, H = 30, H7 = 7;
const getJ = async (url, ms = 15000) => { const ac = new AbortController(), to = setTimeout(() => ac.abort(), ms); try { const r = await fetch(url, { signal: ac.signal, headers: { 'user-agent': 'vrilyass-fear-greed' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(to); } };

// echte Dominanz jetzt (Prozent): BTC, ETH, USDT, USDC und Gesamt-Marktwert
export async function domRecord() {
  try { const j = (await getJ('https://api.coingecko.com/api/v3/global')).data, m = j.market_cap_percentage || {};
    return { t: Date.now(), btc: +m.btc, eth: +m.eth, usdt: +m.usdt || 0, usdc: +m.usdc || 0, tot: +j.total_market_cap?.usd || null, src: 'CoinGecko' }; }
  catch { const j = (await getJ('https://api.coinlore.net/api/global/'))[0]; return { t: Date.now(), btc: +j.btc_d, eth: +j.eth_d, usdt: 0, usdc: 0, tot: +j.total_mcap || null, src: 'CoinLore' }; }
}

// Tagesschlusskurse von Binance (zwischengespeichert, nur Neues nachladen)
async function closes(sym, have) {
  const out = have ? [...have] : []; let from = out.length ? out.at(-1)[0] + DAY : START;
  for (let p = 0; p < 4 && from < Date.now() - DAY; p++) {
    const k = await getJ(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=1d&startTime=${from}&limit=1000`);
    if (!Array.isArray(k) || !k.length) break;
    for (const r of k) if (+r[6] < Date.now()) out.push([+r[0], +r[4]]);   // nur abgeschlossene Tage
    from = +k.at(-1)[0] + DAY; if (k.length < 1000) break;
  }
  return out;
}

const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const sdev = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
// Statistik einer Gruppe von Tagen gegen den Durchschnitt aller Tage; t mit unabhängigen 30-Tage-Fenstern (überlappende Tage zählen nicht mehrfach)
function grp(idx, F, base) {
  const a = idx.map(i => F.ab[i]), b = idx.map(i => F.btc[i]), u = idx.map(i => F.au[i]), a7 = idx.map(i => F.ab7[i]), n = a.length; if (!n) return { n: 0 };
  const neff = Math.max(1, n / H), d = mean(a) - base, sd = sdev(a);
  return { n, ab: mean(a) * 100, ab7: mean(a7) * 100, btc: mean(b) * 100, au: mean(u) * 100, win: a.filter(x => x > 0).length / n * 100, edge: d * 100, t: sd ? d / (sd / Math.sqrt(neff)) : 0 };
}

export async function domBacktest(cache = {}) {
  const t0 = Date.now(), KL = { ...(cache.kl || {}) }, used = [];
  KL.BTCUSDT = await closes('BTCUSDT', KL.BTCUSDT);
  for (const c of BASKET) { try { KL[c + 'BTC'] = await closes(c + 'BTC', KL[c + 'BTC']); if (KL[c + 'BTC'].length > 60) used.push(c); } catch { } }
  const days = KL.BTCUSDT.map(r => r[0]), N = days.length, pos = new Map(days.map((d, i) => [d, i])), btc = KL.BTCUSDT.map(r => r[1]);
  // Altcoin-Korb gegen BTC: Tagesrendite = Mittel der log-Renditen aller Paare, die an beiden Tagen handelbar waren
  const sum = new Float64Array(N), cnt = new Uint16Array(N);
  for (const c of used) { const S = KL[c + 'BTC']; for (let k = 1; k < S.length; k++) { const i = pos.get(S[k][0]); if (i == null || S[k - 1][0] !== S[k][0] - DAY || !(S[k][1] > 0 && S[k - 1][1] > 0)) continue; sum[i] += Math.log(S[k][1] / S[k - 1][1]); cnt[i]++; } }
  const alt = new Array(N); alt[0] = 100; for (let i = 1; i < N; i++) alt[i] = alt[i - 1] * Math.exp(cnt[i] >= 3 ? sum[i] / cnt[i] : 0);
  const ch = (A, i, h) => i >= h ? A[i] / A[i - h] - 1 : null;
  // Vorwärts-Renditen: Alts gegen BTC, BTC in $, Alts in $
  const F = { ab: [], ab7: [], btc: [], au: [] };
  for (let i = 0; i < N; i++) { if (i + H >= N) break; F.ab[i] = alt[i + H] / alt[i] - 1; F.ab7[i] = alt[i + H7] / alt[i] - 1; F.btc[i] = btc[i + H] / btc[i] - 1; F.au[i] = (alt[i + H] * btc[i + H]) / (alt[i] * btc[i]) - 1; }
  const valid = []; for (let i = 90; i < N - H; i++) if (ch(btc, i, H) != null) valid.push(i);
  const base = mean(valid.map(i => F.ab[i])), all = grp(valid, F, base);
  // Phasen: BTC-Trend 30 T × Dominanz-Trend 30 T (Dominanz fällt = Korb steigt gegen BTC)
  const phaseOf = i => { const bu = ch(btc, i, H) > 0, dd = ch(alt, i, H) > 0; return bu ? (dd ? 'alt' : 'btc') : (dd ? 'hold' : 'flight'); };
  const P = { btc: [], alt: [], flight: [], hold: [] }; for (const i of valid) P[phaseOf(i)].push(i);
  const phases = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, grp(v, F, base)]));
  // Signale: Korb schließt über dem 90-Tage-Hoch (= Dominanz auf 90-Tage-Tief → Rotation in Alts beginnt) bzw. unter dem 90-Tage-Tief; 30 Tage Sperre
  const ev = (up) => { const out = []; let last = -1e9; for (let i = 91; i < N; i++) { let hi = -Infinity, lo = Infinity; for (let k = i - 90; k < i; k++) { if (alt[k] > hi) hi = alt[k]; if (alt[k] < lo) lo = alt[k]; }
    if ((up ? alt[i] > hi : alt[i] < lo) && i - last >= H) { out.push(i); last = i; } } return out; };
  const EU = ev(true), ED = ev(false), sig = { rot: grp(EU.filter(i => i < N - H), F, base), flt: grp(ED.filter(i => i < N - H), F, base) };
  const L = N - 1, last = (E) => E.length ? days[E.at(-1)] : null;
  const now = { t: days[L], alt7: ch(alt, L, 7) * 100, alt30: ch(alt, L, H) * 100, btc30: ch(btc, L, H) * 100, phase: phaseOf(L), eth: KL.ETHBTC?.at(-1)?.[1] ?? null, eth30: KL.ETHBTC?.length > 31 ? (KL.ETHBTC.at(-1)[1] / KL.ETHBTC.at(-31)[1] - 1) * 100 : null,
    hi90: Math.max(...alt.slice(L - 90, L)), lo90: Math.min(...alt.slice(L - 90, L)), idx: alt[L], lastRot: last(EU), lastFlt: last(ED) };
  const ser = []; for (let i = Math.max(0, N - 400); i < N; i++) ser.push([days[i], +alt[i].toFixed(3), Math.round(btc[i])]);
  return { updated: Date.now(), ms: Date.now() - t0, from: days[0], to: days[L], basket: used, all, phases, sig, now, ser, kl: KL };
}

// Mitlauf: einmal je Tag die Einschätzung (Phase, Korb-Stand) merken und nach 30 Tagen auswerten (Alts besser als BTC?)
export function domTrack(list, bt) {
  if (!bt?.now) return null; const L = list, now = Date.now(), day = Math.floor(now / DAY) * DAY, idx = bt.now.idx, ser = bt.ser || [];
  for (const x of L) if (!x.res && now - x.t >= H * DAY) { const p = ser.find(s => s[0] >= x.t + H * DAY); if (p) { x.res = p[1] / x.idx - 1 > 0 ? 'alt' : 'btc'; x.r = +((p[1] / x.idx - 1) * 100).toFixed(2); } }
  if (!L.length || L.at(-1).t < day) { L.push({ t: day, phase: bt.now.phase, idx, pred: (bt.phases?.[bt.now.phase]?.ab ?? 0) > 0 ? 'alt' : 'btc' }); if (L.length > 800) L.splice(0, L.length - 800); }
  const done = L.filter(x => x.res), ok = done.filter(x => x.pred === x.res);
  return { since: L[0]?.t || null, n: done.length, alt: done.filter(x => x.res === 'alt').length, ok: ok.length, open: L.length - done.length };
}
