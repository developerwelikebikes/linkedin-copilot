# LinkedIn Copilot - hackathon plan (1 day) - team SMASH-H

> **Your voice on LinkedIn in 60 seconds:** from a loose idea to a post that sounds like you, with a reach score, ready to publish.

## Constraints (event rules)
- One day, submit public repo link by **16:45**. All code built on the day.
- Demo: **2 min** + 30 s Q&A, no slides, live.
- MIT licence, no secrets/company data in repo (`.env` is gitignored).

## Scope decisions (from the full 48 h product plan)

| Full plan | Hackathon | Why |
|---|---|---|
| Cloudflare Workers + OpenNext | Out - run locally (`npm run dev`) | Deploy risk eats hours; demo runs on laptop |
| Supabase (DB, RLS, pgvector) | Out - voice profile in a JSON file | No DB needed for the demo |
| LinkedIn OAuth / API publishing | Out - copy & open LinkedIn composer | Needs app review; adds nothing in 2 min |
| AI image (OpenAI/Gemini) | Replaced - quote card rendered by code (HTML -> PNG) | Claude-only stack |
| Swappable LLM | Claude only | "How we built it with Claude" |
| Talent matching, hashtag monitor | Out - roadmap | Separate product |
| QR scan + talking points | Optional light version ("Connect" tab) | Fits networking audience |
| Voice dictation | Optional - browser Web Speech API | Free, ~30 min |
| Landing, pricing, full DEMO_MODE | Out - cached responses as plan B only | |

## Stack
- Next.js (App Router, TypeScript, Tailwind, shadcn/ui), local only
- `@anthropic-ai/sdk`, Claude Sonnet, streaming
- Zod for structured output
- `ANTHROPIC_API_KEY` in `.env`

## MVP (frozen at 13:30)
1. **Voice profile** (`voice-profile.json`): tone, topics, typical phrases, banned words, languages, 3-5 example posts.
2. **`/compose`**: text box (3-line idea or draft) + format (story, list, contrast, lesson learned) + language.
3. **Generation**: 3 versions -> hook, body, CTA, 3-5 hashtags, **reach score 0-100 with explanation** (own heuristic + LLM judgement, not LinkedIn data). Streamed.
4. **Copy & open LinkedIn**: one click copies text and opens the LinkedIn composer.

## Stretch (in order, only if MVP works)
1. Quote card PNG with the hook, brand palette (~1 h)
2. Voice dictation in browser (~30 min)
3. "Connect" tab: paste a profile -> 3 conversation topics + connection message < 300 chars (~1.5 h)

## Schedule
| Time | Task |
|---|---|
| 09:30-10:00 | Public repo, collaborators, Next.js scaffold, `.env` |
| 10:00-12:00 | Prompt + voice profile + Zod generation + streaming |
| 12:00-13:30 | `/compose` UI, visual reach score, copy & open LinkedIn -> **MVP frozen** |
| 13:30-15:15 | Stretch 1 -> 2 -> 3 |
| 15:15-16:15 | Rehearse demo x3, record backup video, README, cache plan-B responses |
| 16:15-16:45 | Check no secrets in git history, submit link |

## Demo (2:00)
1. **0:00-0:15** Problem + who: professionals have good stories but write posts nobody reads.
2. **0:15-1:15** Live: idea -> 3 versions with score -> copy -> LinkedIn opens. (Connect with someone in the room if built.)
3. **1:15-1:45** Built with Claude: Claude Code wrote the app; Claude Sonnet generates with the voice profile and structured output.
4. **1:45-2:00** Next: LinkedIn login + direct publishing, AI images, event intelligence (talent matching, badge QR scanner, hashtag monitor).

## Prepare before the event (no code)
- GitHub login (`gh auth login`), repo created, teammates' GitHub handles
- Voice profile text + 5 good example posts
- Anthropic API key (credits handed out in the morning)
- Charger, display adapter

## Roadmap (after hackathon)
LinkedIn OIDC login + Share on LinkedIn API, AI image generation with templates, Supabase persistence, Cloudflare deployment, Event Intelligence (talent matching, QR badge scanner, hashtag monitor), landing page + pricing.
