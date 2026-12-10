# LinkedIn Copilot - hackathon plan (1 day) - team SMASH-H

> **A career coach you talk to:** see how AI changes your job, fix your LinkedIn for recruiters, post about it, and break the ice with anyone you meet.

**Problem (one sentence):** People fear AI will change their job, and don't know how to show recruiters the skills they already have.

**Who it helps:** employees, juniors, career changers and newcomers to the German job market.

**Event topics it answers:** 2 (industry and juniors get started with AI), 3 (digital secretary), 4 (the work nobody wants). Tuesday's themes: *job uncertainty is the brake* and *knowledge before tools*.

Team page with step-by-step guides per role: https://claude.ai/artifact/PyUbc887KM6JPgx8CwuMpN

## Event rules (hard constraints)

- One public repo, link submitted by **16:45**. All code written today by us. MIT licence.
- No API keys, passwords, company data or real profiles in the repo. Secrets only in `.env`.
- Demo: 2 minutes + 30 s questions, no slides.

## The flow: one voice conversation, five results

1. **Talk** - press the mic, describe your job in any language. Claude asks up to 3 follow-up questions out loud and builds your `CareerProfile`.
2. **Shift Radar** - every task marked *AI will automate / assist / stays human* with why; 3 skills to build next, each with a first step this week; a suggested target role.
3. **Profile Fix** - your LinkedIn profile (PDF from "Save to PDF" or pasted text) + 2-3 real job ads for your target role → the recruiter keywords, which ones you miss, a **match score before and after** (counted in code), and a rewritten headline, About, skills and bullets.
4. **Post Copilot** - 3 posts in your voice about your shift, each with a reach score and why; copy and open LinkedIn.
5. **Icebreaker** - connect with someone: photo/screenshot of their LinkedIn profile (with their OK) or pasted text → what you have in common, **3 icebreakers** and a connection note under 300 characters.

## LinkedIn limits (we design around them)

- The API cannot read your profile, other people's profiles or recruiter searches. No scraping.
- Your profile comes from you (PDF or text). Recruiter keywords come from job ads you paste.
- Other people's profiles only with consent, processed in memory, never stored.
- Posting = copy + open the LinkedIn composer. API publishing is a COULD.

## Modules

| # | Module | Priority | Owner (role) |
|---|---|---|---|
| 1 | Talk: voice conversation → CareerProfile | MUST | 1 + 2 + 3 |
| 2 | Shift Radar | MUST | 1 + 2 + 4 |
| 3 | Profile Fix with keyword score before/after | MUST | 1 + 2 + 4 |
| 4 | Post Copilot (3 versions, reach score, copy & open LinkedIn) | MUST | 1 + 2 + 3 |
| 5 | Icebreaker (profile photo/text → 3 icebreakers + note) | MUST | 1 + 2 + 5 |
| 6 | Demo mode with cached answers | MUST | 2 |
| 7 | Coach speaks back (text to speech) | SHOULD | 3 |
| 8 | Profile PDF upload, read in the browser | SHOULD | 4 |
| 9 | Landing page + privacy note | SHOULD | 5 |
| 10 | Shareable radar card PNG | COULD | 4 |
| 11 | Vercel deploy | COULD | 5 |
| 12 | Sign in with LinkedIn | COULD | 5 |

## Stack

Next.js (App Router, TypeScript, Tailwind, shadcn/ui) · Claude API via `@anthropic-ai/sdk` with Zod-validated JSON and vision · Web Speech API (speech in and out, DE/EN/ES) · `pdfjs-dist` in the browser · no database: session in localStorage · secrets only in `.env`.

Env vars: `ANTHROPIC_API_KEY`, `DEMO_MODE`.

## Folders and roles

| Role | Owns |
|---|---|
| 1. Captain, prompts and content (Hans) | `lib/prompts/`, `data/demo/`, `DEMO.md` |
| 2. AI engine | `app/api/`, `lib/claude.ts`, `lib/score.ts`, `data/cache/` |
| 3. Voice and Post UI | `app/talk/`, `app/post/`, `components/voice/` |
| 4. Radar and Profile UI | `app/radar/`, `app/profile/`, `components/score/` |
| 5. Platform, Icebreaker and quality | `app/page.tsx`, `app/layout.tsx`, `app/icebreaker/`, `lib/session.ts`, `README.md` |

## Contract (`lib/types.ts`, agreed at 09:50)

```ts
CareerProfile { name, currentRole, years, tasks[], skills[], languages[], targetRole? }
ShiftRadar    { tasks[{ task, verdict: 'automate'|'assist'|'human', why }],
                skillsToBuild[3]{ skill, firstStep }, suggestedRole }
ProfileAudit  { keywords[], missingKeywords[], score, headline, about,
                skills[], bullets[], newScore }
PostVersion   { format, hook, body, cta, hashtags[], score, scoreReason }   // x3
Icebreaker    { personName, headline, commonGround[], starters[3], connectionNote }  // note < 300 chars
```

API routes: `/api/interview`, `/api/radar`, `/api/profile`, `/api/generate`, `/api/icebreaker`.

## Schedule

| Time | |
|---|---|
| 09:00 | Confirm option, pick roles |
| 09:30 | Role 5 pushes skeleton, everyone pulls |
| 09:50 | Contract in `lib/types.ts` |
| 10:10 | MUST screens and routes on fake data |
| 11:00 | Check-in |
| 12:30 | Integration: talk → radar → profile → post → icebreaker |
| 13:30 | MUST freeze, then SHOULD, then COULD |
| 14:30 | Check-in |
| 15:15 | Feature freeze, polish, rehearse 3x |
| 16:15 | Last push, security check |
| 16:45 | Submit |

## Demo (2:00)

| Time | What |
|---|---|
| 0:00 | Problem in one sentence |
| 0:15 | Hans talks to the app for 20 s, Claude asks back |
| 0:40 | Shift Radar |
| 0:55 | His real profile: score 41 → 83, new headline |
| 1:15 | First post, LinkedIn opens |
| 1:30 | Icebreaker: teammate's profile screenshot → 3 openers |
| 1:45 | Built by 5 people with Claude Code; what's next |

## Roadmap (after today)

Event mode (badge QR, talent match board, hashtag pulse) · German job-market mode (Anerkennung, German CV) · Sign in with LinkedIn and publishing · team version for companies and Bavarian industries.

## Backup option

**Behördenbrief helper:** photo of an official German letter → plain explanation in your language, deadlines (calendar file) and a draft reply in German.
