export type MarketSession = "pre" | "regular" | "post" | "closed";

export type StockRow = {
  symbol: string;
  name: string | null;
  price: number;
  changeFromClosePct: number;
  gapPct: number | null;
  volume: number | null;
  float: number | null;
  marketCap: number | null;
  relativeVolumeDaily: number | null;
  relativeVolume5MinPct: number | null;
  shortInterest: number | null;
  direction: "up" | "down" | "flat";
};

export type ScanResult = {
  scannedAt: string;
  windowLabel: string;
  session: MarketSession;
  title: string;
  subtitle: string;
  filters: {
    minMarketCap: number;
    maxMarketCap: number;
    minChangeFromClosePct: number;
  };
  count: number;
  stocks: StockRow[];
};

export type SortKey = keyof Pick<
  StockRow,
  | "changeFromClosePct"
  | "symbol"
  | "price"
  | "volume"
  | "float"
  | "marketCap"
  | "relativeVolumeDaily"
  | "relativeVolume5MinPct"
  | "gapPct"
  | "shortInterest"
>;
