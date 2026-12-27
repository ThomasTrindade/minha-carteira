export function QuotesFallbackNotice({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }

  return (
    <p role="status" className="reading text-sm text-warning">
      Algumas cotações não puderam ser atualizadas. Esses ativos aparecem como
      Sem cotação.
    </p>
  );
}
