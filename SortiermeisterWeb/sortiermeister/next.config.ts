import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Für Docker: baut einen eigenständigen Server nach .next/standalone/server.js
  output: "standalone",
  // Dieser Ordner ist das Projekt. Ohne die Zeile hält Next das ganze Repo für das Projekt
  // (wegen der package.json ganz oben) und legt server.js in einen verschachtelten Ordner.
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  poweredByHeader: false,
  // Kennung dieses Builds, landet in Server UND Browser. Unterscheiden sie sich, läuft im Browser
  // noch eine alte Version (Tablet nicht neu geladen): GameView lädt dann bei "Nochmal spielen" neu.
  env: { SM_BUILD: String(Date.now()) },
  // Alte Adresse der Zustimmungsliste
  async redirects() {
    return [{ source: "/zustimmungen", destination: "/admin", permanent: false }];
  },
  // Sicherheits-Header für jede Seite
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
