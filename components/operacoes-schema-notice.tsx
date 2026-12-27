export function OperacoesSchemaNotice({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }

  return (
    <p role="status" className="reading text-sm text-warning">
      O histórico de operações ainda não está no banco. A carteira continua
      com as posições atuais. Rode o SQL de supabase/schema.sql no SQL Editor
      para registrar compras e vendas.
    </p>
  );
}
