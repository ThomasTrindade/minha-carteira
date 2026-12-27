export type Position = {
  id: string;
  ticker: string;
  quantity: number;
  averagePrice: number;
  quote: number | null;
  dayChange: number | null;
};

export function hasQuote(
  position: Position,
): position is Position & { quote: number } {
  return position.quote !== null;
}

export type PositionMetrics = {
  invested: number;
  current: number;
  result: number;
  variation: number;
};

export type PortfolioSummary = {
  invested: number;
  current: number;
  result: number;
  returnRate: number;
};

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const quantityFormatter = new Intl.NumberFormat("pt-BR");

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  signDisplay: "exceptZero",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function getVariation(quote: number, averagePrice: number) {
  if (averagePrice === 0) {
    return 0;
  }

  return (quote - averagePrice) / averagePrice;
}

export function getReturnRate(result: number, invested: number) {
  if (invested === 0) {
    return 0;
  }

  return result / invested;
}

export function getInvestedValue(position: Position) {
  return roundMoney(position.quantity * position.averagePrice);
}

export function getPositionMetrics(
  position: Position & { quote: number },
): PositionMetrics {
  const invested = getInvestedValue(position);
  const current = roundMoney(position.quantity * position.quote);

  return {
    invested,
    current,
    result: roundMoney(current - invested),
    variation: getVariation(position.quote, position.averagePrice),
  };
}

export function getPortfolioSummary(
  items: Array<Position & { quote: number }>,
): PortfolioSummary {
  const totals = items.reduce(
    (summary, position) => {
      const metrics = getPositionMetrics(position);

      return {
        invested: roundMoney(summary.invested + metrics.invested),
        current: roundMoney(summary.current + metrics.current),
        result: roundMoney(summary.result + metrics.result),
      };
    },
    { invested: 0, current: 0, result: 0 },
  );

  return {
    ...totals,
    returnRate: getReturnRate(totals.result, totals.invested),
  };
}

export function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

export function formatResult(value: number) {
  if (value > 0) {
    return `+${formatCurrency(value)}`;
  }

  return formatCurrency(value);
}

export function formatQuantity(value: number) {
  return quantityFormatter.format(value);
}

export function formatPercent(value: number) {
  return percentFormatter.format(value);
}
