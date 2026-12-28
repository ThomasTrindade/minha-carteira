export const CHART_THEME = {
  background: "#141c25",
  text: "#c3ced8",
  grid: "#6b7c8d",
  border: "#6b7c8d",
  up: "#34d399",
  down: "#fb7185",
  muted: "#c3ced8",
  accent: "#2dd4bf",
  warning: "#fbbf24",
  surface: "#141c25",
} as const;

export function tomResultado(value: number | null) {
  if (value === null || value === 0) {
    return CHART_THEME.muted;
  }

  return value > 0 ? CHART_THEME.up : CHART_THEME.down;
}
