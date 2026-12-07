@echo off
REM ======================================================================
REM  WLAN-Passwoerter.bat  (v1)
REM  Zeigt alle auf diesem PC gespeicherten WLANs mit Passwort an und
REM  fragt danach, ob die Liste als Textdatei gespeichert werden soll.
REM
REM  Ablauf:
REM   1. Prueft, ob Admin-Rechte da sind - sonst startet sich die Datei
REM      selbst neu "Als Administrator" (Windows fragt einmal nach).
REM   2. Liest den PowerShell-Teil unten aus dieser Datei und fuehrt ihn aus.
REM   3. Fenster bleibt offen, bis du eine Taste drueckst.
REM ======================================================================
setlocal
title WLAN-Passwoerter

REM --- 1. Admin-Check: "net session" klappt nur mit Admin-Rechten ---
net session >nul 2>&1
if errorlevel 1 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

REM --- 2. PowerShell-Teil (alles nach der Markierung unten) ausfuehren ---
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = Get-Content -LiteralPath '%~f0' -Raw; $m = '#PS' + 'START'; Invoke-Expression ($s.Substring($s.IndexOf($m) + $m.Length))"

REM --- 3. Fenster offen lassen ---
echo.
pause
exit /b

#PSSTART
# ======================================================================
#  PowerShell-Teil
# ======================================================================

# --- Alle gespeicherten WLAN-Profile einsammeln ----------------------
# netsh liefert Zeilen wie "Profil fuer alle Benutzer : MeinWLAN".
# Der Name steht hinter dem Doppelpunkt.
$liste = netsh wlan show profiles | Select-String ':\s(.+)$' | ForEach-Object {
    $name = $_.Matches.Groups[1].Value.Trim()

    # Details zum Profil inkl. Klartext-Passwort abfragen
    $info = netsh wlan show profile name="$name" key=clear

    # Deutsche Ausgabe: "Schluesselinhalt", englische: "Key Content"
    $treffer = $info | Select-String '(Schl\S*sselinhalt|Key Content)\s+:\s(.+)$'

    [PSCustomObject]@{
        WLAN     = $name
        Passwort = if ($treffer) { $treffer.Matches.Groups[2].Value.Trim() } else { '-' }
    }
}

# --- Anzeigen ---------------------------------------------------------
Write-Host ''
Write-Host '  GESPEICHERTE WLAN-PASSWOERTER' -ForegroundColor Magenta
Write-Host '  =============================' -ForegroundColor Magenta

if (-not $liste) {
    Write-Host '  Keine gespeicherten WLANs gefunden.' -ForegroundColor Yellow
    return
}

$text = ($liste | Format-Table -AutoSize | Out-String).TrimEnd()
Write-Host $text
Write-Host ''
Write-Host "  Anzahl: $(@($liste).Count) WLAN(s)   ( - = kein Passwort gespeichert )" -ForegroundColor DarkGray
Write-Host ''

# --- Optional speichern -----------------------------------------------
$antwort = Read-Host '  Liste als Textdatei auf dem Desktop speichern? (J/N)'
if ($antwort -match '^[jJyY]') {
    # Zeitstempel im Namen -> alte Dateien werden nie ueberschrieben
    $desktop = [Environment]::GetFolderPath('Desktop')
    $datei   = Join-Path $desktop ('WLAN-Passwoerter_' + (Get-Date -Format 'yyyy-MM-dd_HH-mm-ss') + '.txt')

    $kopf = "WLAN-Passwoerter von $env:COMPUTERNAME  -  erstellt am $(Get-Date -Format 'dd.MM.yyyy HH:mm')"
    @($kopf, ('=' * $kopf.Length), '', $text) | Out-File -FilePath $datei -Encoding UTF8

    Write-Host ''
    Write-Host "  Gespeichert: $datei" -ForegroundColor Green
    Start-Process notepad.exe -ArgumentList "`"$datei`""
} else {
    Write-Host '  Nicht gespeichert.' -ForegroundColor DarkGray
}
