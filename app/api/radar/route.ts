import { generateJSON, errorResponse } from "@/lib/claude";
import { RADAR } from "@/lib/prompts";
import { CareerProfile, ShiftRadar, exampleRadar } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { profile } = await request.json();
    const p = CareerProfile.parse(profile);
    const { data, source } = await generateJSON(ShiftRadar, RADAR, `CareerProfile:\n${JSON.stringify(p, null, 2)}`, exampleRadar);
    return Response.json({ ...data, source });
  } catch (err) {
    return errorResponse(err);
  }
}
