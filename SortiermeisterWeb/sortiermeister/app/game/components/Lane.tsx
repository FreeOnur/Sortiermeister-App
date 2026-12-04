import type { ReactNode } from "react";

/** Eine Bahn (deine oder die des Bots): Überschrift, Fortschritt, Balken. */
export default function Lane({
  title,
  detail,
  inPlace,
  total,
  tone,
  children,
}: {
  title: string;
  detail?: string;
  inPlace: number;
  total: number;
  tone: "player" | "bot";
  children: ReactNode;
}) {
  const color = tone === "player" ? "text-ink" : "text-redpen";
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="flex items-baseline gap-3">
          <span className={`text-2xl font-extrabold tracking-tight ${color}`}>{title}</span>
          {detail && <span className="text-sm text-pencil">{detail}</span>}
        </h2>
        <span className="whitespace-nowrap text-sm text-pencil">
          <span className={`font-mono font-bold tabular ${color}`}>{inPlace}</span> von {total} richtig
        </span>
      </div>
      {children}
    </section>
  );
}
