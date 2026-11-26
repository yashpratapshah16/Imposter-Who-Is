# Data Model, Authorization, and Security

## 1. Suggested tables
Exact Convex schema should be authored by the implementation agent after reviewing current Convex docs. These are logical entities, not a demand to copy this shape blindly.

### rooms
- roomId
- roomCode (unique indexed)
- hostPlayerId
- status: lobby | active | closed
- settings
- createdAt
- expiresAt
- currentRoundId
- version

### players
- roomId
- playerId
- guestSessionId
- nickname
- joinedAt
- isReady
- connectionStatus
- isHost
- score
- leftAt (optional)

### rounds
- roomId
- roundNumber
- phase
- phaseStartedAt
- phaseDeadline (optional)
- turnOrder
- wordPackId
- selectedWordId
- imposterCount
- actionVersion
- result (only after reveal/results)

### privateRoles
- roundId
- playerId
- role
- secretWord (normal players only, or shared round secret stored behind protected access)
- imposterHint (imposters only)
- revealedAt

### clues
- roundId
- playerId
- clue
- submittedAt
- turnIndex

### votes
- roundId
- voterPlayerId
- targetPlayerId
- submittedAt
- voteRevision

### chatMessages
- roomId
- playerId
- message
- createdAt
- messageType: text/system

### wordPacks
- ownerPlayerId (null for official)
- name
- description
- locale
- category
- visibility: official | private | room
- status: draft | active | archived
- createdAt

### wordEntries
- packId
- answer
- hintWord
- aliases
- difficulty
- category
- locale
- reviewStatus
- createdAt

## 2. Guest session security
- Nickname is display-only, never an authentication credential.
- Generate a high-entropy random guest session secret using cryptographically secure randomness.
- Store only a hash of the secret server-side where practical.
- Browser stores the secret in a secure, same-site, HttpOnly cookie when the architecture supports it; do not put long-lived secrets in URL query strings.
- Room code is an invitation locator, not proof of identity.
- Rejoining requires a valid guest session credential or a deliberate host-approved recovery flow.
- Rate-limit room creation, join attempts, nickname changes, and chat.
- Sanitize and length-limit nicknames; reject control characters and impersonation of reserved system labels.

## 3. Authorization matrix
| Action | Guest player | Host | Server |
|---|---:|---:|---:|
| View public lobby | Yes | Yes | Yes |
| View own role | Yes | Yes | Yes |
| View another role before reveal | No | No | Yes |
| Change room settings | No | Yes | Yes |
| Start round | No | Yes | Yes |
| Submit own clue | Yes, correct phase | Yes, correct phase | Validates |
| Submit own vote | Yes, correct phase | Yes, correct phase | Validates |
| Force phase transition | No | No (except approved host controls) | Yes |
| Issue LiveKit token | Request only | Request only | Validates |
| Read chat | Room member | Room member | Yes |

## 4. Critical security requirements
1. Do not return private role data from public room queries.
2. Do not trust playerId, role, host status, vote count, phase, or winner supplied by the client.
3. Every mutation verifies caller's guest session and room membership.
4. Validate current phase and round ID inside the mutation.
5. Enforce one clue and one vote per player using transaction-safe checks.
6. Make phase transitions idempotent and version-checked.
7. Server calculates results and scoring.
8. Keep provider secrets server-only.
9. Validate LiveKit room membership before issuing a token.
10. Escape/render chat as text; do not inject raw HTML.
11. Rate-limit and cap chat content.
12. Avoid logging secret words, role assignments, guest secrets, or LiveKit tokens.
13. Add automated tests for attempts to read another player's role and submit duplicate actions.
14. Use HTTPS in production and secure cookie attributes.
15. Add privacy/terms pages before public release.

## 5. Data retention
- Guest identity should be ephemeral.
- Rooms and chat should expire after a defined inactivity period.
- MVP suggestion: remove abandoned rooms after 24 hours and delete old chat with room cleanup.
- Do not retain media recordings.
- Publish a clear privacy policy describing data stored and retention.
