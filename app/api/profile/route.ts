import { generateJSON, errorResponse } from "@/lib/claude";
import { KEYWORDS, REWRITE } from "@/lib/prompts";
import { keywordScore } from "@/lib/score";
import { Keywords, ProfileRewrite, exampleAudit, type ProfileAudit } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { profileText = "", jobAds = [], profile = null, targetRole = "" } = (await request.json()) as {
      profileText: string;
      jobAds: string[];
      profile: unknown;
      targetRole?: string;
    };
    const ads = jobAds.map((a) => a.trim()).filter(Boolean);
    if (profileText.trim().length < 40) throw new Error("Paste your LinkedIn profile text first (or upload the PDF).");
    if (!ads.length) throw new Error("Paste at least one job ad for your target role.");

    // 1. What recruiters search for, taken from real job ads.
    const kw = await generateJSON(
      Keywords,
      KEYWORDS,
      `Target role: ${targetRole || "see ads"}\n\n${ads.map((a, i) => `--- JOB AD ${i + 1} ---\n${a}`).join("\n\n")}`,
      { keywords: exampleAudit.keywords },
    );
    const keywords = kw.data.keywords.slice(0, 15);

    // 2. Score before, counted in code.
    const before = keywordScore(profileText, keywords);

    // 3. Rewrite with Claude.
    const rw = await generateJSON(
      ProfileRewrite,
      REWRITE,
      `CURRENT PROFILE TEXT:\n${profileText}\n\nCAREER PROFILE:\n${JSON.stringify(profile)}\n\nTARGET ROLE: ${targetRole}\nRECRUITER KEYWORDS (most important first): ${keywords.join(", ")}\nCURRENTLY MISSING: ${before.missing.join(", ")}`,
      exampleAudit,
    );

    // 4. Score after, on exactly what the person would paste into LinkedIn.
    const after = keywordScore([rw.data.headline, rw.data.about, rw.data.skills.join(", "), rw.data.bullets.join("\n")].join("\n"), keywords);

    const audit: ProfileAudit = {
      ...rw.data,
      keywords,
      missingKeywords: before.missing,
      stillMissing: after.missing,
      score: before.score,
      newScore: after.score,
    };
    return Response.json({ ...audit, source: rw.source });
  } catch (err) {
    return errorResponse(err);
  }
}
