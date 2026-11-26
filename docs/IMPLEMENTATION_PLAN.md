# Implementation Plan — Imposter: Who Is?

> Created: 2026-11-23 | Corresponds to prompts `00–07` in `prompts/`

---

## Phase Map

```
Phase 0  — Audit & Planning          ← DONE (this document)
Phase 1  — Foundation & UI Shell
Phase 2  — Game Engine & Offline
Phase 3  — Convex Online Backend
Phase 4  — LiveKit Audio/Video
Phase 5  — Word Packs & Content
Phase 6  — QA & Deployment
Phase 7  — Polish & Release
```

---

## Phase 1 — Foundation and UI Shell

**Goal:** Working Next.js app with responsive static screens and design system. No game logic, no backend.

**Prompt file:** `prompts/01-foundation-ui.md`

### Tasks
- [ ] Initialize Next.js with `create-next-app@latest --app --ts --tailwind --eslint --use-npm`
- [ ] Initialize shadcn/ui (`npx shadcn@latest init`); choose neutral base color
- [ ] Configure `tsconfig.json` strict mode: `"strict": true`
- [ ] Add `typecheck`, `lint`, `test`, `build` scripts to `package.json`
- [ ] Install Zod (`npm i zod`)
- [ ] Create `.env.example` with all required variable names (no values)
- [ ] Create `docs/DECISIONS.md` with locked decisions and open choices
- [ ] Build route shells for all 10 routes (static, no data)
- [ ] Design system: define Tailwind tokens (colors, spacing, type scale)
- [ ] Build reusable layout components (`GameCard`, `PageShell`, `PhaseHeader`)
- [ ] Build all static screens:
  - Landing (`/`) — Play Offline, Create Room, Join Room, How to Play
  - Play selector (`/play`)
  - Join room (`/join`) — room code input
  - Lobby (`/room/[roomCode]`) — player list shell
  - Role reveal — tap-to-reveal card, hide button
  - Clue turn — word input, turn order display
  - Discussion — timer display, chat shell
  - Voting — player selection grid
  - Reveal — eliminated player + role
  - Results — scores, imposter reveal, rematch
  - How to Play (`/how-to-play`)
  - Privacy & Terms (placeholder)
- [ ] Accessibility: visible focus states, keyboard nav, reduced-motion respect
- [ ] Add Vitest baseline with one smoke test
- [ ] Verify: all routes render, no console errors, `npm run build` passes

### Acceptance Criteria
- [ ] All routes render at mobile (375px) and desktop (1280px) widths
- [ ] No placeholder buttons are interactive without a TODO comment
- [ ] `npm run lint` passes
- [ ] `npm run typecheck` (or `tsc --noEmit`) passes
- [ ] `npm run build` succeeds
- [ ] No hardcoded secret words or fake roles anywhere in code

---

## Phase 2 — Pure Game Engine and Offline Mode

**Goal:** Complete, tested offline gameplay. No network required. Full state machine.

**Prompt file:** `prompts/02-game-engine-offline.md`

### Tasks
- [ ] Design explicit state machine type: `GamePhase` union type
- [ ] Create `lib/game-core/types.ts` — all shared domain types
- [ ] Create `lib/game-core/stateMachine.ts` — phase transitions
- [ ] Create `lib/game-core/roles.ts` — role assignment, word selection
- [ ] Create `lib/game-core/clues.ts` — clue validation (one token, Unicode normalize)
- [ ] Create `lib/game-core/voting.ts` — vote tallying, tie revote logic
- [ ] Create `lib/game-core/scoring.ts` — scoring as pure functions
- [ ] Create `lib/game-core/validation.ts` — shared input validators
- [ ] Create `lib/offline/engine.ts` — local state manager (wraps game-core)
- [ ] Create `lib/offline/storage.ts` — IndexedDB/localStorage persistence layer
- [ ] Create `lib/offline/sampleWords.ts` — 20 reviewed dev-only sample pairs (clearly labeled)
- [ ] Wire offline engine into `/play/offline` route
- [ ] Implement pass-the-device flow: reveal → "Pass device" screen → next player reveal
- [ ] Implement imposter final guess flow
- [ ] Add Vitest unit tests for every state machine function:
  - All 9 phase transitions (valid and invalid)
  - Clue validation (one-word, Unicode, Hinglish)
  - Vote tallying (simple majority, tie, double tie)
  - Role assignment distribution
  - Scoring all outcome branches
  - Imposter guess normalization and alias matching
  - Edge cases: 3-player, 10-player, 2 imposters, disconnect-before-vote

### Acceptance Criteria
- [ ] A 3–10 player game completes a full round with network disabled
- [ ] Previous player's secret is never visible after handoff
- [ ] Imposter receives hint word only, never the secret
- [ ] All Vitest tests pass with `npm test`
- [ ] `npm run build` passes

---

## Phase 3 — Convex Online Backend

**Goal:** Server-authoritative online multiplayer. Secure guest sessions. Realtime game state.

**Prompt file:** `prompts/03-convex-online.md`

### Pre-condition
- Decide and document guest auth pattern (Option A: custom JWT / Option B: sessionToken arg). See `TECHNICAL_AUDIT.md §2b`.

### Tasks
- [ ] Install Convex (`npm i convex`, `npx convex dev` to initialize)
- [ ] Write `convex/schema.ts` with all 9 tables and indexes
- [ ] Implement `convex/guests.ts` — guest session creation, recovery, validation helper
- [ ] Implement `convex/rooms.ts` — create, join by code, leave, settings update, host transfer
- [ ] Implement `convex/rounds.ts` — start round, server-side word selection, role assignment
- [ ] Implement `convex/roles.ts` — private role query (session-authorized only)
- [ ] Implement `convex/clues.ts` — submit clue mutation with all validations
- [ ] Implement `convex/voting.ts` — vote, tally, tie revote, imposter guess
- [ ] Implement `convex/scoring.ts` — server-side scoring
- [ ] Implement `convex/chat.ts` — send/subscribe, rate limit, length cap
- [ ] Implement `convex/cleanup.ts` — cron job, abandon room after 24h
- [ ] Implement scheduled phase transitions via `ctx.scheduler`
- [ ] Wire ConvexClientProvider into Next.js root layout
- [ ] Connect `/room/[roomCode]` to live Convex subscription
- [ ] Connect `/game/[roomCode]` to live game state
- [ ] Guest session stored in HttpOnly cookie
- [ ] Add integration tests (Convex test runner or Vitest with mocked ctx):
  - Unauthorized role read (another player's session)
  - Duplicate clue submission
  - Duplicate vote submission
  - Phase mismatch mutation rejection
  - Concurrent game actions (idempotency)
  - Room code uniqueness

### Acceptance Criteria
- [ ] A 3–10 player online game completes a full round
- [ ] Player A cannot read Player B's role or secret word via any query
- [ ] Submitting a duplicate clue/vote is rejected
- [ ] Server calculates results; client shows server result only
- [ ] Text chat synchronizes in real time across browser sessions
- [ ] Refresh restores guest session and room state
- [ ] `npm run lint`, `typecheck`, `test`, `build` all pass

---

## Phase 4 — Optional LiveKit Audio/Video

**Goal:** Opt-in voice/video for online rooms. Must not break text-only flow.

**Prompt file:** `prompts/04-livekit.md`

### Tasks
- [ ] Install `@livekit/components-react livekit-client livekit-server-sdk`
- [ ] Implement `/api/livekit/token` route handler:
  - Verify guest session and active room membership via Convex
  - Issue `AccessToken` with `roomJoin` grant only
  - Room name = internal Convex roomId (never the public roomCode)
  - Short TTL (e.g. 2 hours)
- [ ] Create `lib/livekit/token.ts` — server-only token creation helper
- [ ] Add `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `NEXT_PUBLIC_LIVEKIT_URL` to env
- [ ] Build `components/media/MediaRoom.tsx` — `<LiveKitRoom>` wrapper
- [ ] Media controls: mic mute, camera toggle, leave media, reconnect
- [ ] State: permission denied, unsupported browser, device unavailable, connecting
- [ ] Enable media only after explicit user opt-in button
- [ ] Text chat and game state must remain fully functional with media off
- [ ] Test: 2 and 4 participants connecting simultaneously
- [ ] Test: mobile Safari, Chrome, Firefox on mobile viewport

### Acceptance Criteria
- [ ] Camera/mic permission never requested without user action
- [ ] LiveKit API secret never appears in browser bundle (`next build` output)
- [ ] LiveKit room name is an opaque internal ID
- [ ] Game completes correctly with one player on video, one on text-only
- [ ] All media states have visible UI feedback
- [ ] No media recording

---

## Phase 5 — Word Packs and Content

**Goal:** 150 reviewed word pairs seeded. Custom pack creation for hosts.

**Prompt file:** `prompts/05-word-packs.md`

### Tasks
- [ ] Create content workflow: spreadsheet → validation script → Convex seed
- [ ] Write validation script (`scripts/validate-words.ts`):
  - One-word hint check
  - No answer substring in hint
  - Duplicate detection
  - Profanity screening placeholder
- [ ] Curate and human-review 150 pairs across 6 categories (see `WORD_PACK_GUIDE.md §6`)
- [ ] Seed official packs into Convex (`npx convex run scripts/seedWords`)
- [ ] Build custom pack creation UI for hosts:
  - Add/remove/edit word pairs
  - Validate hint quality in real time
  - Save pack to Convex under host's guest session
  - Select pack in room settings

### Acceptance Criteria
- [ ] 150 official pairs present, all with `reviewStatus: "approved"`
- [ ] No unreviewed AI output in official packs
- [ ] Custom packs can be created, saved, and selected
- [ ] Validation script rejects invalid hints
- [ ] A round using a custom pack completes successfully

---

## Phase 6 — QA and Deployment

**Goal:** Production-ready build on Vercel + Convex. All quality checks pass.

**Prompt file:** `prompts/06-qa-deploy.md`

### Tasks
- [ ] Full Playwright E2E test suite:
  - Create room → join 3 players → ready → game → results
  - Offline complete round
  - Role isolation test (verify no cross-player data)
  - Tie revote scenario
  - Imposter final guess (correct and incorrect)
  - Reconnect mid-game
- [ ] Install Vercel CLI (`npm i -g vercel`)
- [ ] Configure Vercel project and environment variables
- [ ] Deploy Convex to production (`npx convex deploy`)
- [ ] Configure `CORS`, allowed origins in Convex and LiveKit
- [ ] Test production build on real mobile devices (iOS Safari, Android Chrome)
- [ ] Verify no secrets in client bundle (`next build --debug` / bundle analysis)
- [ ] Add `privacy/page.tsx` and `terms/page.tsx` with real content
- [ ] Performance: Lighthouse mobile score ≥ 80 on landing page

### Acceptance Criteria
- [ ] Production deploy succeeds on Vercel
- [ ] All Playwright E2E tests pass against production
- [ ] `npm run build` with no warnings
- [ ] Privacy and Terms pages exist
- [ ] No secret in client bundle

---

## Phase 7 — Polish and Release

**Goal:** Final UX polish, accessibility, performance. Ready to share.

**Prompt file:** `prompts/07-polish-release.md`

### Tasks
- [ ] Motion: role reveal animation, vote reveal, turn transition (respect reduced-motion)
- [ ] Reconnection banner and auto-reconnect flow
- [ ] Empty/error/loading states for all screens
- [ ] Hinglish label review with native speaker
- [ ] PWA manifest and icons
- [ ] `<meta>` social preview tags
- [ ] Final cross-browser and device test matrix
- [ ] Lighthouse audit and fix
- [ ] Freeze official word pack version

### Acceptance Criteria
- [ ] All screens have loading/error/empty states
- [ ] Animations respect `prefers-reduced-motion`
- [ ] PWA installable on mobile
- [ ] Lighthouse mobile performance ≥ 85

---

## Open Architecture Decisions

| ID | Decision | Options | Status |
|---|---|---|---|
| D1 | Guest session auth with Convex | A: Custom JWT / B: sessionToken arg | ⚠️ **Needs decision before Phase 3** |
| D2 | Tailwind v3 vs v4 | v3 (shadcn/ui compat) vs v4 (latest) | Decide in Phase 1 |
| D3 | Discussion timer enforcement | Server-scheduled / client-only display | Server (per architecture doc) |
| D4 | Multi-imposter final guess | Eliminated imposter guesses; others silent | Documented in GAME_RULES.md |
| D5 | Offline persistence scope | Memory-only vs IndexedDB | Prefer memory-only for MVP; explain clearly |

---

## Folder Structure (Target)

```
app/
  layout.tsx                   # ConvexClientProvider, Tailwind globals
  page.tsx                     # Landing
  play/
    page.tsx
    offline/page.tsx
  join/page.tsx
  room/[roomCode]/page.tsx
  game/[roomCode]/page.tsx
  how-to-play/page.tsx
  privacy/page.tsx
  terms/page.tsx
  api/livekit/token/route.ts

components/
  game/                        # Phase-specific screens
  lobby/                       # Lobby and player list
  chat/                        # Text chat
  media/                       # LiveKit wrapper
  voting/                      # Voting UI
  reveal/                      # Role reveal card
  layout/                      # PageShell, PhaseHeader
  ui/                          # shadcn/ui components

convex/
  schema.ts
  guests.ts
  rooms.ts
  rounds.ts
  roles.ts
  clues.ts
  voting.ts
  chat.ts
  wordPacks.ts
  scoring.ts
  cleanup.ts
  crons.ts
  _generated/                  # Auto-generated by Convex CLI

lib/
  game-core/
    types.ts
    stateMachine.ts
    roles.ts
    clues.ts
    voting.ts
    scoring.ts
    validation.ts
  offline/
    engine.ts
    storage.ts
    sampleWords.ts
  livekit/
    token.ts                   # server-only
  guest-session/
    index.ts
  validation/
    index.ts
  utils/
    index.ts

tests/
  unit/                        # Vitest
  e2e/                         # Playwright
  fixtures/

scripts/
  validate-words.ts
  seedWords.ts

public/
  icons/
  og/

.env.example
.env.local                     # git-ignored
tsconfig.json
tailwind.config.ts
postcss.config.mjs
next.config.ts
vitest.config.ts
playwright.config.ts
package.json
```

---

## Quality Gates (every phase)

Before declaring any phase complete, run and document results:

```bash
npm run lint          # ESLint — zero errors
npm run typecheck     # tsc --noEmit — zero errors
npm test              # Vitest — all pass
npm run build         # Next.js production build — succeeds
```

For Phase 3+, also run:
```bash
npx playwright test   # E2E suite — all pass
```

**Never fabricate test results. Report actual command output.**
