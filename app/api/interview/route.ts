import { generateJSON, errorResponse } from "@/lib/claude";
import { INTERVIEW } from "@/lib/prompts";
import { InterviewTurn, exampleProfile } from "@/lib/types";

type Msg = { role: "coach" | "me"; text: string };

export async function POST(request: Request) {
  try {
    const { messages = [], language = "en-US" } = (await request.json()) as { messages: Msg[]; language?: string };
    const transcript = messages.map((m) => `${m.role === "coach" ? "COACH" : "PERSON"}: ${m.text}`).join("\n");
    const coachTurns = messages.filter((m) => m.role === "coach").length;
    const user = `Browser language: ${language}\nCoach turns so far: ${coachTurns}\n\nTranscript:\n${transcript}\n\nWrite the coach's next turn.`;

    const example = {
      reply: coachTurns >= 3 ? "Thank you, I have everything I need." : "Thanks! Which tools do you use most in a normal week?",
      done: coachTurns >= 3,
      profile: coachTurns >= 3 ? exampleProfile : null,
    };
    const { data, source } = await generateJSON(InterviewTurn, INTERVIEW, user, example);
    return Response.json({ ...data, source });
  } catch (err) {
    return errorResponse(err);
  }
}
