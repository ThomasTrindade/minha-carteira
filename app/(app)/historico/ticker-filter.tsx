export function TickerFilter({
  ticker,
  invalid,
}: {
  ticker: string;
  invalid?: boolean;
}) {
  const errorId = "filtro-ticker-error";

  return (
    <form
      method="get"
      className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:flex-row sm:items-end"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <label htmlFor="filtro-ticker" className="text-sm font-medium">
          Filtrar por ticker
        </label>
        <input
          id="filtro-ticker"
          name="ticker"
          type="text"
          autoComplete="off"
          defaultValue={ticker}
          placeholder="PETR4"
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base uppercase ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          className="h-11 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Filtrar
        </button>
        {ticker ? (
          <a
            href="/historico"
            className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Limpar
          </a>
        ) : null}
      </div>
    </form>
  );
}
