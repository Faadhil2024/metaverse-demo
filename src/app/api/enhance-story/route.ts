import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const story = String(body?.story ?? "").trim();
  const title = String(body?.title ?? "").trim();

  if (story.length < 10) {
    return NextResponse.json({ error: "Write a few words about your product first." }, { status: 400 });
  }
  if (story.length > 4000) {
    return NextResponse.json({ error: "Please keep your description under 4,000 characters." }, { status: 400 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "AI enhancement isn't configured yet (missing ANTHROPIC_API_KEY)." }, { status: 503 });
  }

  try {
    const client = new Anthropic();
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 600,
      system:
        "You are a copywriter for an AR product showcase platform. Rewrite the seller's plain-language product description as warm, engaging, story-driven marketing copy in 2-3 short paragraphs. Keep every factual claim the seller made and do not invent specifications, materials, prices, or awards. Write in the second person where natural. Return only the copy — no title, no preamble, no markdown.",
      messages: [
        {
          role: "user",
          content: `${title ? `Product: ${title}\n\n` : ""}Seller's description:\n${story}`,
        },
      ],
    });

    const enhanced = message.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    if (!enhanced) throw new Error("Empty response");
    return NextResponse.json({ enhanced });
  } catch (err) {
    console.error("[enhance-story]", err);
    return NextResponse.json({ error: "Couldn't enhance the story right now. Please try again." }, { status: 502 });
  }
}
