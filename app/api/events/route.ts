import { z } from "zod";
import { createEvent, storageKind } from "@/lib/store";
import { errorResponse } from "@/lib/claude";

const Body = z.object({
  name: z.string().trim().min(2).max(80),
  host: z.string().trim().max(60).default(""),
  demoGuests: z.boolean().default(true),
});

/** Host creates an event and gets its short code for the QR. */
export async function POST(request: Request) {
  try {
    const parsed = Body.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: "Give the event a name." }, { status: 400 });
    const ev = await createEvent(parsed.data.name, parsed.data.host, parsed.data.demoGuests);
    return Response.json({ ...ev, storage: storageKind() });
  } catch (err) {
    return errorResponse(err);
  }
}
