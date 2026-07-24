import { formatTime } from "@/lib/format";
import type { MarketSession, ScanResult, StockRow } from "@/lib/types";
import { fetchExtendedHoursMovers } from "@/lib/tradingview";
import { yahooFinance } from "@/lib/yahoo";

const MIN_MARKET_CAP = 100_000_000; // $100M
const MAX_MARKET_CAP = 90_000_000_000; // $90B
const MIN_CHANGE_FROM_CLOSE_PCT = 4;

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await mapper(items[index]);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}

function etParts(now = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  return Object.fromEntries(
    formatter.formatToParts(now).map((p) => [p.type, p.value]),
  );
}

function preMarketWindowStart(now = new Date()): Date {
  const parts = etParts(now);
  const noonUtc = new Date(
    `${parts.year}-${parts.month}-${parts.day}T12:00:00Z`,
  );
  const etHourAtNoonUtc = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(noonUtc),
  );
  const etOffsetHours = etHourAtNoonUtc - 12;
  return new Date(
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      4 - etOffsetHours,
      0,
      0,
    ),
  );
}

async function relativeVolume5Min(
  symbol: string,
  session: MarketSession,
): Promise<number | null> {
  try {
    const chart = await yahooFinance.chart(symbol, {
      interval: "5m",
      period1: new Date(Date.now() - 36 * 60 * 60 * 1000),
      includePrePost: true,
    });

    const bars = chart.quotes ?? [];
    const tradingPeriods = chart.meta?.currentTradingPeriod as
      | {
          pre?: { start: Date; end: Date };
          post?: { start: Date; end: Date };
        }
      | undefined;

    const window =
      session === "pre" ? tradingPeriods?.pre : tradingPeriods?.post;
    const lookbackStart = window?.start ?? preMarketWindowStart();
    const lookbackEnd = window?.end ?? new Date();

    const volumes = bars
      .filter((bar) => {
        const t = bar.date?.getTime?.() ?? 0;
        return t >= lookbackStart.getTime() && t <= lookbackEnd.getTime();
      })
      .map((bar) => bar.volume)
      .filter((v): v is number => typeof v === "number" && v > 0);

    if (volumes.length === 0) return null;
    const lastVolume = volumes[volumes.length - 1];
    const avgVolume = volumes.reduce((sum, v) => sum + v, 0) / volumes.length;
    return avgVolume > 0 ? (lastVolume / avgVolume) * 100 : null;
  } catch {
    return null;
  }
}

async function enrichRow(
  mover: Awaited<ReturnType<typeof fetchExtendedHoursMovers>>["movers"][number],
): Promise<StockRow> {
  let shortInterest: number | null = null;
  let floatShares = mover.float;

  try {
    const summary = await yahooFinance.quoteSummary(mover.symbol, {
      modules: ["defaultKeyStatistics"],
    });
    shortInterest = summary.defaultKeyStatistics?.sharesShort ?? null;
    floatShares =
      mover.float ?? summary.defaultKeyStatistics?.floatShares ?? null;
  } catch {
    // Optional fundamentals.
  }

  const relativeVolume5MinPct = await relativeVolume5Min(
    mover.symbol,
    mover.session,
  );

  const relativeVolumeDaily =
    mover.volume != null && mover.avgVolume10d != null && mover.avgVolume10d > 0
      ? mover.volume / mover.avgVolume10d
      : null;

  return {
    symbol: mover.symbol,
    name: mover.name,
    price: mover.extendedPrice,
    changeFromClosePct: mover.changeFromClosePct,
    gapPct: mover.gapPct,
    volume: mover.volume,
    float: floatShares,
    marketCap: mover.marketCap,
    relativeVolumeDaily,
    relativeVolume5MinPct,
    shortInterest,
    direction: mover.changeFromClosePct > 0.05 ? "up" : "flat",
  };
}

export async function scanOvernightMovers(): Promise<ScanResult> {
  const scannedAtDate = new Date();
  const windowEnd = scannedAtDate;
  const windowStart = new Date(scannedAtDate.getTime() - 5 * 60 * 1000);

  const { session, movers } = await fetchExtendedHoursMovers({
    minChangePct: MIN_CHANGE_FROM_CLOSE_PCT,
    minMarketCap: MIN_MARKET_CAP,
    maxMarketCap: MAX_MARKET_CAP,
  });

  const stocks = (
    await mapPool(movers, 8, enrichRow)
  ).sort((a, b) => b.changeFromClosePct - a.changeFromClosePct);

  return {
    scannedAt: scannedAtDate.toISOString(),
    windowLabel: `${formatTime(windowStart)} - ${formatTime(windowEnd)}`,
    session,
    title: session === "pre" ? "Pre-Market Movers" : "Overnight Movers",
    subtitle:
      session === "pre"
        ? "Live pre-market % vs prior regular close"
        : "After-hours / overnight % vs last regular close",
    filters: {
      minMarketCap: MIN_MARKET_CAP,
      maxMarketCap: MAX_MARKET_CAP,
      minChangeFromClosePct: MIN_CHANGE_FROM_CLOSE_PCT,
    },
    count: stocks.length,
    stocks,
  };
}

/** @deprecated Use scanOvernightMovers */
export const scanTopGainers = scanOvernightMovers;
