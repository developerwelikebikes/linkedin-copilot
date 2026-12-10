import { getEvent, listParticipants } from "@/lib/store";
import { errorResponse } from "@/lib/claude";

/** Event info + the cards guests chose to share. */
export async function GET(_req: Request, ctx: RouteContext<"/api/events/[code]">) {
  try {
    const { code } = await ctx.params;
    const ev = await getEvent(code.toUpperCase());
    if (!ev) return Response.json({ error: "This event does not exist or has ended." }, { status: 404 });
    return Response.json({ event: ev, participants: await listParticipants(ev.code) });
  } catch (err) {
    return errorResponse(err);
  }
}
