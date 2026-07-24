import { scanOvernightMovers } from "@/lib/scanner";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await scanOvernightMovers();
    return Response.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to scan stocks";
    return Response.json({ error: message }, { status: 500 });
  }
}
