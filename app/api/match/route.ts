import { z } from "zod";
import { generateJSON, errorResponse } from "@/lib/claude";
import { MATCH } from "@/lib/prompts";
import { getEvent, listParticipants } from "@/lib/store";
import { rank, type Ranked } from "@/lib/match";
import { MatchNotes, type MatchNote, type Participant } from "@/lib/types";

const Body = z.object({ code: z.string().min(4).max(12), me: z.string().uuid() });

/** Without an API key: a plain but honest note built from the overlaps found in code. */
function fallbackNote({ p, s }: Ranked, eventName: string): MatchNote {
  const real = (xs: string[]) => xs.filter((h) => !h.includes("↔") && !h.startsWith("Both "));
  const topic = real(s.hits.goals)[0] ?? s.hits.skills[0] ?? s.hits.interests[0] ?? s.hits.common[0] ?? p.interests[0] ?? "AI";
  return {
    id: p.id,
    summary: [p.headline, p.company].filter(Boolean).join(" · ") || p.firstName,
    why: s.score
      ? `You overlap on ${[...real(s.hits.goals), ...s.hits.skills, ...s.hits.interests].slice(0, 3).join(", ") || topic}.`
      : `${p.firstName} brings a different view: ${p.headline}.`,
    starters: [
      `What got you into ${topic}?`,
      `What are you hoping to take home from ${eventName} today?`,
      `What is one thing about ${p.headline.split(",")[0] || "your work"} that most people get wrong?`,
    ],
    note: `Hi ${p.firstName}, great to meet you at ${eventName}! I'd love to stay in touch about ${topic}.`.slice(0, 299),
  };
}

const card = (p: Participant) => {
  const { id, firstName, headline, intention, skills, interests, lookingFor, offers, languages, city, company } = p;
  return { id, firstName, headline, intention, skills, interests, lookingFor, offers, languages, city, company };
};

/** Scores are computed in code for everyone; Claude writes why + icebreakers for my top 5 only. */
export async function POST(request: Request) {
  try {
    const { code, me } = Body.parse(await request.json());
    const ev = await getEvent(code.toUpperCase());
    if (!ev) return Response.json({ error: "This event does not exist or has ended." }, { status: 404 });
    const all = await listParticipants(ev.code);
    const mine = all.find((p) => p.id === me);
    if (!mine) return Response.json({ error: "Join the event first." }, { status: 404 });
    const top = rank(mine, all).slice(0, 5);
    if (!top.length) return Response.json({ notes: [], source: "example" });

    const prompt = `EVENT: ${ev.name}\n\nMY CARD:\n${JSON.stringify(card(mine))}\n\nMY TOP MATCHES (ranked in code):\n${JSON.stringify(
      top.map(({ p, s }) => ({ ...card(p), score: s.score, overlaps: s.hits })),
    )}`;
    const { data, source } = await generateJSON(MatchNotes, MATCH, prompt, {
      notes: top.map((r) => fallbackNote(r, ev.name)),
    });
    const ids = new Set(top.map((r) => r.p.id));
    const notes = data.notes
      .filter((n) => ids.has(n.id))
      .map((n) => ({ ...n, starters: n.starters.slice(0, 3), note: n.note.slice(0, 300) }));
    return Response.json({ notes, source });
  } catch (err) {
    return errorResponse(err);
  }
}
