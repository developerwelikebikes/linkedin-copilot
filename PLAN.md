# LinkedIn Copilot - hackathon plan (1 day) - team SMASH-H

> **Your voice on LinkedIn in 60 seconds, and every event turned into real connections.**

Team SMASH-H (Team 1): Hans, Sara, Andrei, Heval, Matthias. 5 people, one day, one product with two halves:

- **A. Post Copilot** - a loose idea (typed or spoken) becomes 3 LinkedIn posts in your voice, each with a reach score, an image card, and one-click publish.
- **B. Event Intelligence** - scan someone's badge QR and get 3 things to talk about (Icebreaker), a live board matching attendees to opportunities, and a digest of which demos are getting traction.

## Event rules (non-negotiable)
- Public repo, link submitted by **16:45**. All code written on the day.
- MIT licence. No API keys, passwords or company data in the repo (`.env` is gitignored).
- Demo: **2 min** + 30 s Q&A, live, **no slides**. Problem in one sentence, the working thing, how we built it with Claude, what's next.

## LinkedIn API limits (we design around them)
- Open to everyone: **Sign In with LinkedIn (OpenID Connect)** for the user's own name/photo/email, and **Share on LinkedIn** (`w_member_social`) to post as yourself.
- Not available: reading other people's skills or posts, searching hashtags, posting as a company page (needs Community Management API review).
- So: other people's data is **opt-in** (attendees paste their own headline/skills or we use our own team's profiles) or **synthetic** in demo mode. Publishing via API is a stretch goal; the main path is **copy + open the LinkedIn composer**. No scraping.

## Modules

| # | Module | Product | Priority | What "done" means |
|---|---|---|---|---|
| 1 | **Input**: text + voice dictation, voice profile (tone, topics, phrases, banned words, languages, example posts) | A | MUST | Typing works; dictation works in Chrome |
| 2 | **Copy generation**: 3 versions, JSON validated with Zod: hook, body, CTA, 3-5 hashtags, people/roles to tag, **reach score 0-100 + reason**. Formats: story, list, contrast, lesson learned | A | MUST | Streams in < 15 s, always valid JSON |
| 3 | **Image card**: quote / announcement / before-after templates rendered by code (`@vercel/og` / Satori), brand colours + logo, PNG download. AI image only if a key is available | A | SHOULD | 2 templates, downloadable |
| 4 | **LinkedIn login** (OIDC) + **publish as member** via API | A | COULD | Login real; publishing only if the app gets the product enabled in time |
| 4b | **Copy & publish**: one click copies text, downloads image, opens LinkedIn composer | A | MUST | Works on stage |
| 5 | **/compose flow**: idea -> versions -> image -> publish, ~60 s | A | MUST | End-to-end on the demo laptop |
| 6 | **Data**: Supabase (Postgres) with `attendees`, `opportunities`, `matches`, `badge_scans`, `mentions`, `drafts`; RLS on. JSON seed fallback if Supabase is not ready | Both | SHOULD | Seed loads in one command |
| 7 | **Landing page**: one-sentence value prop, 2 product cards, "try the demo" button, team credits with LinkedIn links | Both | SHOULD | Live at `/` |
| 8 | **Talent matching board**: attendees (opt-in skills) vs opportunities; Claude scores fit 0-100 with a one-line reason; projector view `/event/match` updating live | B | SHOULD | 20 seeded attendees x 8 opportunities, updates when a new attendee joins |
| 9 | **Icebreaker - badge QR scanner**: each attendee gets a QR (`/event/badge/[id]`); scanning it (`/scan`, `html5-qrcode`) opens their opt-in profile and Claude suggests **3 conversation starters + 1 connection message** based on their headline, skills, talk and recent topics | B | MUST | Scan a teammate's QR live, starters appear in < 10 s |
| 10 | **Hashtag monitor**: feed of event mentions (posts submitted by teams + simulated stream); Claude summarises which demos get traction every few minutes and posts to a Slack/Teams/Telegram webhook | B | COULD | Digest appears on `/event/pulse` and in the channel |
| 11 | **Demo mode**: `DEMO_MODE=true` uses synthetic data + cached Claude answers if the network fails | Both | MUST | Whole demo runs offline from cache |

**Demo honesty:** real = Claude generation, QR scanning, matching engine, digest agent, copy & publish, login (if done). Simulated = other attendees' profiles (except our team, opt-in), opportunities, hashtag mentions, payments.

## Stack
- **Next.js** (App Router, TypeScript, Tailwind, shadcn/ui), runs locally on the demo laptop.
- **Claude API** (`@anthropic-ai/sdk`), Claude Sonnet, streaming, structured output validated with **Zod**.
- **Supabase** free tier (Postgres + Realtime for the match board). JSON seed fallback.
- QR: `qrcode` (generate) + `html5-qrcode` (scan). Image cards: `@vercel/og`.
- Deploy (SHOULD): **Vercel** so the audience can scan with their phones (camera needs HTTPS). Cloudflare Workers + OpenNext stays on the roadmap.
- Secrets only in `.env`: `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `SUMMARY_WEBHOOK_URL`, `DEMO_MODE`.

## Folder layout (each role owns its folders)
```
app/
  page.tsx                 landing (role 5)
  compose/                 Post Copilot UI (role 3)
  event/match/             match board (role 4)
  event/badge/[id]/        attendee QR badge (role 4)
  scan/                    QR scanner + icebreaker (role 4)
  event/pulse/             hashtag digest (role 4)
  api/generate/            posts (role 2)
  api/icebreaker/          conversation starters (role 2)
  api/match/               fit scoring (role 2)
  api/digest/              hashtag summary + webhook (role 2)
  api/auth/linkedin/       OIDC login (role 5)
lib/
  types.ts                 THE CONTRACT (roles 1+2+3+4, first 20 min)
  prompts/                 all prompts + voice profile (role 1)
  claude.ts                Claude client + cache (role 2)
  db.ts                    Supabase / JSON seed (role 5)
data/seed/                 synthetic attendees, opportunities, mentions (role 1 writes, role 5 loads)
components/                shared UI (role 3)
```

## The 5 roles

| Role | Owner | Builds | Modules |
|---|---|---|---|
| 1. **Captain, product & voice** | Hans (suggested) | Voice profile + example posts; all prompts (posts, icebreaker, matching, digest); synthetic seed content; decides in/out; runs the demo | 1 (profile), 2 (prompt), 9 (prompt), 11 (content) |
| 2. **AI engine** | pick at 9:00 | All `/api/*` routes: Claude calls, Zod validation, streaming, cached fallback, webhook | 2, 8 (scoring), 9 (API), 10, 11 |
| 3. **Post Copilot UI** | pick at 9:00 | `/compose`: text + voice input, 3 version cards, reach score, image card templates, copy & publish | 1 (input), 3, 4b, 5 |
| 4. **Event Intelligence UI** | pick at 9:00 | QR badges, `/scan` icebreaker screen, `/event/match` live board, `/event/pulse` | 8, 9, 10 (UI) |
| 5. **Platform, data & quality** | pick at 9:00 | Next.js skeleton, Supabase schema + seed, LinkedIn login, landing page, Vercel deploy, README, security check, backup video | 4, 6, 7, deploy |

## The contract (`lib/types.ts`, first 20 minutes)
```ts
type PostVersion = { format: 'story'|'list'|'contrast'|'lesson'; hook: string; body: string; cta: string;
  hashtags: string[]; tags: string[]; score: number; scoreReason: string }
type Attendee = { id: string; name: string; headline: string; skills: string[]; talk?: string;
  recentTopics: string[]; linkedinUrl?: string; optIn: boolean }
type Icebreaker = { attendeeId: string; starters: [string, string, string]; connectionMessage: string } // message < 300 chars
type Opportunity = { id: string; title: string; org: string; needs: string[] }
type Match = { attendeeId: string; opportunityId: string; score: number; reason: string }
type Digest = { generatedAt: string; topDemos: { team: string; mentions: number; why: string }[]; summary: string }
```
With this fixed, UIs build on fake data from 10:10 and plug into the real API at 12:30.

## Schedule
| Time | What | Checkpoint |
|---|---|---|
| 09:00-09:30 | Meet, agree idea, pick roles, setup | |
| 09:30-09:50 | Role 5 pushes Next.js skeleton + folders; everyone pulls | ✅ skeleton |
| 09:50-10:10 | Contract in `lib/types.ts` (roles 1-4) | ✅ contract |
| 10:10-11:00 | Build MUSTs on fake data | 11:00 check-in |
| 11:00-12:30 | MUSTs: /compose + /api/generate, /scan + /api/icebreaker, seed | |
| 12:30 | **Integration 1**: compose + icebreaker work end-to-end | ✅ |
| 12:30-13:30 | Finish MUSTs, demo mode cache | |
| 13:30 | **MUST freeze** - the demo works even if nothing else is added | ✅ |
| 13:30-15:15 | SHOULDs: image cards, match board, landing, Supabase, deploy; then COULDs: login, hashtag pulse, publish API | 14:30 check-in |
| 15:15 | **Feature freeze**: bugs and polish only | ✅ |
| 15:15-16:15 | Rehearse demo x3, record backup video, README with team LinkedIn links | |
| 16:15 | Last push, key check (role 5) | ✅ |
| 16:45 | Submit link | ✅ |

## Demo (2:00)
1. **0:00-0:15 Problem**: "Professionals have great stories but write posts nobody reads, and leave events with 50 business cards and zero real conversations."
2. **0:15-0:55 Post Copilot live**: dictate an idea -> 3 versions with scores -> image card -> copy & open LinkedIn.
3. **0:55-1:25 Icebreaker live**: scan a teammate's badge QR -> 3 conversation starters + connection message. Flash the match board on the projector.
4. **1:25-1:45 Built with Claude**: 5 people in parallel with Claude Code; Claude writes in your voice with Zod-validated output.
5. **1:45-2:00 Next**: direct publishing, AI images, hashtag monitor across X/LinkedIn, organiser dashboard, pricing for creators and event organisers.

## Before the event (no code)
GitHub login, repo access, LinkedIn profile links from everyone (credits + opt-in icebreaker data), voice profile text + 5 example posts, optional: LinkedIn developer app (Client ID/secret, OIDC + Share on LinkedIn products), Supabase project.

## Roadmap (after the hackathon)
Cloudflare Workers + OpenNext deploy, pgvector embeddings for matching, LinkedIn publishing with images, Community Management API for company pages, X API for hashtag search, AI image providers, landing with pricing and waitlist, Stripe.
