import { removeFromWatchlist } from "@/app/(app)/mercado/actions";

export function RemoveWatchlistButton({
  id,
  ticker,
}: {
  id: string;
  ticker: string;
}) {
  return (
    <form action={removeFromWatchlist}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="ticker" value={ticker} />
      <button
        type="submit"
        aria-label={`Remover ${ticker} da watchlist`}
        className="btn-danger text-xs"
      >
        Remover
      </button>
    </form>
  );
}
