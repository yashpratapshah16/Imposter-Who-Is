# Phase 3 — Convex Online Rooms and Secure Realtime Game

Implement online guest rooms and server-authoritative gameplay.

Read architecture, data model/security, game rules, and Convex skill. Confirm current Convex APIs using official docs/Context7.

Requirements:
- Convex schema and indexes.
- Secure guest session creation and recovery.
- Create room, join by code/link, leave, ready state, host transfer.
- Public room subscription returns only public player and room data.
- Private role query returns only the requesting player's own role/word/hint.
- Server-side role assignment and random word selection.
- Server-authoritative clue, phase, discussion, vote, tie revote, imposter guess, results, and scoring.
- Convex realtime text chat with message length and rate limits.
- Reconnection handling and cleanup for abandoned rooms.
- Validate all actions by guest identity, room membership, round, phase, and action version.
- Make actions idempotent and concurrency-safe.
- No secret fields in public room documents or subscriptions.

Do not implement LiveKit in this phase. Add integration tests, especially unauthorized role reads, duplicate votes, duplicate clues, and concurrent phase actions. Do not proceed if privacy tests fail.
