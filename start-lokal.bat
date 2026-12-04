@echo off
REM NOTFALL: Sortiermeister lokal starten, nur fuer diesen Rechner. Braucht nur Docker Desktop.
REM Stoppen: start-lokal.bat stop     Port aendern: set SORTIERMEISTER_LOCAL_PORT=3005 davor
cd /d "%~dp0"
where docker >nul 2>nul || (echo Docker Desktop fehlt: https://www.docker.com/products/docker-desktop & pause & exit /b 1)
if /i "%1"=="stop" (docker compose -f docker-compose.yml -p sortiermeister-lokal down & exit /b 0)
if "%SORTIERMEISTER_LOCAL_PORT%"=="" set SORTIERMEISTER_LOCAL_PORT=3000
echo Baue und starte Sortiermeister auf Port %SORTIERMEISTER_LOCAL_PORT% ...
docker compose -f docker-compose.yml -p sortiermeister-lokal up -d --build || (echo Start fehlgeschlagen. Ist Port %SORTIERMEISTER_LOCAL_PORT% belegt? Dann: set SORTIERMEISTER_LOCAL_PORT=3005 & pause & exit /b 1)
timeout /t 5 /nobreak >nul
start "" http://localhost:%SORTIERMEISTER_LOCAL_PORT%
echo Fertig: http://localhost:%SORTIERMEISTER_LOCAL_PORT%
