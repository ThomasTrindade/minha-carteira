export type Position = {
  id: string;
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

const fictionalQuotes: Record<string, number> = {
  PETR4: 36.8,
  VALE3: 61.15,
  ITUB4: 31.2,
  WEGE3: 41.1,
  BBDC4: 13.4,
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

export function getFictionalQuote(ticker: string, averagePrice: number) {
  return fictionalQuotes[ticker] ?? averagePrice;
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

export function getPortfolioSummary(items: Position[]): PortfolioSummary {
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
