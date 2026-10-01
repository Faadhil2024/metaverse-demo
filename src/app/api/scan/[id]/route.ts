import { getScanProduct } from "@/lib/scans";
import { scanErrorResponse } from "@/lib/scan-validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const product = await getScanProduct(id);
    return Response.json({ product }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return scanErrorResponse(error);
  }
}
