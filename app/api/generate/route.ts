import { generateJSON, errorResponse } from "@/lib/claude";
import { POSTS } from "@/lib/prompts";
import { Posts, examplePosts } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { profile, radar, language = "English", idea = "" } = await request.json();
    const user = `Language: ${language}\n${idea ? `Extra idea from the person: ${idea}\n` : ""}\nCareerProfile:\n${JSON.stringify(profile, null, 2)}\n\nShift Radar:\n${JSON.stringify(radar, null, 2)}`;
    const { data, source } = await generateJSON(Posts, POSTS, user, { versions: examplePosts });
    return Response.json({ versions: data.versions.slice(0, 3), source });
  } catch (err) {
    return errorResponse(err);
  }
}
