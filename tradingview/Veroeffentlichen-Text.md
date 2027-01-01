# V4 – veröffentlicht am 01.01.2027 (öffentlich, Open Source)

https://www.tradingview.com/script/7CIHjJG0/

Private Kopie (Test davor): https://www.tradingview.com/script/yb6u9m6A/
Kategorien: Pivotpunkte und Levels, Sentiment. Text: Beschreibung-V4-en.txt

# V2 – veröffentlicht am 30.12.2026 (öffentlich, Open Source)

https://www.tradingview.com/script/bUS6i4LR/

Titel: VrilyaSS Liquidation Levels V2
Kategorien: Pivotpunkte und Levels, Sentiment

## Text

[b]What it does[/b]
This indicator estimates where leveraged Bitcoin positions could be liquidated and draws those prices as boxes to the right of the current candle. Orange boxes are above price (short liquidations), purple boxes are below price (long liquidations). A stronger colour means a larger estimated amount. When price touches a level, its box disappears.

[b]How it works[/b]
The script reads the open interest of the Binance BTCUSDT perpetual. When open interest rises, it assumes that new long and short positions were opened in equal parts at the average price (HLC3) of that candle, and it projects their liquidation prices for 5x, 10x, 25x, 50x and 100x leverage. When open interest falls, all stored amounts shrink by the same percentage. Stored amounts also fade with a half-life of 14 days. The amounts are collected in price steps of 0.25 %. Local peaks with at least 20 % of the strongest amount become levels, and they are at least 0.8 % apart.

[b]What is different[/b]
The levels are not taken from swing highs and lows or from volume. They come from changes in open interest, they shrink when positions are closed, and only levels that price has not reached yet are shown.

[b]Signal[/b]
1. Price takes the nearest level.
2. Price then moves back by a set percentage (default 1 %) and the candle closes. If price closes 1 % beyond the level or 24 hours pass, there is no signal.
3. The script shows an entry, a stop behind the next level on the same side, and up to four targets (TP1 to TP4) at the levels on the other side.
Alerts: create an alert and choose "Any alert() function call".

[b]How to use it[/b]
Open a Bitcoin perpetual chart, for example BINANCE:BTCUSDT.P, on a standard candle chart. The table at the top right shows the nearest levels, the middle between them and the current signal. The text field "Level-Text" is optional and can stay empty. It accepts your own levels in a fixed text format; without it the script calculates everything itself.

[b]Limits[/b]
- These are estimates from open interest, not exchange data. Real entry prices, leverage and margin are not public.
- The result depends on the timeframe and on how many candles are loaded, so levels differ between timeframes.
- The boxes show only the current state. Past boxes are not kept on the chart.
- It is made for Bitcoin. On other coins the default open interest source does not fit.
- In my own offline test of this signal rule on Bitcoin (August 2020 to December 2026, hourly candles, 0.1 % costs, 1,709 signals) there was no edge: about -0.08 R per trade. Use it to see possible liquidity areas, not as a trading system. This is not financial advice.

[b]English translation of the German texts[/b]
Group "Quelle" (Source)
- Level-Text = your own levels as text (optional)
- Quelle = source: Automatisch (automatic), Nur Programm (only the text field), Nur eigene Rechnung (only the built-in calculation)
- Text gilt höchstens (Stunden) = text is valid for at most (hours)
- Open Interest (eigene Rechnung) = open interest symbol for the built-in calculation
- Eigene Rechnung: Kerzen zurück = built-in calculation: candles back
Group "Signal"
- Reaktion ab % = reaction from %
- Durchbruch ab % = breakout from %
- Stop-Puffer hinter dem Level % = stop buffer behind the level %
- Reaktion innerhalb von (Stunden) = reaction within (hours)
- Frühere Signale der eigenen Rechnung zeigen = show past signals
Group "Anzeige" (Display)
- Level je Seite = levels per side
- Länge nach rechts (Kerzen) = length to the right (candles)
- Boxen endlos nach rechts = extend boxes to the right without end
- Durchlaufene Level ausblenden = hide levels that price has reached
- Nur Level bis % Abstand = only levels up to % distance
- Dicke der Boxen % = thickness of the boxes %
- Menge in Mio. $ zeigen = show amount in million $
- Einstieg, Stop und Ziele zeigen = show entry, stop and targets
- Tabelle zeigen = show table
- Level oben (Shorts) / Level unten (Longs) = colour of levels above (shorts) / below (longs)
Table and labels
- eigene Rechnung (OI) = built-in calculation, Level darüber / darunter = level above / below, Mitte = middle, Einstieg = entry, Nächstes Ziel = next target, keins = none, Level geholt, warte = level taken, waiting, Rückrechnung: kein Vorteil = backtest: no edge, Mio. / Mrd. = million / billion
Alerts
- Level geholt, Reaktion = level taken, reaction; Stop erreicht = stop reached; TP erreicht = target reached

[b]Deutsch[/b]
Der Indikator schätzt aus dem Open Interest, bei welchen Preisen gehebelte Bitcoin-Positionen liquidiert würden, und zeichnet diese Preise als Boxen rechts von der aktuellen Kerze. Berührt der Kurs ein Level, verschwindet es. Die Werte sind Schätzungen, keine Börsendaten. Im eigenen Test (08.2020 bis 12.2026) hatte das Signal keinen Vorteil. Keine Anlageberatung.
