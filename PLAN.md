# LinkedIn Copilot: hackathon plan (1 day), team SMASH-D

> **Your career and networking secretary.** Talk for one minute. See how AI changes your job, get a LinkedIn profile recruiters find, post about it, and meet the right people at every event, with your follow-ups written for you.

**Combined plan (v4).** It merges v2 (career coach: Talk, Shift Radar, Profile Fix, Post, Icebreaker), v3 (event secretary: QR join, people map, follow-ups) and the research on scraping and auto-posting.

**Problem:**
1. People fear AI will change their job, and don't know how to show recruiters the skills they already have.
2. At events they meet the wrong people, or no one, and the day is wasted.

**Who it helps:** employees, juniors, career changers and newcomers to the German job market, and anyone who goes to events to grow their network.

**Event topics:** 3 *A digital secretary* (main), 2 *industry enablement*, 4 *the work nobody wants*. Tuesday's themes: *job uncertainty is the brake*, *knowledge before tools*.

Team page with roles and guides: https://claude.ai/artifact/PyUbc887KM6JPgx8CwuMpN

## Event rules (hard constraints)
- One public repo, link submitted by **16:45**. All code written today by us. MIT licence.
- No API keys, passwords, company data or real profiles in the repo. Secrets only in `.env`.
- Demo: 2 minutes + 30 s questions, no slides.

## The journey: one voice conversation, three moments

| Moment | Step | What the user gets | Status |
|---|---|---|---|
| **Know yourself** | 1. Talk | Voice interview (DE/EN/ES). Claude asks up to 3 questions out loud: your job, tasks, skills, **what you want from events and what you can offer** → `CareerProfile` | Built, add event questions |
| | 2. Shift Radar | Each task: AI will *automate / assist* / *stays human*, plus why. 3 skills to build with a first step. Suggested role. | Built |
| **Look great** | 3. Profile Fix | Your profile (paste or PDF) + 2–3 job ads **or the event description** → recruiter keywords, **score before and after (counted in code)**, rewritten headline, About, skills, bullets | Built, add event mode |
| | 4. Post Copilot | 3 posts with reach score: about your shift, "I'll be at…" before an event, recap after. Copy & open LinkedIn; **schedule via Metricool** (COULD) | Built, add types + Metricool |
| **Meet the right people** | 5. Event mode | Host shows a **QR** → guests join themselves with a card + consent → **people map** (you in the centre, rings by match, colour by reason) → person card: why to meet, 3 icebreakers, note < 300 characters | New |
| | 6. Icebreaker | Outside events: photo, screenshot or text of one person's profile (with their OK) → common ground, 3 icebreakers, note | Built |
| | 7. Follow-up | One message for each person you met + recap post | New, reuses Post |

## Decisions on data, scraping and posting
- **No scraping of other people.** LinkedIn's User Agreement forbids it: the US court in *hiQ v. LinkedIn* found a breach, and hiQ was barred from scraping. GDPR also has no legal basis for profiling attendees without consent (Art. 6, 14). People **join themselves** through the QR.
- **Apify**: not in the product. A possible COULD, **off by default**: autofill only from the guest's **own** LinkedIn URL, after they tick consent. This still breaks LinkedIn's terms, so autofill from photo, PDF or text comes first.
- **"Connections"** means common ground we can see (city, language, company, school, offer ↔ need), not LinkedIn connections. We say so in the demo.
- **Posting**:
  1. Default: copy & open LinkedIn. Works now, no risk.
  2. COULD for the demo: "Schedule with Metricool" on Hans's account. Paid plan; API token only in `.env`; the user presses the button.
  3. Roadmap: official **Sign In with LinkedIn + Share on LinkedIn** (`w_member_social`, `POST /rest/posts`), so each user posts to their own profile.
- **Never**: automated messages, connection requests or comments to other people.
- **Storage**:
  - Career data stays in the browser (localStorage).
  - Event cards live in a shared store (Supabase, with an in-memory fallback): only the fields the guest chose, deleted 24 h after the event.

## Matching (event mode)
The score for (me, them), from 0 to 100, is computed in `lib/match.ts` with no AI:

| Part | Points |
|---|---|
| Their *can offer* ↔ my *looking for*, and the reverse | 40 |
| Shared or complementary skills; Shift Radar "skills to build" count as *looking for* | 25 |
| Shared interests | 25 |
| Common ground (language, city, company, school) | 10 |

**Claude works only on the top 5:** why to meet, 3 icebreakers and a note, using the same schema as the Icebreaker.

## Modules and priorities

| # | Module | Priority | Role |
|---|---|---|---|
| 1 | Talk: voice → CareerProfile (+ event goals) | MUST | A, E |
| 2 | Profile Fix, score before/after (job ads or event text) | MUST | E |
| 3 | Event: host QR + join card with consent | MUST | C |
| 4 | Event: match score + Claude top 5 | MUST | A |
| 5 | Event: people map + person card | MUST | D |
| 6 | Shared store + Vercel deploy | MUST | B |
| 7 | Demo mode: cache + 10 made-up guests | MUST | F |
| 8 | Shift Radar in the flow | SHOULD | E |
| 9 | Post Copilot: before/after-event types | SHOULD | E |
| 10 | Follow-up page | SHOULD | E |
| 11 | Icebreaker (single person) | SHOULD (built) | C |
| 12 | Schedule with Metricool | COULD | B |
| 13 | Profile PDF upload | COULD | C |
| 14 | Map filter chips | COULD | D |
| 15 | Apify autofill of own profile (consent, off by default) | COULD | B |
| 16 | Sign in with LinkedIn + posting API | Roadmap | |

## Architecture
- **Built:**
  - Next.js 16 (App Router, TS, Tailwind v4), Claude API (`@anthropic-ai/sdk`, Zod structured outputs, vision);
  - Web Speech API;
  - routes `/api/interview`, `/api/radar`, `/api/profile`, `/api/generate`, `/api/icebreaker`;
  - pages `/talk`, `/radar`, `/profile`, `/post`, `/icebreaker`.
- **New:**

| Piece | File |
|---|---|
| Shared store | `lib/store.ts` (Supabase + in-memory) |
| Events + join API | `app/api/events/route.ts`, `app/api/events/[code]/participants/route.ts` |
| Match API | `app/api/match/route.ts`, `lib/match.ts`, `MATCH` prompt |
| Host page (QR via `qrcode` npm) | `app/host/page.tsx` |
| Join page | `app/e/[code]/page.tsx` |
| People map | `app/e/[code]/map/page.tsx` |
| Follow-up page | `app/e/[code]/after/page.tsx` |
| Metricool (COULD) | `app/api/schedule/route.ts` |
| Demo guests | `data/seed/event.json` (fictional) |

- **Env vars:** `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `CLAUDE_EFFORT`, `DEMO_MODE`, `SUPABASE_URL`, `SUPABASE_KEY`, `METRICOOL_TOKEN` (optional).

## Contract (`lib/types.ts`)
```ts
CareerProfile { name, currentRole, years, tasks[], skills[], languages[], targetRole?,
                interests[], lookingFor[], offers[] }            // new: last 3
ShiftRadar    { summary, tasks[{task, verdict, why}], skillsToBuild[3]{skill, firstStep}, suggestedRole }
ProfileAudit  { keywords[], missingKeywords[], stillMissing[], score, newScore, headline, about, skills[], bullets[] }
PostVersion   { format, hook, body, cta, hashtags[], score, scoreReason }   // x3
Icebreaker    { personName, headline, commonGround[], starters[3], connectionNote }
EventInfo     { code, name, host, createdAt, expiresAt }
Participant   { id, eventCode, firstName, headline, skills[], interests[], lookingFor[], offers[],
                languages[], city?, company?, linkedinUrl?, consentAt, demo? }
Match         { participantId, score, reason: 'skills'|'interests'|'goals', breakdown, why?, starters?, note? }
```

## Roles (6 people)
| Role | Owns | Done when |
|---|---|---|
| **A. Captain + AI** | `lib/prompts/`, match prompt, Talk event questions, demo voice | Good answers on demo data |
| **B. Backend + deploy** | `lib/store.ts`, `app/api/events/`, deploy, `.env`, Metricool | A phone on another network can join |
| **C. Host + join** | `app/host/`, `app/e/[code]/page.tsx`, icebreaker, PDF upload | Scan to joined in under 30 s |
| **D. People map** | `app/e/[code]/map/`, `components/map/` | Great on projector and phone |
| **E. Career flow** | `app/talk/`, `app/radar/`, `app/profile/`, `app/post/`, `app/e/[code]/after/` | Talk → radar → profile → post → follow-up works |
| **F. Demo + quality** | `data/seed/`, `DEMO.md`, README, backup video, 3-phone test | Demo runs 3× without help |

Everyone runs `git pull` first and edits only their own files.

## Schedule (from now)
| Time | What |
|---|---|
| until 11:00 | Agree this plan, pick roles, Supabase project, demo guests |
| 11:00–12:30 | Store + events API, host QR, join card, match score, map skeleton, Talk event questions |
| **12:30** | **First Vercel deploy**, phones join |
| 13:00–14:30 | Claude top 5, person card, Profile Fix event mode, post types, follow-up page |
| 14:30–15:15 | Polish, demo cache, COULDs (Metricool first) |
| 15:15–16:00 | Rehearse 3×, record backup video |
| 16:15 / **16:45** | Code freeze, security check / **submit repo link** |

## Demo (2:00)
| Time | What |
|---|---|
| 0:00 | "Who here met everyone they should have met today? And who knows what AI will do to their job?" |
| 0:15 | Hans talks to the app for 20 s; Claude asks back out loud |
| 0:35 | Shift Radar flash: what AI takes, what stays human, 3 skills |
| 0:50 | Profile Fix for this event: score 41 → 83, new headline |
| 1:05 | QR on screen, **the jury scans it**, their dots appear on the people map live |
| 1:30 | Tap the top match: why, icebreaker, note. Follow-up + recap post (scheduled with Metricool if built) |
| 1:45 | Privacy: people join themselves, no scraping, deleted after 24 h. Built by 6 people with Claude Code today |

## Cut if late (in this order)
Apify → Metricool → filter chips → PDF upload → follow-up page → Radar in the demo → Supabase (in-memory on a laptop hotspot).

## Roadmap (after today)
Sign In with LinkedIn + posting API · badge QR for organisers and an event dashboard · German job-market mode (Anerkennung, German CV) · team version for companies and Bavarian industries.

## Backup option
**Behördenbrief helper:** photo of an official German letter → plain explanation in your language, deadlines (calendar file) and a draft reply in German.
