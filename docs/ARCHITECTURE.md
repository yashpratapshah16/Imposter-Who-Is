# Technical Architecture

## 1. Stack
- Next.js App Router + TypeScript.
- Tailwind CSS + shadcn/ui.
- Convex for database, queries, mutations, actions, scheduled functions, and realtime subscriptions.
- LiveKit for optional realtime audio/video.
- Zod for runtime validation at API boundaries.
- Vitest for unit tests; Playwright for browser/E2E tests.
- Vercel for Next.js hosting.
- Convex hosted deployment for backend/data.
- LiveKit Cloud initially; self-host only if scale/cost later justifies operations overhead.

## 2. System boundaries
### Next.js
- Routes, UI, server-rendered public pages.
- Guest onboarding and room join experience.
- LiveKit token route/server action.
- UI subscriptions to Convex.
- Never store authoritative role or secret word in public client state.

### Convex
- Authoritative room/player/game state.
- Room creation/join/leave/ready.
- Secret role assignment and private role retrieval.
- Clue submission, discussion lifecycle, voting, tally, final guess, scoring.
- Text chat.
- Word packs and custom pack metadata.
- Scheduled phase transitions and cleanup.
- Server-side authorization and validation.

### LiveKit
- Media rooms for online game rooms.
- Optional audio/video only.
- Short-lived access tokens issued server-side.
- Room name derived from opaque internal room ID, not a guessable public room code.
- No recording in MVP.
- Do not use LiveKit data channels as the source of truth for game state.

### Offline engine
- Pure TypeScript domain logic shared with online rules where possible.
- Local state persisted to IndexedDB/localStorage (avoid storing unnecessary secrets beyond the active session).
- No Convex or LiveKit dependency.
- Use a local random source for offline play; online role assignment must use server-side secure randomness.
- Ensure the offline pass-the-device flow clears/hides prior player's secret screen.

## 3. Online request flow
1. Browser creates a guest session through a server-validated Convex mutation/action.
2. Guest joins room using room code and session credential.
3. Convex returns public room/player state only.
4. Private role retrieval verifies that caller owns the player session.
5. Player submits clue/vote through Convex mutation.
6. Convex validates current phase, player, round, and duplicate action constraints.
7. Convex updates public game state; subscribed clients receive realtime changes.
8. Optional LiveKit token is requested only when user enables media.
9. Text chat uses Convex mutations/subscriptions; apply rate limits and message length caps.

## 4. Suggested route structure
- `/` — landing page
- `/play` — choose online/offline
- `/play/offline` — local game setup and game
- `/join` — enter room code
- `/room/[roomCode]` — online lobby
- `/game/[roomCode]` — active online game
- `/how-to-play` — rules
- `/privacy` — privacy policy
- `/terms` — terms

API:
- `/api/livekit/token` — issue LiveKit access token after verifying room membership and media permission.
- Avoid exposing Convex admin credentials to browser code.

## 5. Suggested source structure
```text
app/
  (marketing)/
    page.tsx
    how-to-play/page.tsx
    privacy/page.tsx
    terms/page.tsx
  play/
    page.tsx
    offline/page.tsx
  join/page.tsx
  room/[roomCode]/page.tsx
  game/[roomCode]/page.tsx
  api/livekit/token/route.ts
components/
  game/
  lobby/
  chat/
  media/
  voting/
  layout/
  ui/
convex/
  schema.ts
  rooms.ts
  guests.ts
  players.ts
  rounds.ts
  roles.ts
  clues.ts
  voting.ts
  chat.ts
  wordPacks.ts
  scoring.ts
  cleanup.ts
lib/
  game-core/
  offline/
  guest-session/
  livekit/
  validation/
  utils/
tests/
  unit/
  e2e/
public/
```

## 6. Convex design principles
- Use public queries only for public room/player fields.
- Keep private role assignments in a separate table or protected query path.
- Do not put secrets in a document returned by a public subscription and hide them in React afterward.
- Mutations are the transaction boundary for game actions.
- Use indexed lookups for room code, room ID, player/session ID, and round ID.
- Use scheduled functions for server-authoritative deadlines.
- Add cleanup for expired rooms, old chat messages, and abandoned guest sessions.
- Use schema validators for every table and function argument.
- Use idempotency keys for sensitive game actions.

## 7. LiveKit behavior
- Media is optional; game works with camera/microphone denied.
- Request camera/mic permission only after explicit user action.
- Provide camera off, mic mute, leave media, and reconnect states.
- Text chat remains independent.
- Issue participant tokens server-side with least privilege and short TTL.
- Validate guest membership before token issuance.
- Limit token grants to the intended room and participant identity.
- Do not expose LiveKit API secret in browser bundle.
- Add clear UX for unsupported browser/device and permission denial.

## 8. Vercel deployment
- Deploy Next.js app to Vercel.
- Deploy Convex separately using Convex deployment workflow.
- Configure production environment variables in Vercel and Convex.
- Use separate development and production Convex deployments.
- Configure LiveKit URL/API key/API secret only in server-side environment.
- Add allowed origins/CORS and trusted URL settings as required by provider docs.
- Test production build and real mobile browsers before launch.

## 9. Performance and cost controls
- Keep word packs local/static or query cached pack metadata; do not call AI during a round.
- Paginate chat and cap message history loaded per room.
- Limit chat message length and send frequency.
- Avoid polling for game state; use Convex subscriptions.
- Use LiveKit only when players opt in.
- Clean up abandoned rooms and media rooms.
- Do not add Redis for MVP: Convex already covers the realtime database and backend functions. Re-evaluate only after measuring a concrete bottleneck.
