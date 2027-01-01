@echo off
rem Startet TradingView Desktop so, dass das Fear-Greed-Programm die Liquidations-Level eintragen kann (Port 9222, nur auf diesem PC).
rem Nutzt den vorhandenen Starter aus dem Ordner tradingview-mcp im Benutzerordner. TradingView vorher ganz schliessen.
cd /d "%USERPROFILE%\tradingview-mcp"
node -e "import('./src/core/health.js').then(m=>m.launch({kill_existing:false})).then(r=>{console.log(r.success?'TradingView laeuft, die Level kommen in etwa einer Minute.':r);process.exit(0)}).catch(e=>{console.log(e.message);process.exit(1)})"
timeout /t 6 >nul
