"use client";

import { useMemo, useState } from "react";
import {
  formatCompactNumber,
  formatPercent,
  formatPrice,
  formatRatio,
} from "@/lib/format";
import {
  floatHeatmapStyle,
  gainCellStyle,
  heatmapStyle,
} from "@/lib/heatmap";
import type { SortKey, StockRow } from "@/lib/types";

type Props = {
  stocks: StockRow[];
};

type SortDir = "asc" | "desc";

const COLUMNS: Array<{ key: SortKey; label: string; align?: "left" | "right" }> = [
  { key: "changeFromClosePct", label: "Change From Close (%)", align: "right" },
  { key: "symbol", label: "Symbol / News", align: "left" },
  { key: "price", label: "Price", align: "right" },
  { key: "volume", label: "Volume", align: "right" },
  { key: "float", label: "Float", align: "right" },
  { key: "relativeVolumeDaily", label: "Relative Volume (Daily Rate)", align: "right" },
  { key: "relativeVolume5MinPct", label: "Relative Volume (5 min %)", align: "right" },
  { key: "gapPct", label: "Gap (%)", align: "right" },
  { key: "shortInterest", label: "Short Interest", align: "right" },
];

function compareValues(
  a: StockRow,
  b: StockRow,
  key: SortKey,
  dir: SortDir,
): number {
  const av = a[key];
  const bv = b[key];

  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;

  let result = 0;
  if (typeof av === "string" && typeof bv === "string") {
    result = av.localeCompare(bv);
  } else {
    result = Number(av) - Number(bv);
  }
  return dir === "asc" ? result : -result;
}

export function ScannerTable({ stocks }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("changeFromClosePct");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sorted = useMemo(() => {
    return [...stocks].sort((a, b) => compareValues(a, b, sortKey, sortDir));
  }, [stocks, sortKey, sortDir]);

  const volumes = stocks.map((s) => s.volume);
  const shorts = stocks.map((s) => s.shortInterest);

  function onHeaderClick(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
      return;
    }
    setSortKey(key);
    setSortDir(key === "symbol" ? "asc" : "desc");
  }

  return (
    <div className="overflow-auto rounded-sm border border-[#1e3a5f] bg-[#0b1524]">
      <table className="min-w-full border-collapse text-[13px] leading-tight">
        <thead>
          <tr className="bg-[#12325a] text-[#d7e6f7]">
            {COLUMNS.map((col) => {
              const active = sortKey === col.key;
              return (
                <th
                  key={col.key}
                  className={`whitespace-nowrap border-b border-[#1e3a5f] px-3 py-2.5 font-semibold ${
                    col.align === "left" ? "text-left" : "text-right"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onHeaderClick(col.key)}
                    className="inline-flex items-center gap-1.5 hover:text-white"
                  >
                    <span>{col.label}</span>
                    <span className="text-[10px] text-[#8eb0d4]">
                      {active ? (sortDir === "desc" ? "▼" : "▲") : "▼"}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={row.symbol}
              className="border-b border-[#15263d] text-[#e8eef7] hover:bg-[#122338]"
            >
              <td
                className="px-3 py-1.5 text-right tabular-nums"
                style={gainCellStyle(row.changeFromClosePct)}
              >
                {formatPercent(row.changeFromClosePct)}
              </td>
              <td className="px-3 py-1.5 text-left">
                <a
                  href={`https://finance.yahoo.com/quote/${encodeURIComponent(row.symbol)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#f3f7fc] underline decoration-[#5b7ea3] underline-offset-2 hover:text-white"
                  title={row.name ?? row.symbol}
                >
                  {row.direction === "up" && (
                    <span className="text-[#22c55e]" aria-hidden>
                      ▲
                    </span>
                  )}
                  {row.direction === "down" && (
                    <span className="text-[#ef4444]" aria-hidden>
                      ▼
                    </span>
                  )}
                  {row.symbol}
                </a>
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums">
                {formatPrice(row.price)}
              </td>
              <td
                className="px-3 py-1.5 text-right tabular-nums"
                style={heatmapStyle(row.volume, volumes, 210)}
              >
                {formatCompactNumber(row.volume)}
              </td>
              <td
                className="px-3 py-1.5 text-right tabular-nums"
                style={floatHeatmapStyle(row.float)}
              >
                {formatCompactNumber(row.float)}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums">
                {formatRatio(row.relativeVolumeDaily)}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums">
                {formatPercent(row.relativeVolume5MinPct)}
              </td>
              <td
                className="px-3 py-1.5 text-right tabular-nums"
                style={gainCellStyle(row.gapPct)}
              >
                {formatPercent(row.gapPct)}
              </td>
              <td
                className="px-3 py-1.5 text-right tabular-nums"
                style={heatmapStyle(row.shortInterest, shorts, 215)}
              >
                {formatCompactNumber(row.shortInterest)}
              </td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td
                colSpan={COLUMNS.length}
                className="px-4 py-10 text-center text-[#9bb4d0]"
              >
                No stocks matched the current filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
