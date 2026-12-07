# WLAN-Passwörter

Zeigt alle auf dem PC gespeicherten WLANs mit ihrem Passwort an – per Doppelklick,
ohne Code eintippen. Danach fragt das Skript, ob die Liste als Textdatei auf dem
Desktop gespeichert werden soll.

## Benutzung
1. `WLAN-Passwoerter_v1.bat` herunterladen und doppelklicken.
2. Admin-Abfrage mit **Ja** bestätigen (nötig, um die Passwörter lesen zu dürfen).
3. Tabelle ansehen; bei der Frage **J** drücken, um sie zu speichern.

Die Datei heißt z. B. `WLAN-Passwoerter_2026-12-07_10-05-30.txt` und landet auf dem
Desktop – mit Datum und Uhrzeit, alte Listen werden nie überschrieben.

## Hinweise
- Es werden nur WLANs angezeigt, mit denen dieser PC schon einmal verbunden war.
  „-“ bedeutet: kein Passwort gespeichert (offenes Netz oder Firmen-Anmeldung).
- Das Skript selbst enthält keine Passwörter; es liest sie nur lokal aus.
- **Die gespeicherte Textdatei enthält Passwörter im Klartext** – nicht hochladen
  oder weitergeben.
- Windows-Warnung „Der Computer wurde durch Windows geschützt“: auf
  „Weitere Informationen“ → „Trotzdem ausführen“.

## Versionen
| Version | Datum | Änderungen |
|---|---|---|
| V1 | 2026-12-07 | Erste Version: Anzeige aller WLAN-Passwörter, Speichern als TXT auf dem Desktop, automatische Admin-Abfrage |
