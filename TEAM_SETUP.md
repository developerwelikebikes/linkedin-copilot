# SMASH-D (Team 1) - Setup guide (do this before the hackathon)

Takes ~15 minutes. Ask in the team chat if you get stuck.

## 1. Before the event
1. **GitHub account** - create one free at https://github.com/signup if you don't have one.
2. **Send your GitHub username** to the team (e.g. `jane-doe`). We'll invite you to the repo.
3. **Accept the invite** - you'll get an email from GitHub, or open https://github.com/developerwelikebikes/linkedin-copilot/invitations
4. **Install**:
   - Git: https://git-scm.com/downloads
   - Node.js LTS: https://nodejs.org
   - Claude Code: https://claude.com/claude-code
5. **Get the code** (in a terminal, in the folder where you keep projects):
   ```bash
   git clone https://github.com/developerwelikebikes/linkedin-copilot.git
   cd linkedin-copilot
   ```
6. Read [PLAN.md](PLAN.md) - what we're building and the schedule.

## 2. On the day
1. Copy `.env.example` to `.env` and add the API key we get in the morning.
   **Never commit `.env`** - the repo is public. Share keys only in private messages.
2. Open Claude Code inside the `linkedin-copilot` folder and work from there.

## 3. How we work together (simple rules)
- **Each person owns an area** (see table) so we don't edit the same files.
- **Before you start and before you push:** `git pull`
- **Save and share often** (every 30-60 min, small steps):
  ```bash
  git add -A
  git commit -m "what you did"
  git pull
  git push
  ```
- Easiest: just ask Claude Code - *"commit my changes and push them"*. If there's a conflict, ask Claude Code to resolve it.
- Something broken? Say it in the team chat before pushing.

| Role | Owner | Folders |
|---|---|---|
| 1. Captain, prompts and content | Hans (suggested) | `lib/prompts/`, `data/demo/`, `DEMO.md` |
| 2. AI engine | | `app/api/`, `lib/claude.ts`, `lib/score.ts` |
| 3. Voice and Post UI | | `app/talk/`, `app/post/`, `components/voice/` |
| 4. Radar and Profile UI | | `app/radar/`, `app/profile/`, `components/score/` |
| 5. Platform, Icebreaker and quality | | `app/page.tsx`, `app/icebreaker/`, `lib/session.ts`, README |

Full details: [PLAN.md](PLAN.md).

## 4. Deadline
Everything pushed by **16:15**. Link submitted by **16:45**.
