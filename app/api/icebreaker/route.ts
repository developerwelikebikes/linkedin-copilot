import type Anthropic from "@anthropic-ai/sdk";
import { generateJSON, errorResponse } from "@/lib/claude";
import { ICEBREAKER } from "@/lib/prompts";
import { Icebreaker, exampleIcebreaker } from "@/lib/types";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

/** The image is sent to Claude and never stored. */
export async function POST(request: Request) {
  try {
    const { image, text = "", me = null, event = "" } = (await request.json()) as {
      image?: string; // data URL
      text?: string;
      me?: unknown;
      event?: string;
    };
    const content: Anthropic.ContentBlockParam[] = [];
    if (image) {
      const m = image.match(/^data:(image\/[a-z]+);base64,(.+)$/);
      if (!m || !IMAGE_TYPES.includes(m[1] as (typeof IMAGE_TYPES)[number])) throw new Error("Use a JPG, PNG or WebP image.");
      content.push({
        type: "image",
        source: { type: "base64", media_type: m[1] as (typeof IMAGE_TYPES)[number], data: m[2] },
      });
    } else if (text.trim().length < 20) {
      throw new Error("Add a photo of their profile or paste their profile text.");
    }
    content.push({
      type: "text",
      text: `${text ? `THEIR PROFILE (text):\n${text}\n\n` : "THEIR PROFILE: see the image above.\n\n"}MY CAREER PROFILE:\n${JSON.stringify(me ?? {}, null, 2)}${event ? `\n\nWhere we met: ${event}` : ""}`,
    });
    const { data, source } = await generateJSON(Icebreaker, ICEBREAKER, content, exampleIcebreaker);
    return Response.json({ ...data, starters: data.starters.slice(0, 3), source });
  } catch (err) {
    return errorResponse(err);
  }
}
