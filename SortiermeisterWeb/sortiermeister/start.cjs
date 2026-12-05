/* eslint-disable @typescript-eslint/no-require-imports -- läuft als einfaches Node-Skript, nicht im Next-Build */
/**
 * Startet den Next-Server (server.js aus dem Standalone-Build), aber vorher:
 * Mitgeschickte "X-Forwarded-For"/"X-Real-IP"-Header werden durch die echte IP der Verbindung ersetzt.
 *
 * Warum: Vor Sortiermeister läuft kein Reverse-Proxy. Next übernimmt X-Forwarded-For ungeprüft,
 * wenn der Browser ihn mitschickt. Dann könnte jeder für jede Anfrage eine erfundene IP angeben
 * und das Limit pro IP (lib/rateLimit.ts) umgehen.
 */
const http = require("node:http");

const original = http.createServer;
http.createServer = function createServer(...args) {
  const server = original.apply(this, args);
  server.prependListener("request", (req) => {
    delete req.headers["x-real-ip"];
    req.headers["x-forwarded-for"] = req.socket.remoteAddress || "unbekannt";
  });
  return server;
};

require("./server.js");
