# Text und Schritte zum Veröffentlichen (TradingView)

**Wo liegt der Indikator?** In TradingView: *Indikatoren → Meine Skripte* → „VrilyaSS Liquidations-Level V2“ (privat gespeichert, V1 bleibt daneben).
Datei: `V28/tradingview/VrilyaSS-Liquidations-Level-V2.pine`

## Schritte
1. Leeres Chart BTCUSDT.P (Binance) öffnen, nur diesen Indikator einblenden.
2. Pine-Editor → Skript öffnen → **Skript veröffentlichen**.
3. **Privat** (nur mit Link sichtbar, später löschbar) oder **Öffentlich** (nach kurzer Zeit nicht mehr änderbar oder löschbar) wählen.
4. Titel und Text unten einfügen, Regeln von TradingView selbst lesen und bestätigen.

## Title
Estimated Liquidation Levels with Signal [VrilyaSS]

## Description (English – für öffentliche Skripte Pflicht)
This indicator estimates where leveraged Bitcoin positions could be liquidated and draws those prices as boxes to the right of the current candle.

**How it works.** When open interest rises, the script assumes new long and short positions at the average price of that candle and projects their liquidation prices for 5x, 10x, 25x, 50x and 100x leverage. When open interest falls, the stored amounts shrink; they also fade with a half-life of 14 days. Every level that price touches is removed. The remaining local peaks are shown as boxes: orange above price (shorts), purple below price (longs). A stronger colour means a larger estimated amount.

**Signal.** When price takes the nearest level and then reacts by a set percentage, the script marks an entry, a stop behind the next level on the same side, and up to four targets at the levels on the other side.

**Settings.** Number of levels per side, box length, thickness, maximum distance, colours, reaction and breakout percentage, stop buffer. The text field "Level-Text" is optional and can hold your own levels; without it the script calculates everything itself.

**Limits.** These are estimates from open interest, not exchange data. In my own test on Bitcoin from 08/2020 to 12/2026 the signal had no edge (about -0.08 R per trade). Use it to see possible liquidity areas, not as a trading system. Bitcoin perpetuals only. Not financial advice.

## Beschreibung (Deutsch, darunter einfügen)
Der Indikator schätzt aus dem Open Interest, bei welchen Preisen gehebelte Bitcoin-Positionen liquidiert würden, und zeichnet diese Preise als Boxen rechts von der aktuellen Kerze. Berührt der Kurs ein Level, verschwindet es. Die Werte sind Schätzungen, keine Börsendaten. Im eigenen Test (08.2020–12.2026) hatte das Signal keinen Vorteil. Keine Anlageberatung.
