import type { Metadata, Viewport } from "next";
import Link from "next/link";
// Schriften liegen lokal im Projekt (npm-Paket), kein Google-Server nötig.
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { SessionProvider } from "./contexts/SessionContext";
import { MotionProvider } from "./components/MotionProvider";
import SiteHeader from "./components/SiteHeader";

export const metadata: Metadata = {
  title: { default: "Sortiermeister", template: "%s · Sortiermeister" },
  description: "Sortier acht Zahlen schneller als der Bot. Vier Schwierigkeiten, eine Bestenliste pro Stufe.",
};

export const viewport: Viewport = {
  themeColor: "#f5f7f2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de">
      <body className="grid-paper flex min-h-svh flex-col">
        <MotionProvider>
          <SessionProvider>
            <SiteHeader />
            <main className="flex flex-1 flex-col">{children}</main>
            {/* Unauffällig: wer es genau wissen will, findet hier den Datenschutz */}
            <footer className="mx-auto flex w-full max-w-6xl justify-end gap-4 px-6 pb-4 pt-8 text-xs text-pencil/70">
              <Link href="/fotos" className="py-2 hover:underline">
                Fotos
              </Link>
              <Link href="/datenschutz" className="py-2 hover:underline">
                Datenschutz
              </Link>
            </footer>
          </SessionProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
