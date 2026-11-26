---
name: testing-quality
description: Test Imposter game rules, authorization, realtime flows, responsive UI, and production readiness.
---

# Testing and Quality Skill

- Read project docs and identify acceptance criteria for the current phase.
- Unit-test pure game rules and hint validation.
- Integration-test Convex mutations, permissions, and state transitions.
- Test that one guest cannot read another guest's role or secret.
- Test duplicate clue/vote submission and simultaneous actions.
- E2E-test create room, join, ready, role reveal, clue round, discussion, vote, reveal, guess, results.
- Test 3-player and 10-player games, one and two imposters, ties, disconnects, and reconnects.
- Test offline mode with network disabled.
- Use Playwright for browser flows.
- Run lint, typecheck, unit tests, integration tests, and production build.
- Report exact commands, results, and remaining failures; never fabricate test success.
