import SortingDemo from "./components/SortingDemo";
import SetupForm from "./components/setup/SetupForm";

export default function Home() {
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-5 py-8 md:pl-16 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-16 lg:py-14">
      <section className="contents lg:flex lg:flex-col lg:gap-7">
        <h1 className="order-1 text-[clamp(2.75rem,8vw,5.25rem)] font-extrabold leading-[0.92] tracking-[-0.035em]">
          Sortier schneller
          <br />
          als der Bot.
        </h1>
        <p className="order-2 max-w-[34ch] text-lg leading-relaxed text-pencil sm:text-xl">
          Acht Zahlen, durcheinander. Tausch die Balken, bis eine Treppe draus wird. Der Bot rechnet gleichzeitig mit
          und korrigiert mit Rotstift.
        </p>
        <figure className="order-4 flex flex-col gap-3 lg:mt-auto">
          <div className="h-40 sm:h-56 lg:h-64">
            <SortingDemo />
          </div>
          <figcaption className="text-sm text-pencil">So sortiert der Bot mit Bubble Sort: immer zwei Nachbarn vergleichen.</figcaption>
        </figure>
      </section>

      <section aria-label="Spiel einstellen" className="order-3 self-start rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/10 sm:p-7">
        <SetupForm />
      </section>
    </div>
  );
}
