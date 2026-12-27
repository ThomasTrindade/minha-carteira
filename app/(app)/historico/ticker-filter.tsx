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
      className="ui-card flex flex-col gap-3 sm:flex-row sm:items-end"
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
          className="field uppercase"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          className="btn-primary"
        >
          Filtrar
        </button>
        {ticker ? (
          <a
            href="/historico"
            className="btn-ghost h-11"
          >
            Limpar
          </a>
        ) : null}
      </div>
    </form>
  );
}
