import "server-only";

import { alertasPendentes, quotesFromQuotedItems } from "@/lib/alertas";
import { dispararAlerta, getUserAlertas } from "@/lib/alertas-db";

export async function avaliarAlertasComCotacoes(
  items: Array<{ ticker: string; quote: number | null }>,
) {
  try {
    const { alertas, unavailable } = await getUserAlertas();

    if (unavailable || alertas.length === 0) {
      return;
    }

    const pendentes = alertasPendentes(
      alertas,
      quotesFromQuotedItems(items),
    );

    for (const alerta of pendentes) {
      await dispararAlerta(alerta.id);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.error(`Falha ao avaliar alertas: ${message}`);
  }
}
