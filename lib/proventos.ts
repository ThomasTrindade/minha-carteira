export const PROVENTO_TIPOS = ["dividendo", "jcp", "rendimento"] as const;

export type ProventoTipo = (typeof PROVENTO_TIPOS)[number];

export type Provento = {
  id: string;
  ticker: string;
  tipo: ProventoTipo;
  valor: number;
  data: string;
  createdAt: string;
};

export function isProventoTipo(value: string): value is ProventoTipo {
  return PROVENTO_TIPOS.includes(value as ProventoTipo);
}

export function isProventosSchemaError(
  code: string | undefined,
  message: string | undefined,
) {
  if (
    code === "42P01" ||
    code === "42501" ||
    code === "PGRST205" ||
    code === "PGRST204"
  ) {
    return true;
  }

  const text = message?.toLowerCase() ?? "";
  return (
    text.includes("proventos") &&
    (text.includes("does not exist") ||
      text.includes("schema cache") ||
      text.includes("permission denied"))
  );
}

export function labelProventoTipo(tipo: ProventoTipo) {
  if (tipo === "jcp") {
    return "JCP";
  }

  if (tipo === "rendimento") {
    return "Rendimento";
  }

  return "Dividendo";
}
