import { getPlayground, updatePlayground } from "@/lib/playgrounds";
import { playgroundErrorResponse, readPlaygroundBody } from "@/lib/playground-validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const ownerEmail = new URL(request.url).searchParams.get("ownerEmail") ?? undefined;
    const playground = await getPlayground(id, ownerEmail);
    return Response.json({ playground }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return playgroundErrorResponse(error);
  }
}

export async function PUT(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const playground = await updatePlayground(id, await readPlaygroundBody(request));
    return Response.json({ playground });
  } catch (error) {
    return playgroundErrorResponse(error);
  }
}
