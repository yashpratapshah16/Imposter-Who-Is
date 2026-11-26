# Phase 0 — Project Bootstrap and Architecture Review

You are the lead engineer for the Imposter game. Read all files in `docs/`, all `.agents/skills/`, and `config/antigravity-mcp.json`.

Locked decisions:
- Next.js App Router + TypeScript, Convex, LiveKit optional, Vercel.
- Guest-first access; no mandatory accounts.
- 3–10 players.
- Offline one-device mode and online private rooms.
- Hinglish-friendly experience.
- Minimal polished game UI.
- Pre-generated curated word packs.
- Custom host-created word packs.
- Imposter receives exactly one simple related hint word. Example: answer ROTI, hint ROUND.

Tasks:
1. Review requirements and identify contradictions, security risks, missing decisions, and technical unknowns.
2. Propose a concise implementation plan and exact folder structure.
3. Confirm current provider APIs using Context7/official docs.
4. Define environment variable names without inventing credentials.
5. Create/update `docs/IMPLEMENTATION_PLAN.md` and `docs/DECISIONS.md`.
6. Do not implement product features yet.

Constraints:
- Use npm, not pnpm.
- No Axios.
- No Redis for MVP.
- No runtime AI generation during gameplay.
- Keep each Markdown file below 500 lines.
- Do not modify locked decisions without asking.
Deliver a plan and wait for approval before Phase 1.
