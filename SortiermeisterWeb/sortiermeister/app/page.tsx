import SortingDemo from "./components/SortingDemo";
import SetupForm from "./components/setup/SetupForm";

export default function Home() {
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 content-center gap-8 px-6 py-8 lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-center lg:gap-14 lg:py-10">
      <section className="flex flex-col gap-5">
        <h1 className="text-[clamp(2.5rem,6vw,4.25rem)] font-extrabold leading-[0.95] tracking-[-0.03em]">
          Sortier schneller
          <br />
          als der Bot.
        </h1>
        <p className="max-w-[36ch] text-lg leading-relaxed text-pencil">
          Acht Zahlen, durcheinander. Tausch die Balken, bis eine Treppe draus wird. Der Bot rechnet gleichzeitig mit.
        </p>
        <figure className="mt-2 hidden flex-col gap-3 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 md:flex">
          <div className="h-44 lg:h-52">
            <SortingDemo />
          </div>
          <figcaption className="text-sm text-pencil">So sortiert der Bot mit Bubble Sort: immer zwei Nachbarn vergleichen.</figcaption>
        </figure>
      </section>

      <section aria-label="Spiel einstellen" className="rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/5 sm:p-7">
        <SetupForm />
      </section>
    </div>
  );
}
