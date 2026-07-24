import type { CSSProperties } from "react";

export function heatmapStyle(
  value: number | null,
  values: Array<number | null>,
  hue: number,
): CSSProperties {
  if (value == null) return {};

  const numeric = values.filter((v): v is number => v != null && v > 0);
  if (numeric.length === 0) return {};

  const min = Math.min(...numeric);
  const max = Math.max(...numeric);
  if (max === min) {
    return { backgroundColor: `hsla(${hue}, 55%, 28%, 0.85)` };
  }

  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const lightness = 38 - t * 18;
  const alpha = 0.45 + t * 0.45;
  return {
    backgroundColor: `hsla(${hue}, 60%, ${lightness}%, ${alpha})`,
  };
}

export function floatHeatmapStyle(value: number | null): CSSProperties {
  if (value == null) return {};

  // Lower float = hotter (more squeezable / volatile) — cyan to mint.
  if (value < 5_000_000) {
    return { backgroundColor: "rgba(34, 197, 94, 0.55)", color: "#04120a" };
  }
  if (value < 20_000_000) {
    return { backgroundColor: "rgba(45, 212, 191, 0.55)", color: "#042f2e" };
  }
  if (value < 100_000_000) {
    return { backgroundColor: "rgba(56, 189, 248, 0.4)", color: "#e8f6ff" };
  }
  return {};
}

export function gainCellStyle(value: number | null): CSSProperties {
  if (value == null) return {};
  if (value > 0) {
    return {
      backgroundColor: "#1f9d4a",
      color: "#ffffff",
      fontWeight: 600,
    };
  }
  if (value < 0) {
    return {
      backgroundColor: "#c0392b",
      color: "#ffffff",
      fontWeight: 600,
    };
  }
  return {};
}
