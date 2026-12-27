export function AlertasSchemaNotice({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }

  return (
    <p role="status" className="reading text-sm text-warning">
      Os alertas ainda não estão no banco. No SQL Editor, rode só o bloco de
      alertas de supabase/schema.sql.
    </p>
  );
}
