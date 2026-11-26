---
name: game-engine
description: Implement and test the Imposter social-deduction rules, phase machine, roles, one-word hints, clue submissions, voting, and offline mode.
---

# Game Engine Skill

- Read `docs/GAME_RULES.md` and `docs/WORD_PACK_GUIDE.md`.
- Model gameplay as an explicit state machine; avoid scattered boolean flags.
- Keep domain rules in pure TypeScript functions where possible.
- Online state is server-authoritative; offline state uses the same domain rules locally.
- 3–10 players; default one imposter.
- Normal players receive the secret word; imposters receive exactly one hint word.
- Example: answer `ROTI`, hint `ROUND`.
- Hint must be one word, familiar, related, and not the answer.
- Each player submits exactly one clue word in turn.
- Validate one token; do not accept phrases.
- One vote per eligible player; voting is private until reveal.
- Implement one tie revote; second tie means imposter wins in MVP.
- Imposter gets one final guess if caught.
- Test every phase transition, edge case, and invalid action.
- Never let the UI calculate authoritative winners or scores.
