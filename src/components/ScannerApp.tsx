"use client";

import { useState } from "react";
import { ScannerTable } from "@/components/ScannerTable";
import { formatCompactNumber } from "@/lib/format";
import type { ScanResult } from "@/lib/types";

type Props = {
  initialData: ScanResult | null;
  initialError: string | null;
};

export function ScannerApp({ initialData, initialError }: Props) {
  const [data, setData] = useState<ScanResult | null>(initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/scan", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Scan failed");
      }
      setData(payload as ScanResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  const title = data?.title ?? "Pre-Market Movers";
  const subtitle =
    data?.subtitle ??
    "Overnight / pre-market change from prior close";

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-5 sm:px-6">
      <header className="flex flex-col gap-3 border-b border-[#1e3a5f] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-[family-name:var(--font-display)] text-xs tracking-[0.18em] text-[#7ea2c9] uppercase">
            Morning Pre-Market Scanner
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#eef4fb] sm:text-3xl">
            {title}
            {data ? (
              <span className="ml-2 text-lg font-medium text-[#9bb4d0] sm:text-xl">
                : {data.windowLabel}
              </span>
            ) : null}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9bb4d0]">
            {subtitle}. Showing names between{" "}
            <span className="text-[#d7e6f7]">
              {formatCompactNumber(100_000_000)}–
              {formatCompactNumber(90_000_000_000)}
            </span>{" "}
            market cap up more than{" "}
            <span className="text-[#d7e6f7]">4%</span> in extended hours from
            the last regular close — not the regular-session day change.
          </p>
          {data?.session === "pre" ? null : (
            <p className="mt-1 text-xs text-[#7ea2c9]">
              Best used 4:00–9:30 AM ET when pre-market quotes are live.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {data && (
            <span className="text-sm text-[#8eb0d4]">
              {data.count} names · scanned{" "}
              {new Date(data.scannedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="rounded-sm bg-[#1f6feb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#388bfd] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Scanning…" : "Refresh Scan"}
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-sm border border-[#7f1d1d] bg-[#2a1215] px-4 py-3 text-sm text-[#fecaca]">
          {error}
        </div>
      )}

      {data ? (
        <ScannerTable stocks={data.stocks} />
      ) : (
        <div className="rounded-sm border border-[#1e3a5f] bg-[#0b1524] px-4 py-16 text-center text-[#9bb4d0]">
          No scan data yet. Hit Refresh Scan to load overnight movers.
        </div>
      )}
    </div>
  );
}
