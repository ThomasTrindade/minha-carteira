import { deletePosition } from "@/app/(app)/carteira/actions";

export function DeletePositionButton({ id }: { id: string }) {
  return (
    <form action={deletePosition}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded-lg px-2 py-1 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
      >
        Remover
      </button>
    </form>
  );
}
