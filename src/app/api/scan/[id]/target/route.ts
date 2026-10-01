import { getScanTarget, repairScanTarget } from "@/lib/scans";
import { readScanBody, scanErrorResponse } from "@/lib/scan-validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const bytes = await getScanTarget(id);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return scanErrorResponse(error);
  }
}

export async function PUT(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const body = await readScanBody(request);
    await repairScanTarget(id, body.ownerEmail, body.target);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return scanErrorResponse(error);
  }
}
