export type Position = {
  ticker: string;
  quantity: number;
  averagePrice: number;
  quote: number;
};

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

const positions: Position[] = [
  { ticker: "PETR4", quantity: 100, averagePrice: 32.5, quote: 36.8 },
  { ticker: "VALE3", quantity: 80, averagePrice: 68.4, quote: 61.15 },
  { ticker: "ITUB4", quantity: 150, averagePrice: 27.9, quote: 31.2 },
  { ticker: "WEGE3", quantity: 40, averagePrice: 36.75, quote: 41.1 },
  { ticker: "BBDC4", quantity: 200, averagePrice: 14.85, quote: 13.4 },
];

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

export function getPositions(): Position[] {
  return positions;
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

export function getPositionMetrics(position: Position): PositionMetrics {
  const invested = roundMoney(position.quantity * position.averagePrice);
  const current = roundMoney(position.quantity * position.quote);

  return {
    invested,
    current,
    result: roundMoney(current - invested),
    variation: getVariation(position.quote, position.averagePrice),
  };
}

export function getPortfolioSummary(
  items: Position[] = getPositions(),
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
