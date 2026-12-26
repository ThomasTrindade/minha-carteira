export function ProventosSchemaNotice({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }

  return (
    <p role="status" className="text-sm text-amber-800 dark:text-amber-300">
      Os proventos ainda não estão no banco. No SQL Editor, rode só o bloco
      de proventos de supabase/schema.sql. Gráficos e resultados da análise
      continuam disponíveis.
    </p>
  );
}
