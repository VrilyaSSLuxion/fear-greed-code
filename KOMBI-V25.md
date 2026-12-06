# Kombi-Index (V25, Testversion) – Bericht vom 06.12.2026

**Ziel:** deine Signale so genau oder genauer machen als das Original (futuresfeargreed.com).

## Was „genau“ hier heißt

- **Wenden:** Hochs und Tiefs des BTC-Tagesschlusses nach Bewegungen ab 20 % (Zickzack).
- **Treffer:** Der Index steht innerhalb von ±7 Tagen um ein Hoch in „Extreme Gier“ (ab 75) bzw. um ein Tief in „Extreme Angst“ (unter 25).
- **Über Zufall:** Trefferquote minus dem Anteil zufälliger Tage, die genauso treffen würden. Mittel aus Hochs und Tiefs, in Prozentpunkten.
  - Damit gewinnt ein Index nicht, nur weil er ständig im Extrem steht.
- **Phasen an Wende:** Anteil der Extrem-Phasen, die an einer passenden Wende liegen.
  - Phasen sind zusammenhängende Tage im Extrem; Lücken bis 3 Tage werden zusammengefasst.
- **Suchziel:** „über Zufall“ + 0,5 × „Phasen an Wende“.

## So wurde gesucht (fair)

1. **Bausteine:** 17 Stück, alle nur mit Daten bis zum jeweiligen Tag.
   - **Kurs:** RSI 14, Supertrend 10/3, Käufer im Plus 20/50/100 Tage, Stochastik 14, Abstand zum 200-Tage-Schnitt (Rang 1 Jahr), Lage in der Jahresspanne, Kurs 30 Tage (Rang 1 Jahr), Bollinger %B.
   - **Futures:** Binance-Funding (Rang 90 / 365 Tage); Open Interest in BTC von Bybit (Rang 30 / 90 Tage, 7-Tage-Veränderung).
   - **Fertige Indizes:** alternative.me und dein Nachbau (Binance, 7-Tage-Mittel).
2. **Mischungen:** alle Kombinationen aus 1 bis 5 Bausteinen mit gleichem Gewicht, jeweils mit 1/3/5 Tagen Glättung und 1 / 1,25 / 1,5 Streckung um 50.
   - Zusammen 84.609 Mischungen.
3. **Bewertung nur mit 10.2020 bis 12.2023** (9 Hochs, 9 Tiefs).
4. **Formel:** Die 10 besten Mischungen wurden zu einer Formel gemittelt; die Gewichte sind der Anteil jedes Bausteins in diesen 10.
   - Dazu ein 5-Tage-Mittel (häufigste Wahl) und Streckung 1,35 (Mittel der 10 = 1,30).
5. **Prüfung ab 01.2024** (7 Hochs, 6 Tiefs), ohne weitere Anpassung.

## Die Formel

| Baustein | Gewicht |
|---|---|
| Open Interest Bybit (BTC, Rang 90 Tage) | 20,5 % |
| alternative.me Fear & Greed | 16 % |
| Supertrend 10/3 | 12 % |
| Kurs 30 Tage (Rang 1 Jahr) | 12 % |
| Dein Nachbau (Binance, 7-Tage-Mittel) | 12 % |
| Käufer im Plus 50 Tage | 6,5 % |
| Käufer im Plus 20 Tage | 4,5 % |
| Abstand zum 200-Tage-Schnitt | 4,5 % |
| Funding Binance (Rang 90 Tage) | 4 % |
| Bollinger %B (20, 2) | 4 % |
| Stochastik 14 | 2 % |
| Käufer im Plus 100 Tage | 2 % |

Danach folgt das 5-Tage-Mittel; der Wert wird mit 50 + (x − 50) · 1,35 gestreckt und auf 0–100 begrenzt.

## Ergebnis

| Index | Hochs | Tiefs | über Zufall | Phasen an Wende | Tage im Extrem |
|---|---|---|---|---|---|
| **Auswahl 10.2020–12.2023** | | | | | |
| Original | 8/9 | 7/9 | +40 | 40 % | 45 % |
| **Kombi** | 8/9 | 7/9 | **+50** | **60 %** | 37 % |
| alternative.me | 5/9 | 6/9 | +30 | 41 % | 35 % |
| Dein Nachbau | 0/9 | 1/9 | −4 | 10 % | 7 % |
| **Prüfung ab 01.2024 (nicht benutzt)** | | | | | |
| Original | 5/7 | 6/6 | +43 | 30 % | 42 % |
| **Kombi** | 5/7 | 6/6 | **+49** | **37 %** | 40 % |
| alternative.me | 4/7 | 4/6 | +31 | 32 % | 30 % |
| Dein Nachbau | 0/7 | 1/6 | +5 | – | 2 % |

**Kontrollen:**
- Die 25 besten Einzel-Mischungen aus der Auswahl erreichen in der Prüfung im Median 60,4 Punkte beim Suchziel (Original 57,6).
- Mittelt man 5, 10, 25 oder 50 der besten, sind es jeweils etwa 69–70.
- Die Kombi-Formel selbst kommt auf 67,9.
- Gleichlauf mit dem Original: Korrelation 0,91, mittlerer Abstand 8,8 Punkte.

## Ehrlich dazu

- Ab 2024 sind es nur 13 Wenden; eine mehr oder weniger ändert die Quoten um 7 bis 17 Punkte.
- **Als Kauf-/Verkaufssignal allein** hat weder die Kombi noch das Original einen verlässlichen Vorteil.
  - Gemessen am Kurs 30 Tage nach dem Eintritt in Extreme Angst bzw. Gier.
  - Ab 2024 im Mittel: Kombi −3,2, Original −1,0 Prozentpunkte gegenüber allen Tagen.
- Das Original hat seinen Verlauf im November 2026 mit der neuen Formel rückwirkend neu berechnet.
- Die Kombi braucht für den Open-Interest-Baustein das PC-Programm (Stunden-Verlauf in data/longhist.json).
  - Fehlt ein Baustein, rechnet sie mit den übrigen, solange mindestens 75 % des Gewichts da sind, und zeigt das in der Karte an.
- Keine Anlageberatung.

## Wo in V25

- **Engine:** `collector/engine.mjs` – `KOMBI`, `kombiCalc()`, Modus `kombi`, Verlaufsspalten am Ende (`vcols.kombi`).
- **Seite:** Datenquelle „Kombi (Test V25)“ (auf der Testseite voreingestellt) und Karte „Kombi (Test V25)“ im Reiter „Original“; außerdem steht der Bericht im Handbuch.
- **Nachrechnen:** `forschung/kombi/` (erst `daten-holen.cjs`, dann `baseline`, `search`, `robust`, `ensemble`, `simple`, `final`).
- **Abgleich Programm ↔ Suche:** 2.237 Tage, Abweichung 0.
