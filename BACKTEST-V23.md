# Backtest V23 – Backtest-Labor und Bitcoin-Dominanz (Stand 30.10.2026)

Ergänzt [BACKTEST-V21.md](BACKTEST-V21.md) und [BACKTEST-V22.md](BACKTEST-V22.md). Jeder Wert ist **gegen Zufall** gerechnet: zufällige Einstiege mit derselben Long/Short-Mischung und denselben Ausstiegsregeln. t-Werte erst ab ±2 verlässlich. Ohne Gebühren. Keine Anlageberatung.

## 1 · Backtest-Labor: alle Signale, BTCUSDT Tageskerzen 17.08.2017 – 28.10.2026

Einstellung: 24 Kerzen halten, Ausstieg nach Zeit, Richtung wie Signal. Im Labor jederzeit mit „Alle Signale testen“ neu zu rechnen.

| Signal | Fälle | Vorteil je Trade | t |
|---|---:|---:|---:|
| Ausbruch + Volumen-Spitze | 26 | +6,1 % | 1,74 (zu wenige Fälle) |
| Extreme Angst/Gier + Sweep | 14 | +6,0 % | 1,61 (zu wenige Fälle) |
| **Ausbruch 30 + Retest** | 121 | **+5,7 %** | **2,50** |
| **Ausbruch 30-Kerzen-Hoch/-Tief** | 273 | **+5,1 %** | **3,76** |
| Volumen-Spitze ≥ 3× | 43 | +4,7 % | 1,73 |
| **Break of Structure** | 241 | **+3,4 %** | **2,56** |
| Monatshoch/-tief gebrochen | 87 | +2,9 % | 1,33 |
| Fear & Greed betritt Extremzone | 19 | +2,1 % | 0,91 |
| **Impuls (mitgehen)** | 580 | **+1,8 %** | **2,19** |
| Wochenhoch/-tief gebrochen | 340 | +1,7 % | 1,40 |
| 6/21 SMA + U-Turn + CCI | 105 | +1,2 % | 0,63 |
| Bruch + Retest („Trampolin wird Wand“) | 113 | +0,4 % | 0,21 |
| 11/55 EMA | 610 | +0,3 % | 0,34 |
| UT Bot | 358 | +0,1 % | 0,09 |
| FVG halb gefüllt + Abpraller | 251 | −0,1 % | −0,06 |
| Stochastik + U-Turn + Divergenz (VrilyaSS) | 1018 | −0,5 % | −0,72 |
| Supertrend | 80 | −0,6 % | −0,22 |
| Trendlinie 3. Berührung | 223 | −0,7 % | −0,52 |
| Trendlinien-Bruch | 201 | −0,8 % | −0,53 |
| Stochastik U-Turn Extremzone + EMA 200 | 48 | −1,6 % | −0,74 |
| Fehlausbruch | 103 | −2,3 % | −1,25 |
| **Sweep (Docht holt Liquidität, Schluss zurück)** | 355 | **−3,8 %** | **−3,86** |
| Divergenz + BOS | 12 | −4,5 % | −1,38 |

- **Mit dem Trend gewinnt:** Ausbrüche, BOS und Impuls hatten einen echten Vorteil.
- **Bruch + Retest und Fehlausbruch:** an Swing-Levels kein Vorteil.
- **Sweep gegen die Bewegung:** deutlich schlechter als Zufall. Auf Tageskerzen lief der Kurs nach dem Sweep eher weiter. Umgekehrt wäre es ein Vorteil.
- Überlappende Trades machen t etwas zu optimistisch.

## 2 · Bitcoin-Dominanz und Altcoins (01.01.2018 – 28.10.2026)

Näherung für die Dominanz: gleich gewichteter Korb aus 20 Altcoins gegen BTC (Binance-Tageskerzen). Steigt der Korb, fällt die Dominanz. Gemessen werden die 30 Tage danach.

| Phase / Signal | Tage | Alts gegen BTC | BTC | Alts in $ | Alts besser | t |
|---|---:|---:|---:|---:|---:|---:|
| Bitcoin-Saison (BTC ↑, Dominanz ↑) | 973 | +1,1 % | +9,7 % | +11,0 % | 43 % | 0,62 |
| Altcoin-Saison (BTC ↑, Dominanz ↓) | 714 | +0,3 % | +1,5 % | +1,7 % | 46 % | 0,33 |
| Flucht in Bitcoin (BTC ↓, Dominanz ↑) | 913 | −2,8 % | +2,2 % | −0,5 % | 33 % | −0,89 |
| Altcoins halten sich (BTC ↓, Dominanz ↓) | 503 | −3,3 % | +0,4 % | −2,6 % | 34 % | −0,81 |
| Korb auf 90-Tage-Hoch (Dominanz-Tief) | 19 | +4,0 % | −1,1 % | +3,0 % | 47 % | 0,28 |
| Korb auf 90-Tage-Tief (Dominanz-Hoch) | 41 | −1,5 % | +7,8 % | +6,1 % | 39 % | −0,06 |
| Alle Tage | 3.103 | −0,9 % | +4,1 % | +3,3 % | 39 % | – |

**Ergebnis:** „Dominanz fällt → Altcoins steigen“ hat sich für die nächsten 30 Tage nicht verlässlich bestätigt (alle |t| < 1). Altcoins in $ stiegen vor allem, wenn Bitcoin selbst stieg. Der Korb verlor über die ganze Zeit rund 89 % gegen BTC.

Der Korb enthält nur heute noch handelbare Altcoins und kann Altcoins dadurch etwas zu gut aussehen lassen. t-Werte über unabhängige 30-Tage-Fenster.

**Lernt mit:**
- Das PC-Programm schreibt ab 30.10.2026 stündlich die echte Dominanz mit (`data/btcdom.json`).
- Ab 30 Tagen eigener Aufzeichnung ersetzt die echte Dominanz die Näherung.
- Der Backtest wird alle 12 Std. neu gerechnet.
- Der Mitlauf (`state.domTrack`) prüft jede Tages-Einschätzung nach 30 Tagen.
