#!/usr/bin/env bash
# NOTFALL: Sortiermeister lokal starten, nur für diesen Rechner (http://localhost:<port>).
# Braucht nur Docker. Stört den Server-Betrieb nicht (eigener Projektname, eigene Datenbank).
#
#   ./start-lokal.sh          starten (nimmt Port 3000 oder den nächsten freien)
#   ./start-lokal.sh 3005     starten auf einem bestimmten Port
#   ./start-lokal.sh stop     stoppen (Daten bleiben)
#   ./start-lokal.sh logs     Fehler ansehen
set -euo pipefail
cd "$(dirname "$0")"
PROJECT=sortiermeister-lokal

command -v docker >/dev/null || { echo "Docker fehlt: https://docs.docker.com/get-docker/"; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "'docker compose' fehlt (Docker zu alt?)"; exit 1; }

case "${1:-}" in
  stop) docker compose -f docker-compose.yml -p "$PROJECT" down; exit 0 ;;
  logs) docker compose -f docker-compose.yml -p "$PROJECT" logs --tail 100; exit 0 ;;
esac

port_free() { ! (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

PORT="${1:-3000}"
# Läuft schon von uns? Dann den bisherigen Port behalten.
RUNNING=$(docker compose -f docker-compose.yml -p "$PROJECT" port web 3000 2>/dev/null | sed 's/.*://' || true)
if [ -n "$RUNNING" ]; then
  PORT="$RUNNING"
else
  while ! port_free "$PORT"; do PORT=$((PORT + 1)); done
fi

echo "Baue und starte Sortiermeister auf Port $PORT (beim ersten Mal dauert es ein paar Minuten) ..."
SORTIERMEISTER_LOCAL_PORT="$PORT" docker compose -f docker-compose.yml -p "$PROJECT" up -d --build

URL="http://localhost:$PORT"
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null "$URL/" 2>/dev/null; then
    echo ""
    echo "Fertig: $URL"
    echo "Stoppen: ./start-lokal.sh stop    Fehler ansehen: ./start-lokal.sh logs"
    exit 0
  fi
  sleep 1
done
echo "Startet nicht. Fehler ansehen mit: ./start-lokal.sh logs"
exit 1
