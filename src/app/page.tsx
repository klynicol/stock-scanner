import { ScannerApp } from "@/components/ScannerApp";
import { scanOvernightMovers } from "@/lib/scanner";
import type { ScanResult } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  let initialData: ScanResult | null = null;
  let initialError: string | null = null;

  try {
    initialData = await scanOvernightMovers();
  } catch (error) {
    initialError =
      error instanceof Error ? error.message : "Failed to scan stocks";
  }

  return <ScannerApp initialData={initialData} initialError={initialError} />;
}
