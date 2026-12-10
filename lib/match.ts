import type { Intention, Participant, Reason } from "./types";

/**
 * The match score, counted in code (no AI) so it is fast, repeatable and explainable.
 *   goals      40  their offers <-> my lookingFor, both ways; job seeker <-> hiring
 *   skills     25  shared skills
 *   interests  25  shared interests
 *   common     10  shared languages, same city, same company
 */
export const WEIGHTS: Record<Reason, number> = { goals: 40, skills: 25, interests: 25, common: 10 };
// How many hits give full points for each part.
const FULL: Record<Reason, number> = { goals: 2, skills: 3, interests: 2, common: 2 };

export type Card = Pick<Participant, "skills" | "interests" | "lookingFor" | "offers" | "languages" | "city" | "company"> & {
  intention?: Intention;
};

/** Intentions that fit together: a job seeker and someone hiring, two people looking for partners. */
function intentionFit(a?: Intention, b?: Intention): string[] {
  if (!a || !b) return [];
  if ((a === "job" && b === "hiring") || (a === "hiring" && b === "job")) return ["Job seeker ↔ hiring"];
  if (a === "partners" && b === "partners") return ["Both look for partners"];
  return [];
}

export type Score = {
  score: number;
  reason: Reason;
  parts: Record<Reason, number>;
  /** The overlapping phrases, to show "why" without AI. */
  hits: Record<Reason, string[]>;
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim();

/** Two phrases match if they are equal, or one contains the other as whole words ("automation" ~ "process automation"). */
function same(a: string, b: string) {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  return short.length >= 3 && ` ${long} `.includes(` ${short} `);
}

/** Phrases of `a` that match something in `b` (deduplicated, original wording of `b`). */
export function overlap(a: string[] = [], b: string[] = []) {
  const out: string[] = [];
  for (const y of b) if (a.some((x) => same(x, y)) && !out.some((o) => same(o, y))) out.push(y);
  return out;
}

export function scorePair(me: Card, them: Card): Score {
  const hits: Record<Reason, string[]> = {
    goals: [
      ...intentionFit(me.intention, them.intention),
      ...overlap(me.lookingFor, them.offers),
      ...overlap(them.lookingFor, me.offers),
    ],
    skills: overlap(me.skills, them.skills),
    interests: overlap(me.interests, them.interests),
    common: [
      ...overlap(me.languages, them.languages).filter((l) => norm(l) !== "english"),
      ...(me.city && them.city && same(me.city, them.city) ? [them.city] : []),
      ...(me.company && them.company && same(me.company, them.company) ? [them.company] : []),
    ],
  };
  const parts = Object.fromEntries(
    (Object.keys(WEIGHTS) as Reason[]).map((r) => [r, Math.round(WEIGHTS[r] * Math.min(1, hits[r].length / FULL[r]))]),
  ) as Record<Reason, number>;
  const score = Math.min(100, Object.values(parts).reduce((a, b) => a + b, 0));
  // Main reason = the part that is fullest relative to its weight (common ground only wins if nothing else hits).
  const reason = (["goals", "skills", "interests", "common"] as Reason[]).reduce((best, r) =>
    parts[r] / WEIGHTS[r] > parts[best] / WEIGHTS[best] && (r !== "common" || parts[best] === 0) ? r : best,
  );
  return { score, reason, parts, hits };
}

export type Ranked = { p: Participant; s: Score };

export function rank(me: Participant, all: Participant[]): Ranked[] {
  return all
    .filter((p) => p.id !== me.id)
    .map((p) => ({ p, s: scorePair(me, p) }))
    .sort((a, b) => b.s.score - a.s.score || a.p.firstName.localeCompare(b.p.firstName));
}

export const REASON_LABEL: Record<Reason, string> = {
  goals: "Goals match",
  skills: "Same skills",
  interests: "Same interests",
  common: "Common ground",
};
