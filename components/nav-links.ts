export const APP_LINKS = [
  { href: "/dashboard", label: "Painel", short: "Painel" },
  { href: "/carteira", label: "Carteira", short: "Carteira" },
  { href: "/historico", label: "Histórico", short: "Histórico" },
  { href: "/analise", label: "Análise", short: "Análise" },
  { href: "/mercado", label: "Mercado", short: "Mercado" },
  { href: "/alertas", label: "Alertas", short: "Alertas" },
] as const;

export const MOBILE_PRIMARY_HREFS = [
  "/dashboard",
  "/carteira",
  "/mercado",
  "/analise",
] as const;

export const MOBILE_MORE_HREFS = ["/historico", "/alertas"] as const;

export function isNavActive(pathname: string, href: string) {
  if (href === "/mercado") {
    return pathname === "/mercado" || pathname.startsWith("/ativo/");
  }

  return pathname === href;
}
