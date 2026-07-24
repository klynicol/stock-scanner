const TV_SCAN_URL = "https://scanner.tradingview.com/america/scan";

export type TvMover = {
  symbol: string;
  name: string | null;
  lastRegularClose: number | null;
  extendedPrice: number;
  changeFromClosePct: number;
  volume: number | null;
  marketCap: number | null;
  float: number | null;
  avgVolume10d: number | null;
  gapPct: number | null;
  session: "pre" | "post";
};

type TvScanResponse = {
  totalCount?: number;
  data?: Array<{
    s: string;
    d: unknown[];
  }>;
};

const COLUMNS = [
  "name",
  "description",
  "close",
  "premarket_close",
  "premarket_change",
  "premarket_volume",
  "postmarket_close",
  "postmarket_change",
  "postmarket_volume",
  "market_cap_basic",
  "float_shares_outstanding",
  "average_volume_10d_calc",
  "gap",
] as const;

type Column = (typeof COLUMNS)[number];

function colIndex(name: Column): number {
  return COLUMNS.indexOf(name);
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

async function scanField(
  field: "premarket_change" | "postmarket_change",
  minChangePct: number,
  minMarketCap: number,
  maxMarketCap: number,
  limit = 100,
): Promise<TvMover[]> {
  const body = {
    filter: [
      { left: "is_primary", operation: "equal", right: true },
      { left: field, operation: "greater", right: minChangePct },
      {
        left: "market_cap_basic",
        operation: "in_range",
        right: [minMarketCap, maxMarketCap],
      },
      { left: "type", operation: "equal", right: "stock" },
    ],
    options: { lang: "en" },
    markets: ["america"],
    symbols: { query: { types: [] }, tickers: [] },
    columns: [...COLUMNS],
    sort: { sortBy: field, sortOrder: "desc" },
    range: [0, limit],
  };

  const response = await fetch(TV_SCAN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (compatible; stock-scanner/0.1; +local-dev)",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`TradingView scan failed (${response.status})`);
  }

  const json = (await response.json()) as TvScanResponse;
  const session = field === "premarket_change" ? "pre" : "post";

  return (json.data ?? [])
    .map((row) => {
      const d = row.d;
      const symbol = str(d[colIndex("name")]);
      if (!symbol) return null;

      const extendedPrice =
        session === "pre"
          ? num(d[colIndex("premarket_close")])
          : num(d[colIndex("postmarket_close")]);
      const changeFromClosePct =
        session === "pre"
          ? num(d[colIndex("premarket_change")])
          : num(d[colIndex("postmarket_change")]);
      const volume =
        session === "pre"
          ? num(d[colIndex("premarket_volume")])
          : num(d[colIndex("postmarket_volume")]);

      if (extendedPrice == null || changeFromClosePct == null) return null;

      return {
        symbol,
        name: str(d[colIndex("description")]),
        lastRegularClose: num(d[colIndex("close")]),
        extendedPrice,
        changeFromClosePct,
        volume,
        marketCap: num(d[colIndex("market_cap_basic")]),
        float: num(d[colIndex("float_shares_outstanding")]),
        avgVolume10d: num(d[colIndex("average_volume_10d_calc")]),
        gapPct: num(d[colIndex("gap")]),
        session,
      } satisfies TvMover;
    })
    .filter((row): row is TvMover => row != null);
}

/**
 * Live extended-hours gainers from TradingView's market scanner.
 * Prefers pre-market movers; falls back to after-hours when pre is empty.
 */
export async function fetchExtendedHoursMovers(options: {
  minChangePct: number;
  minMarketCap: number;
  maxMarketCap: number;
}): Promise<{ session: "pre" | "post"; movers: TvMover[] }> {
  const { minChangePct, minMarketCap, maxMarketCap } = options;

  const pre = await scanField(
    "premarket_change",
    minChangePct,
    minMarketCap,
    maxMarketCap,
  );
  if (pre.length > 0) {
    return { session: "pre", movers: pre };
  }

  const post = await scanField(
    "postmarket_change",
    minChangePct,
    minMarketCap,
    maxMarketCap,
  );
  return { session: "post", movers: post };
}
