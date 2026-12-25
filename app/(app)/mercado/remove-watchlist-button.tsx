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
        className="rounded-lg px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
      >
        Remover
      </button>
    </form>
  );
}
