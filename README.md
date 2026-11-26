# Imposter — Project Blueprint

A mobile-first social-deduction party game for 3–10 players, playable offline on one device or online in private rooms.

## Final decisions
- Guest-first access; no account required to join or play.
- Online rooms support optional video/voice through LiveKit and realtime text chat through Convex.
- English/Hinglish-friendly content and UI.
- Minimal, polished game UI; avoid clutter and excessive neon.
- Official word packs are pre-generated and curated. No runtime AI dependency.
- Hosts can create custom word packs.
- Offline mode runs locally without Convex or LiveKit.

## Start here
1. Read `docs/PROJECT_SPEC.md`.
2. Read `docs/ARCHITECTURE.md`.
3. Read `docs/GAME_RULES.md`.
4. Read `docs/DATA_MODEL_AND_SECURITY.md`.
5. Configure MCP using `config/antigravity-mcp.json`.
6. Install project skills under `.agents/skills/`.
7. Execute prompts in `prompts/` one phase at a time. Do not ask the agent to implement all phases in one pass.

## Core product rule: one-word imposter hint
Normal players privately receive the secret word. The imposter privately receives exactly one simple related hint word.
Example:
- Secret word: `ROTI`
- Imposter hint: `ROUND`

The hint is a single token/word, not a sentence or phrase. It should be related enough to help the imposter infer the answer but not simply reveal it. It must not contain the answer as a substring or an obvious spelling variant.

## Non-goals for the first release
- No public matchmaking.
- No user profiles, followers, or persistent social graph.
- No paid subscriptions or in-app purchases.
- No runtime AI generation during a round.
- No recording of video/audio.
- No voice transcription or AI moderation.
- No native mobile app; ship responsive web/PWA-ready web app first.
