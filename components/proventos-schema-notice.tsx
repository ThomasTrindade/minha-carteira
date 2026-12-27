export function ProventosSchemaNotice({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }

  return (
    <p role="status" className="reading text-sm text-warning">
      Os proventos ainda não estão no banco. No SQL Editor, rode só o bloco
      de proventos de supabase/schema.sql. Gráficos e resultados da análise
      continuam disponíveis.
    </p>
  );
}
