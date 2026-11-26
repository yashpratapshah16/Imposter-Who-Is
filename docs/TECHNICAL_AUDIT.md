# Technical Audit — Imposter: Who Is?

> Audited: 2026-11-23 | Status: Pre-implementation — no application code exists yet.

---

## 1. Project State

### What exists
| Item | Status |
|------|--------|
| All 6 project skills | ✅ Present under `.agents/skills/` |
| 7 documentation files | ✅ Complete and consistent |
| 8 prompt files (`prompts/`) | ✅ Phase-by-phase prompts defined |
| `config/antigravity-mcp.json` | ✅ MCP server config present |
| `docs/ENVIRONMENT_SETUP.md` | ✅ Created in Phase 0 |
| Next.js application (`app/`, `package.json`) | ❌ Does not exist |
| Convex backend (`convex/`) | ❌ Does not exist |
| Any TypeScript source files | ❌ Does not exist |
| Test files | ❌ Does not exist |
| `.env` / environment config | ❌ Does not exist |
| `node_modules` | ❌ Not initialized |
| `package.json` | ❌ Does not exist |

**Conclusion:** The project is 100% documentation and planning. Zero application code exists. Phase 1 (Bootstrap) must create everything from scratch.

---

## 2. Architecture Audit

### 2a. Stack decision review (against current docs)

| Technology | Decision | Verification via Context7 | Notes |
|---|---|---|---|
| Next.js App Router | ✅ Correct | `/vercel/next.js` — `create-next-app@latest` with `--app --ts --tailwind` | Min Node 20.9; we have 24.11.1 ✅ |
| TypeScript | ✅ Strict mode | TS ≥ 5.1.0 auto-installed by Next.js | |
| Tailwind CSS | ✅ | `npm install -D tailwindcss @tailwindcss/postcss` | Use `@tailwindcss/postcss` not legacy config |
| shadcn/ui | ✅ | Add components via `npx shadcn@latest add <component>` | Requires initialization first |
| Convex | ✅ | `convex-backend` lib ID; schema via `defineSchema`/`defineTable` | See §2b for guest auth concern |
| LiveKit React | ✅ | `@livekit/components-react` — `LiveKitRoom` component; token via `useToken` or server route | Server token only |
| Vercel | ✅ | Standard Next.js deployment | Separate Convex deployment |
| Zod | ✅ | Runtime validation at API boundaries | Also use Convex validators (`v.*`) |
| Vitest + Playwright | ✅ | Vitest for unit; Playwright MCP available | Playwright browser binaries needed |
| npm | ✅ | `--use-npm` flag in `create-next-app` | Never pnpm |

### 2b. ⚠️ Critical: Guest Session Authentication with Convex

**Problem:** Convex's `ctx.auth.getUserIdentity()` requires a JWT auth provider (OAuth, Clerk, Auth0, or custom JWT with JWKS endpoint). This project uses **custom ephemeral guest sessions** with no third-party auth provider.

**Two viable patterns identified:**

**Option A — Custom JWT (Recommended):**
- Next.js server action/route creates guest identity, signs a short-lived JWT using a server-only secret (`GUEST_JWT_SECRET`).
- Configure Convex `auth.config.ts` with `type: "customJwt"`, own issuer URL, and JWKS endpoint served from Next.js.
- Convex mutations use `ctx.auth.getUserIdentity()` → `identity.subject` = guestSessionId.
- **Pro:** Convex's built-in auth machinery handles token verification. **Con:** Requires a JWKS endpoint (Next.js route serving public keys).

**Option B — sessionToken argument (Simpler for MVP):**
- Guest session token stored in a Convex `guestSessions` table (hashed).
- Convex mutations accept a `sessionToken` argument; first mutation step verifies it against the hash in the DB.
- **Pro:** No JWKS, simpler setup. **Con:** Token is passed as a mutation argument; no built-in `ctx.auth`; must implement all checks manually. Slightly more attack surface if token ever leaks into logs.

**Decision needed from architect before Phase 3.**  
Recommendation: **Option A** for correctness; **Option B** as MVP pragmatic shortcut. Document the choice clearly.

### 2c. Route structure — matches architecture doc

| Route | Purpose | Notes |
|---|---|---|
| `/` | Landing page | Server Component |
| `/play` | Choose online/offline | Client nav |
| `/play/offline` | Local game | Offline engine, no network |
| `/join` | Enter room code | |
| `/room/[roomCode]` | Online lobby | Convex subscription |
| `/game/[roomCode]` | Active online game | Convex subscription + optional LiveKit |
| `/how-to-play` | Rules | Static |
| `/privacy`, `/terms` | Legal | Static |
| `/api/livekit/token` | Token route | Server-only; validates guest + room membership |

### 2d. Convex schema — logical model matches docs

All 9 tables defined in `DATA_MODEL_AND_SECURITY.md` are well-designed. Key constraints to enforce:
- `privateRoles` table MUST have no public query path.
- `votes` table must be indexed by `(roundId, voterPlayerId)` with uniqueness enforced at mutation level.
- `clues` similarly one-per-player-per-round.
- `rooms.version` / `rounds.actionVersion` for idempotency.

### 2e. LiveKit token pattern (confirmed via Context7)

The `@livekit/components-react` `useToken` hook fetches from a `tokenEndpoint` URL. The server route `/api/livekit/token`:
1. Verifies guest session and active room membership via Convex.
2. Creates `AccessToken` server-side using `livekit-server-sdk`.
3. Returns short-lived JWT with `roomJoin` grant only.
4. LiveKit room name = **opaque internal `roomId`**, NOT the public `roomCode`.

```
NEXT_PUBLIC_LIVEKIT_URL  → LiveKit WS URL (safe to expose)
LIVEKIT_API_KEY          → server-only
LIVEKIT_API_SECRET       → server-only, never in browser
```

---

## 3. Security Audit

### Critical items (must be correct before Phase 3 ships)

| # | Requirement | Risk if violated | Status |
|---|---|---|---|
| S1 | `privateRoles` never in public query | Role/word leakage | ⚠️ To implement |
| S2 | Guest session verified in every mutation | IDOR, impersonation | ⚠️ To implement |
| S3 | Phase/roundId checked in every game mutation | Replay attacks, out-of-order actions | ⚠️ To implement |
| S4 | Duplicate clue/vote rejected atomically | Race-condition cheating | ⚠️ To implement |
| S5 | LiveKit API secret never in browser bundle | Key compromise | ⚠️ To implement |
| S6 | LiveKit room name = internal ID, not roomCode | Room enumeration | ⚠️ To implement |
| S7 | Server calculates winners/scores, never client | Score manipulation | ⚠️ To implement |
| S8 | Room code is invitation locator, not auth credential | Unauthorized join | ⚠️ To implement |
| S9 | Guest secret stored hashed server-side | Session hijacking | ⚠️ To implement |
| S10 | Chat messages rendered as text, never innerHTML | XSS | ⚠️ To implement |
| S11 | Rate-limit room creation, join, chat messages | Spam/DoS | ⚠️ To implement |
| S12 | Secret data never logged | Accidental leakage | ⚠️ To implement |

### Items confirmed safe by design

- No recording of audio/video (MVP non-goal).
- No global user accounts or persistent social graph.
- No runtime AI during gameplay.
- Offline mode: secrets in memory only, cleared on page unload/handoff.

---

## 4. Potential Issues and Risks

### R1 — Guest auth architecture (HIGH)
No implementation decision made yet on Option A vs B (§2b). Must be decided before Phase 3.

### R2 — Offline secret clearing (MEDIUM)
On the offline pass-the-device flow, the previous player's secret word must be cleared from DOM and state before the device is passed. React state alone is not sufficient — the reveal component must actively unmount/reset, and a "Pass device" confirmation screen must precede each reveal.

### R3 — Convex public query contamination (HIGH)
Any query that returns a `rooms` or `rounds` document must be audited to ensure it contains no `secretWord`, `hintWord`, or `role` fields. The `privateRoles` table must be on a completely separate query path.

### R4 — Tie revote state machine (MEDIUM)
The two-step revote (tied → revote among tied → still tied → imposter wins) requires careful state machine implementation. The revote state must be stored server-side, not computed client-side.

### R5 — Tailwind CSS v4 vs v3 (LOW-MEDIUM)
Current Next.js docs reference `@tailwindcss/postcss` (Tailwind v4 pattern). shadcn/ui currently targets Tailwind v3 config (`tailwind.config.ts`). Verify shadcn/ui compatibility with Tailwind v4 before initialization. If incompatible, pin to Tailwind v3.

### R6 — React 19 canary in Next.js App Router (LOW)
App Router ships React 19 canary features. Some third-party libraries may not yet be compatible. Check `@livekit/components-react` and `convex/react` compatibility with the React version bundled.

### R7 — Browser tab duplication (MEDIUM)
One guest session must not submit duplicate clues/votes from two open tabs. Convex uniqueness checks at mutation level (by `roundId + playerId`) handle this, but the UI should also detect and warn.

### R8 — Word pack seeding (LOW)
Phase 1 needs a sample dev word pack. The 150-entry official pack requires human review — it cannot be AI-generated and shipped directly. Must be a clearly-labeled sample set for Phase 2 development.

---

## 5. Missing Files / Gaps

| Gap | Priority | Phase |
|---|---|---|
| `package.json` | CRITICAL | Phase 1 |
| `app/` directory and all routes | CRITICAL | Phase 1 |
| `convex/` directory and schema | CRITICAL | Phase 3 |
| `lib/game-core/` state machine | HIGH | Phase 2 |
| `.env.local` template (`.env.example`) | HIGH | Phase 1 |
| `tsconfig.json` | HIGH | Phase 1 |
| `vitest.config.ts` | HIGH | Phase 2 |
| `playwright.config.ts` | HIGH | Phase 2 |
| `docs/DECISIONS.md` | MEDIUM | Phase 1 |
| Sample word pack (`lib/offline/sample-words.ts`) | MEDIUM | Phase 2 |
| `docs/IMPLEMENTATION_PLAN.md` | HIGH | Phase 0 (now) |
| `/privacy` and `/terms` pages content | LOW | Pre-launch |
| 150 reviewed official word pairs | MEDIUM | Phase 5 |

---

## 6. Required Environment Variables

> These are the names only. Never store values in this file.

```bash
# Next.js / General
NEXT_PUBLIC_CONVEX_URL=          # Public — Convex deployment URL
NEXT_PUBLIC_APP_URL=             # Public — app's own URL (for invite links)

# Convex (server-side only, set in Convex dashboard)
# (Convex manages its own secrets in the Convex dashboard)

# LiveKit (server-only)
LIVEKIT_API_KEY=                 # Server-only
LIVEKIT_API_SECRET=              # Server-only, NEVER in NEXT_PUBLIC_*
NEXT_PUBLIC_LIVEKIT_URL=         # Public — WebSocket URL for client SDK

# Guest session JWT (if using Option A)
GUEST_JWT_SECRET=                # Server-only, high-entropy secret
GUEST_JWT_ISSUER=                # Server-only, matches Convex auth.config.ts
```

---

## 7. Dependency List (to install in Phase 1)

### Core (Phase 1 — Bootstrap)
```bash
npm i next@latest react@latest react-dom@latest
npm i -D typescript @types/react @types/react-dom @types/node
npm i -D tailwindcss @tailwindcss/postcss postcss
npm i -D eslint eslint-config-next
npm i zod
# shadcn/ui (via CLI, not direct install)
npx shadcn@latest init
```

### Game + Convex (Phase 2–3)
```bash
npm i convex
npm i -D vitest @vitejs/plugin-react jsdom
```

### LiveKit (Phase 4)
```bash
npm i @livekit/components-react livekit-client
npm i livekit-server-sdk  # server-only token signing
```

### Testing (Phase 2+)
```bash
npm i -D @playwright/test
npx playwright install chromium
```

---

## 8. Verdict

The documentation is thorough, internally consistent, and security-conscious. The architecture is sound. The project is ready to begin implementation.

**Blockers before Phase 3:**
1. Decide guest session auth pattern (Option A or B).

**No other blockers before Phase 1.**
