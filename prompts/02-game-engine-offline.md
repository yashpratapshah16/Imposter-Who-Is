# Phase 2 — Pure Game Engine and Offline Mode

Implement the game domain engine and complete offline play before online backend work.

Read `docs/GAME_RULES.md`, `docs/WORD_PACK_GUIDE.md`, and `.agents/skills/game-engine/SKILL.md`.

Requirements:
- Pure TypeScript state machine with explicit phases.
- 3–10 players, configurable 1 or 2 imposters within valid player-count rules.
- One secret answer and one single-word hint for imposters.
- Pass-the-device role reveal; hide role before next player.
- Turn order and exactly one clue word per player.
- Discussion timer options.
- Private vote selection, one vote each, no self-vote.
- One tie revote; second tie means imposter wins.
- If imposter is caught, one final answer guess.
- Results and room-session scoring.
- Offline mode must work with network disabled.
- Seed a small approved sample word pack for development; clearly label it as sample content.
- Add tests for all phase transitions, invalid actions, ties, and edge cases.

Security/privacy:
- Never display the previous player's secret after handoff.
- Do not persist secrets longer than needed; explain local persistence behavior.
- UI is not authoritative in online mode; this phase is offline only.

Do not implement Convex or LiveKit in this phase. Run all quality checks and report evidence.
