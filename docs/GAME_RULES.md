# Game Rules and State Machine

## 1. Round phases
`LOBBY -> ROLE_REVEAL -> CLUE_ROUND -> DISCUSSION -> VOTING -> REVEAL -> IMPOSTER_GUESS (conditional) -> RESULTS -> LOBBY/NEXT_ROUND`

### LOBBY
- Players join, select nickname, and mark Ready.
- Host changes settings and starts the game.
- Start requires 3–10 connected/eligible players.

### ROLE_REVEAL
- Server chooses word, hint, and imposters.
- Each player opens only their own private reveal.
- Online: reveal is delivered to the authenticated guest session.
- Offline: device is passed around; reveal must be hidden before handoff.
- The round cannot proceed until all players confirm they have viewed their role, or host starts after a configurable reveal timeout.

### CLUE_ROUND
- Server publishes turn order.
- Each player submits exactly one word.
- Validate trimmed input has exactly one token; reject whitespace-separated phrases, punctuation-only input, and empty input.
- Normalize Unicode and whitespace. Do not over-restrict valid Hinglish transliterations.
- A player cannot edit after accepted submission, except host reset before the next player acts.
- Do not reveal the secret role through clue UI.

### DISCUSSION
- Optional countdown: off/60/90/120 seconds.
- Online room supports text chat and optional LiveKit media.
- Offline room uses in-person discussion.
- Chat is disabled or read-only during voting/results according to room setting.

### VOTING
- Each active player submits one private vote.
- Vote target must be another eligible player.
- Votes remain hidden until voting closes.
- Server rejects duplicate votes and votes outside the phase.
- If top vote is unique, that player is selected.
- If tied, revote among tied candidates.
- If still tied after revote, imposter wins in MVP.

### REVEAL
- Reveal selected player's role.
- If selected player is an imposter, transition to IMPOSTER_GUESS.
- If selected player is not an imposter, imposter wins.
- If all imposters are eliminated in a future multi-imposter mode, evaluate remaining imposters before final result.

### IMPOSTER_GUESS
- Imposter gets one final attempt to guess the secret word.
- Guess is submitted privately and normalized against answer plus approved aliases.
- Correct guess: imposter wins.
- Incorrect guess: non-imposters win.
- For multiple imposters, MVP allows the eliminated imposter to make the guess; document this behavior in room settings.

### RESULTS
- Show secret word, hint, imposter(s), votes, outcome, and score changes.
- Never expose secret data before this phase.
- Host can start another round or return to lobby.

## 2. Suggested scoring (MVP)
- Non-imposter wins: each non-imposter +2.
- Imposter wins by avoiding elimination: each imposter +2.
- Imposter caught but guesses word correctly: imposter +3; others +0.
- Optional participation point: +1 for submitting a valid clue and vote.
- Scores are room-session scores, not global accounts.

Keep scoring configurable in one server-side function. Do not hardcode scoring in UI components.

## 3. Edge cases
- Player disconnects during lobby: show disconnected; host may remove them.
- Player disconnects during clue/vote: allow reconnect grace period (e.g. 60 seconds); do not silently cast a vote.
- If player fails to reconnect: host may remove them if remaining count stays >=3; otherwise cancel round safely.
- Host disconnects: elect a new host deterministically (oldest joined connected player) after grace period.
- Host closes room: end session and clean up room state.
- Player refreshes: restore same guest session and room membership when token is valid.
- Browser tab duplicates: one guest session should not submit duplicate clues/votes.
- Concurrent actions: use Convex mutations with phase/version checks and idempotency keys.
- Timer expiry: server-side scheduled action advances phase; client timers are display-only.
- Room code collision: generate cryptographically random code and enforce unique index/retry.
- Custom pack removed during active game: snapshot selected word IDs at round start; current round remains stable.
- No eligible word: prevent start and ask host to select another pack.

## 4. Game state invariants
- Only server-authoritative mutations advance phase.
- Exactly one active phase at a time.
- One accepted clue per player per round.
- One accepted vote per player per voting phase.
- Secret word and role are never in public room documents.
- Every accepted action checks room ID, session identity, current phase, player status, and round ID.
- All timer/phase transitions are idempotent.
