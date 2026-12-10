# Plan v3 (proposal): LinkedIn Copilot, your event secretary

> Status: proposal for the team to decide. Builds on Plan v2 (PLAN.md) and reuses the code already in the repo.

## Problem
You go to an event unprepared, you don't find the right people, and the day is wasted.

## Solution
A **digital secretary** for events (Dan's topic 3: *A digital secretary*).

| When | What it does | Reuses from v2 |
|---|---|---|
| **Before** | Voice talk: who you are, what you want from this event. Improves your LinkedIn profile for this event. Writes an "I'll be at…" post. | `/talk`, `/profile`, `/post` (almost as is) |
| **During** | Scan the host's QR code and join the event. See a **people map** of who is there, ranked by skills, interests and goals. Tap a person: why to meet, 3 icebreakers, intro note. | `/icebreaker` logic, `ScoreRing`, `keywordScore` |
| **After** | Follow-up message for each person you met, and a recap post. | `/post`, icebreaker note |

Shift Radar leaves the demo. Its code stays, and its "skills to build" become one input for matching.

## How the QR flow works (and stays legal)
LinkedIn does not let us read other people's profiles or connections, and scraping is against its terms. So **people join themselves**:

1. The host opens `/host`, types the event name, and gets a **QR code** and a short code (e.g. `IMPACT1`).
2. A guest scans it and lands on `/e/IMPACT1`.
3. **Join card:** first name, headline, skills, interests, "looking for", "can offer", and an optional LinkedIn URL. It is filled automatically from their Before talk, or from a photo or text of their own profile (reuses the icebreaker image reading). The guest edits it and ticks **"Show my card to people at this event"**.
4. The guest then sees the **people map**.
5. Event data is deleted 24 hours after the event. Only what each guest chose to share is stored (DSGVO).

"Connections" means common ground we can see: same company, school, city or language, or a match between "can offer" and "looking for". It does **not** mean LinkedIn connections. We say that honestly in the demo.

## Matching (honest score, counted in code)
For each pair (me, them), score 0–100:

- 40: their *can offer* matches my *looking for*, and the reverse
- 25: shared or complementary skills
- 25: shared interests
- 10: common ground (language, city, company, school)

The score is computed in `lib/match.ts`, with no AI, so it is fast and explainable. **Claude only works on my top 5**: one line on why to meet, 3 icebreakers, and a connection note under 300 characters. That keeps it quick and cheap.

## People map (the "graphic")
An SVG radial map with **me in the centre**.

- **Rings:** inner = strong match (≥70), middle = good (40–69), outer = everyone else.
- **Node colour = main reason:** teal for skills, yellow for interests, blue for goals.
- **Filter chips:** Skills / Interests / Goals re-sort the map live.
- **Tap a node:** a card with the score ring, why, 3 icebreakers, the note, *Copy*, and *Open LinkedIn*.

The "Top 5 to meet" list sits under the map, so it also works on a phone.

## Architecture changes
| New | File | Notes |
|---|---|---|
| Shared store | `lib/store.ts` | Interface + 2 implementations: **Supabase** (one `events` and one `participants` table, keys in `.env`) and an **in-memory fallback** for local dev and demo. |
| Events API | `app/api/events/route.ts`, `app/api/events/[code]/participants/route.ts` | Create event; join (validates consent); list participants of the event |
| Match API | `app/api/match/route.ts` | Code score for everyone, then Claude for the top 5 (new `MATCH` prompt, Zod schema `Matches`) |
| Host page | `app/host/page.tsx` | QR via the `qrcode` npm package, big code, live participant count |
| Join page | `app/e/[code]/page.tsx` | Join card + consent |
| Map page | `app/e/[code]/map/page.tsx` | SVG people map + top 5 + person card |
| After page | `app/e/[code]/after/page.tsx` | Follow-ups + recap post (reuses `/api/generate` with an `event` field) |
| Types | `lib/types.ts` | `EventInfo`, `Participant`, `Match`; `CareerProfile` gets `lookingFor[]`, `offers[]`, `interests[]` |
| Talk prompt | `lib/prompts` | Interview also asks "What do you want from this event? What can you offer?" |

**Deploy is now required:** guests' phones must reach the app, so deploy to Vercel early (by 12:30). The laptop-only fallback is a phone hotspot with the laptop's IP address.

## Seed data for the demo
`data/seed/event.json` holds 10 **fictional** participants (varied skills and goals), so the map is full even if only a few people scan. Real teammates and the jury scan live on top of that. Mark seeded people with a small "demo" tag.

## Roles (6 people)
| Role | Owns | Done when |
|---|---|---|
| A. Captain + AI | Match prompt, Claude top-5 reasons, icebreakers, Talk prompt update | `/api/match` returns good reasons on the seed data |
| B. Backend + deploy | `lib/store.ts` (Supabase + memory), events/join APIs, Vercel deploy, `.env` | A phone on another network can join |
| C. Host + join | `/host` with QR, `/e/[code]` join card, autofill from profile/photo, consent | Scan → card → joined in < 30 s |
| D. People map | SVG map, rings, colours, filters, person card | Map looks great on the projector and the phone |
| E. Before + after | Talk asks event goals, Profile Fix uses the event description as "job ad", pre-event post, after-event follow-ups | Full before → after loop works |
| F. Demo + quality | Seed data, demo script, rehearsals, backup video, README, test on 3 phones | Demo runs 3× without help |

Pairs share a role if needed. Everyone runs `git pull` first and works only in their own files.

## Schedule (from now)
| Time | What |
|---|---|
| until 11:00 | Decide v3, pick roles, B creates the Supabase project, F writes the seed data |
| 11:00–12:30 | Core: store, events + join APIs, host QR, code score, map skeleton |
| 12:30 | **First Vercel deploy**, phones join |
| 13:00–14:30 | Claude top 5, person card, Before changes, After page |
| 14:30–15:15 | Polish for the projector, demo mode/cache, edge cases (empty event, no consent) |
| 15:15–16:00 | Rehearse the demo 3×, record the backup video |
| 16:15 | Code freeze. **16:45 submit the repo link** |

## Demo (2 min)
1. **(20 s) Problem:** "Who here met everyone they should have met today?"
2. **(30 s) Before:** Hans talks for 20 s → profile improved for this event (score 40 → 82).
3. **(40 s) During:** a QR on screen, **the jury scans it**, their cards appear on the map live. Tap the top match: why, icebreaker, note.
4. **(20 s) After:** one-tap follow-up and recap post.
5. **(10 s) Close:** "Privacy: people join themselves, only what they choose to share, deleted after 24 h."

## Cut if late (in this order)
After page → filter chips → photo autofill on join → Supabase (keep in-memory and run on the laptop hotspot).

## Must not break
- No API keys or real personal data in the repo; seed data is fictional.
- Consent before anyone is visible; no scraping and no automated LinkedIn messages: the user copies and sends.
