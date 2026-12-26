export function QuotesFallbackNotice({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }

  return (
    <p role="status" className="text-sm text-amber-800 dark:text-amber-300">
      Algumas cotações não puderam ser atualizadas. Esses ativos aparecem como
      Sem cotação.
    </p>
  );
}
