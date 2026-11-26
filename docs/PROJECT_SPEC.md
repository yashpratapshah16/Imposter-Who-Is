# Project Specification

## 1. Product overview
**Working title:** Imposter  
**Product type:** Multiplayer social-deduction party game  
**Platforms:** Responsive web; desktop, tablet, and mobile browsers  
**Hosting:** Vercel  
**Audience:** Friends and family groups, especially Indian users who commonly mix English and Hindi/Hinglish.

The product supports:
1. **Offline mode:** 3–10 people share one device. The device is passed around for private role reveal; discussion and voting happen in person.
2. **Online mode:** 3–10 guests join a private room using a room code or invite link. They play with realtime game state, text chat, and optional audio/video.

## 2. Locked product decisions
| Decision | Specification |
|---|---|
| Player count | Minimum 3, maximum 10 |
| Authentication | Guest identity; nickname required |
| Video | Optional; never required to play |
| Chat | Realtime text chat plus optional voice/video |
| Language | Hinglish-friendly; English-first vocabulary with familiar Hindi/Hinglish support |
| Visual design | Minimal, clean, modern game UI |
| Official word content | Pre-generated and curated |
| Custom word packs | Host can create and select packs |
| Deployment | Vercel |
| Database/realtime | Convex |
| Media | LiveKit |

## 3. Core round flow
1. Host creates a room and configures the round.
2. Players join with a nickname; each player marks Ready.
3. Host starts when at least 3 players are present and all required players are ready.
4. Server selects a secret word and one or more imposters according to settings.
5. Normal players receive the secret word privately. Imposters receive only the one-word hint privately.
6. Each player, in turn order, says exactly one related word. Online, the current player can submit their word as text or say it aloud. For MVP, typed word submission is the reliable game record; voice discussion remains optional.
7. After all players have contributed, the discussion phase opens. Players can discuss through in-person conversation or optional online voice/video and text chat.
8. Voting opens. Each eligible player casts one private vote.
9. Votes are tallied and the eliminated/suspected player is revealed.
10. If the imposter is caught, the imposter gets one final secret-word guess.
11. If the guess is correct, the imposter wins the round. Otherwise, the non-imposters win.
12. If a non-imposter is voted out, the imposter wins (unless a future game mode defines another condition).
13. Show result, update round score, and offer rematch/next round.

**MVP voting rule:** If the highest vote count is tied, run one revote among tied players only. If the second vote is still tied, the imposter wins the round. This is deterministic and avoids an endless tie loop.

## 4. Roles and privacy
- **Host:** Creates/configures room, starts game, can end room. Host is not automatically exempt from being an imposter.
- **Player:** Participates in round, submits one-word clue, votes.
- **Imposter:** Receives one-word hint instead of secret word.
- Roles are assigned by trusted server logic. A client must never choose or alter its own role.
- Secret word and role are delivered only to the authorized player's session.
- No player can query another player's role or private word through public room subscriptions.

## 5. Room settings
MVP settings:
- Word pack/category selection.
- Number of imposters: default 1. For 3–5 players, recommend 1; for 6–10 players, host may choose 1 or 2.
- Discussion timer: off, 60, 90, or 120 seconds.
- Clue order: random or host-defined seat order (default random).
- Custom word pack inclusion.
- Optional video/voice room toggle.
- Language display: English, Hinglish-friendly labels (MVP default), with future Hindi localization support.

Validation:
- Player count always 3–10.
- Imposter count must be less than player count.
- At least one non-imposter must remain.
- Only host can change room settings before a round starts.

## 6. Word and hint content
Each official word entry stores:
- Secret word.
- Exactly one hint word for imposters.
- Category.
- Difficulty.
- Language/locale metadata.
- Optional accepted answer aliases for final guess validation.
- Content status and review metadata.

Example:
| Secret word | Imposter hint | Category | Difficulty |
|---|---|---|---|
| ROTI | ROUND | Indian Food | Easy |
| KEYCHAIN | KEYS | Everyday Objects | Easy |
| UMBRELLA | RAIN | Everyday Objects | Easy |
| PRESSURE COOKER | WHISTLE | Kitchen | Easy |
| VADA PAV | MUMBAI | Indian Food | Easy |

Important: The game hint itself is one word, even if the secret answer is a multi-word phrase. Prefer single-word secret answers for the first packs to simplify gameplay.

Hint quality rubric:
- One word only; no spaces, punctuation, emoji, or sentence fragments.
- Familiar word appropriate for casual players.
- Semantically related to the answer.
- Helpful but not an exact synonym or direct answer.
- Not too broad (e.g. `THING`) and not too revealing (e.g. `BREAD` for `ROTI` may be too close).
- No answer leakage in the hint.
- Every official pair should be human-reviewed before publication.
- Store multiple accepted spellings/aliases for Indian names where useful.

## 7. Initial word pack categories
- Everyday objects: keychain, bottle, charger, wallet, umbrella, toothbrush, mirror, bucket.
- Indian food: roti, dosa, samosa, jalebi, biryani, idli, dhokla, vada pav.
- Home and kitchen: pressure cooker, tawa, mixer, fridge, bedsheet, doormat.
- Indian places: Mumbai, Goa, Jaipur, Taj Mahal, Gateway of India.
- Indian cinema and famous people: widely known actors, musicians, athletes, public figures. Avoid defamatory or sensitive framing.
- Sports and entertainment: cricket, IPL, football, Bollywood, music.
- Festivals and daily life: Diwali, Holi, wedding, school, railway station, local train.

Start with at least 150 reviewed pairs across categories. Do not ship unreviewed AI output as official content.

## 8. UX and visual direction
- Minimal, polished, mobile-first game interface.
- Clear typography, strong contrast, generous spacing.
- Use restrained color: neutral surfaces with one primary accent and clear status colors.
- Use motion only for meaningful moments: role reveal, turn change, vote confirmation, result.
- Avoid dashboard-like layouts, excessive gradients, neon overload, or tiny controls.
- Large tap targets and clear status labels.
- Always show current phase and whose turn it is.
- Private reveal screen should include a deliberate “Hold to reveal” or tap-to-reveal interaction and an explicit “Hide” action.
- Offline mode must warn the current player to hide the screen before passing the device.

## 9. Accessibility and usability
- Keyboard-accessible controls.
- Visible focus states.
- Color is never the only indicator of state.
- Respect reduced-motion preference.
- Camera/microphone permission is requested only after the player explicitly enables media.
- Text chat remains available if media permissions fail.
- Reconnection state is visible and understandable.

## 10. MVP acceptance criteria
- A 3–10 player offline game can complete a full round without internet.
- A 3–10 player online game can be created and joined by room code/link.
- Every player receives only their own secret information.
- Imposter receives exactly one hint word, not the secret word.
- Each player can submit only one clue per round, and it must be one word.
- Each player can vote only once per voting phase.
- A player cannot vote for themselves (unless later explicitly enabled).
- Server validates phase transitions, player eligibility, vote uniqueness, and winner.
- Text chat synchronizes in real time.
- Video/voice can be enabled or disabled independently.
- Host can create a custom word pack and use it in a room.
- Refresh/reconnect does not duplicate actions or leak secret data.
- Production build deploys successfully to Vercel.
