import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { z } from "zod";

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
// Low effort keeps answers fast enough for a live demo; raise in .env if quality needs it.
const EFFORT = (process.env.CLAUDE_EFFORT || "low") as "low" | "medium" | "high";

export type Source = "claude" | "cache" | "example";

/** True when the server can call Claude (API key or token in .env, or USE_CLAUDE=true for an `ant auth login` profile). */
export const canCallClaude = () =>
  !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.USE_CLAUDE === "true");

let client: Anthropic | null = null;

/**
 * Ask Claude for JSON that matches `schema`.
 * DEMO_MODE=true: answers are saved in data/cache and replayed, so the demo survives a dead Wi-Fi.
 * No credentials: returns `example` so the UI still works.
 */
export async function generateJSON<S extends z.ZodType>(
  schema: S,
  system: string,
  content: string | Anthropic.ContentBlockParam[],
  example: z.infer<S>,
): Promise<{ data: z.infer<S>; source: Source }> {
  const key = createHash("sha256").update(JSON.stringify({ MODEL, system, content })).digest("hex").slice(0, 20);
  const file = path.join(process.cwd(), "data", "cache", `${key}.json`);
  const demo = process.env.DEMO_MODE === "true";

  if (demo) {
    try {
      return { data: schema.parse(JSON.parse(await fs.readFile(file, "utf8"))), source: "cache" };
    } catch {
      /* not cached yet */
    }
  }
  if (!canCallClaude()) return { data: example, source: "example" };

  client ??= new Anthropic();
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system,
      messages: [{ role: "user", content }],
      output_config: { effort: EFFORT, format: zodOutputFormat(schema) },
    });
    if (res.stop_reason === "refusal") throw new Error("Claude declined this request. Try different wording.");
    if (res.parsed_output) {
      const data = res.parsed_output as z.infer<S>;
      if (demo) {
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, JSON.stringify(data, null, 2));
      }
      return { data, source: "claude" };
    }
  }
  throw new Error("Claude returned an answer we could not read. Please retry.");
}

/** Turn any error into a friendly JSON response for the UI. */
export function errorResponse(err: unknown) {
  let message = "Something went wrong. Please retry.";
  if (err instanceof Anthropic.RateLimitError) message = "Claude is busy (rate limit). Wait a few seconds and retry.";
  else if (err instanceof Anthropic.AuthenticationError) message = "The Anthropic API key in .env is missing or wrong.";
  else if (err instanceof Anthropic.APIConnectionError) message = "Cannot reach Claude. Check the Wi-Fi or turn on DEMO_MODE.";
  else if (err instanceof Anthropic.APIError) message = `Claude API error (${err.status}): ${err.message}`;
  else if (err instanceof Error) message = err.message;
  console.error("[api]", err);
  return Response.json({ error: message }, { status: 500 });
}
