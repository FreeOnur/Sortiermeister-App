"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Spielen" },
  { href: "/algorithmen", label: "Algorithmen" },
  { href: "/leaderboard", label: "Bestenliste" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const active = (href: string) => (href === "/" ? pathname === "/" || pathname === "/game" : pathname.startsWith(href));

  return (
    <header className="border-b border-graphite/10 bg-card/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-end gap-2.5 text-lg font-extrabold tracking-tight sm:text-xl">
          <Logo />
          Sortiermeister
        </Link>
        <nav className="flex gap-1 text-sm font-semibold sm:text-base">
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? "page" : undefined}
              className="flex h-11 items-center rounded-tile px-3 text-pencil transition-colors hover:text-graphite aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-ink aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[10px]"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

/** Vier aufsteigende Balken in Tinte: ein sortiertes Feld. */
function Logo() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="mb-0.5">
      {[7, 11, 16, 24].map((h, i) => (
        <rect key={h} x={i * 6.4} y={24 - h} width="4.6" height={h} rx="1.2" fill="var(--color-ink)" opacity={0.45 + i * 0.18} />
      ))}
    </svg>
  );
}
