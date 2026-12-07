# Auftrag für Claude Code auf dem UM890

Vorbereitet in einem Claude-Chat am 07.12.2026. Alles, was du brauchst, liegt in
diesem Ordner (`uebergabe/windows-tools/`) auf dem Zweig `uebergabe/windows-tools`
des Repos `VrilyaSSLuxion/fear-greed-code`.

## Ziel
Ein neues **öffentliches** Sammel-Repo `VrilyaSSLuxion/windows-tools` für kleine
Windows-Skripte (Bat/PowerShell) anlegen und das erste Tool „WLAN-Passwörter“
dort sowie auf der Website (Seite Trading Tools) veröffentlichen.

## Regeln von VrilyaSS (unbedingt einhalten)
- Nichts löschen, nichts überschreiben, nichts umbenennen.
- Neue Versionen immer als neue Datei mit ganzer Zahl: `_v1`, `_v2`, `_v3` …
- Vor dem Veröffentlichen kurz zeigen, was passiert, und auf „ja“ warten.

## Schritte
1. **Repo anlegen:** `gh repo create VrilyaSSLuxion/windows-tools --public
   --description "Kleine Windows-Tools (Bat/PowerShell) von VrilyaSS"`.
2. **Inhalt hinein** (aus diesem Ordner kopieren):
   ```
   windows-tools/
   ├── README.md                      ← aus repo-README.md
   ├── .gitignore                     ← aus gitignore.txt
   └── wlan-passwoerter/
       ├── WLAN-Passwoerter_v1.bat    ← CRLF-Zeilenenden beibehalten!
       └── README.md                  ← aus wlan-README.md
   ```
   Commit „WLAN-Passwörter V1“, push auf `main`.
3. **Release** `wlan-passwoerter-v1` erstellen und `WLAN-Passwoerter_v1.bat` als
   Datei anhängen (`gh release create wlan-passwoerter-v1
   wlan-passwoerter/WLAN-Passwoerter_v1.bat --title "WLAN-Passwörter V1" --notes "Erste Version"`).
4. **Website:** Im lokalen Programmordner (dort, wo `server.mjs` läuft) den Eintrag
   aus `tools-eintrag.json` in `site/www/tools/tools.json` **ganz oben** in `items`
   einfügen (neueste zuerst). `size` der Downloads mit der echten Dateigröße
   prüfen. Danach normal committen und pushen wie bisher; das Programm
   veröffentlicht die Seite beim nächsten Lauf selbst.
5. Diesen Zweig `uebergabe/windows-tools` **nicht löschen**, nur Bescheid geben,
   dass er erledigt ist (VrilyaSS entscheidet).
6. Zum Schluss die Links nennen: Repo, Release, Tools-Seite.
