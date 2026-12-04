@echo off
REM Startet Sortiermeister lokal: API (Port 8080) und Website (Port 3000) in zwei Fenstern.
REM Braucht: .NET 8 SDK und Node.js 20 oder neuer.
cd /d "%~dp0"

where dotnet >nul 2>nul || (echo .NET 8 SDK fehlt: https://dotnet.microsoft.com/download/dotnet/8.0 & pause & exit /b 1)
where npm >nul 2>nul || (echo Node.js fehlt: https://nodejs.org & pause & exit /b 1)

start "Sortiermeister API" cmd /k "cd RestAPI && dotnet run --urls http://localhost:8080"

cd SortiermeisterWeb\sortiermeister
if not exist node_modules (echo Installiere Pakete, dauert beim ersten Mal etwas... & call npm install)
start "Sortiermeister Website" cmd /k "npm run dev"

echo Warte kurz, bis beides laeuft...
timeout /t 8 /nobreak >nul
start "" http://localhost:3000
