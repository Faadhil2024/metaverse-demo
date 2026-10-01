import { createPlayground, listPlaygrounds } from "@/lib/playgrounds";
import { PlaygroundError, playgroundErrorResponse, readPlaygroundBody } from "@/lib/playground-validation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const ownerEmail = params.get("ownerEmail") ?? undefined;
    const rawLimit = params.get("limit");
    if (rawLimit !== null && !/^[1-9]\d*$/.test(rawLimit)) throw new PlaygroundError("Limit must be a positive integer.");
    const limit = rawLimit === null ? undefined : Number(rawLimit);
    return Response.json({ playgrounds: await listPlaygrounds({ ownerEmail, limit }) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return playgroundErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const playground = await createPlayground(await readPlaygroundBody(request));
    return Response.json({ playground }, { status: 201 });
  } catch (error) {
    return playgroundErrorResponse(error);
  }
}
