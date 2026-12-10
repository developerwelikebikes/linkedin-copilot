import { z } from "zod";
import { addParticipant, getEvent, removeParticipant } from "@/lib/store";
import { errorResponse } from "@/lib/claude";
import { ParticipantInput } from "@/lib/types";

/** A guest joins with the card they chose to share. Consent is required. */
export async function POST(request: Request, ctx: RouteContext<"/api/events/[code]/participants">) {
  try {
    const { code } = await ctx.params;
    const ev = await getEvent(code.toUpperCase());
    if (!ev) return Response.json({ error: "This event does not exist or has ended." }, { status: 404 });
    const parsed = ParticipantInput.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Check your card." }, { status: 400 });
    const { consent: _consent, ...card } = parsed.data;
    const p = await addParticipant(ev.code, card);
    return Response.json(p);
  } catch (err) {
    return errorResponse(err);
  }
}

/** Leave the event: the card is deleted. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/events/[code]/participants">) {
  try {
    const { code } = await ctx.params;
    const { id } = z.object({ id: z.string().uuid() }).parse(await request.json());
    await removeParticipant(code.toUpperCase(), id);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
