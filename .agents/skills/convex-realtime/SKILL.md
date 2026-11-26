---
name: convex-realtime
description: Implement Convex schema, queries, mutations, subscriptions, scheduled functions, and secure realtime game state.
---

# Convex Realtime Skill

- Read architecture, game rules, and security docs before writing functions.
- Consult current official Convex documentation through Context7 or official docs; do not guess SDK APIs.
- Public queries return public data only.
- Keep roles, secret word, and imposter hint behind session-authorized private queries.
- Mutations are authoritative transaction boundaries.
- Validate room membership, player identity, phase, round ID, action version, and duplicate action constraints in every game mutation.
- Use server-side scheduled functions for deadlines; client timers are visual only.
- Make transitions idempotent and concurrency-safe.
- Add indexes for room code, room ID, session ID, round ID, and relevant player lookups.
- Never trust client-provided role, winner, score, vote count, host status, or phase.
- Add tests for authorization failures and duplicate submissions.
