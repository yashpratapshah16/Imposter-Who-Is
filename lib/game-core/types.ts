/**
 * lib/game-core/types.ts
 *
 * All shared domain types for the Imposter game engine.
 * Pure TypeScript — no React, no Convex, no I/O.
 */

// ─── Game Phase ────────────────────────────────────────────────────────────

export type GamePhase =
  | "lobby"
  | "role-reveal"
  | "clue-round"
  | "discussion"
  | "voting"
  | "reveal"
  | "imposter-guess"
  | "results";

/** Legal phase transitions (from → to) */
export const PHASE_TRANSITIONS: Record<GamePhase, GamePhase[]> = {
  lobby:           ["role-reveal"],
  "role-reveal":   ["clue-round"],
  "clue-round":    ["discussion"],
  discussion:      ["voting"],
  voting:          ["reveal"],
  reveal:          ["imposter-guess", "results"],
  "imposter-guess":["results"],
  results:         ["lobby", "role-reveal"],
};

// ─── Roles ─────────────────────────────────────────────────────────────────

export type PlayerRole = "normal" | "imposter";

// ─── Difficulty / Category ─────────────────────────────────────────────────

export type Difficulty = "easy" | "medium" | "hard";

export type Category =
  | "everyday-objects"
  | "indian-food"
  | "home-kitchen"
  | "india-places"
  | "famous-people"
  | "sports-entertainment"
  | "animals"
  | "school"
  | "custom";

// ─── Word Entry ────────────────────────────────────────────────────────────

export interface WordEntry {
  id: string;
  answer: string;        // e.g. "ROTI"
  hintWord: string;      // e.g. "ROUND"
  aliases: string[];     // e.g. ["CHAPATI", "CHAPATTI"]
  category: Category;
  difficulty: Difficulty;
  locale: string;        // e.g. "en-IN"
  reviewStatus: "approved" | "pending";
}

// ─── Player ────────────────────────────────────────────────────────────────

export interface Player {
  id: string;
  name: string;
  /** Undefined until roles are assigned */
  role?: PlayerRole;
  /** Set for normal players; undefined for imposters */
  secretWord?: string;
  /** Set for imposters; undefined for normal players */
  imposterHint?: string;
  /** Whether this player has revealed their role card */
  hasRevealed: boolean;
  /** Whether this player has submitted their clue */
  hasSubmittedClue: boolean;
  /** Whether this player has submitted their vote */
  hasVoted: boolean;
  /** True if this player was eliminated this round */
  isEliminated: boolean;
  /** Running score across rounds */
  score: number;
}

// ─── Clue ──────────────────────────────────────────────────────────────────

export interface Clue {
  playerId: string;
  playerName: string;
  clue: string;
  turnIndex: number;
  submittedAt: number; // ms timestamp
}

// ─── Vote ──────────────────────────────────────────────────────────────────

export interface Vote {
  voterId: string;
  targetId: string;
  submittedAt: number;
}

// ─── Vote Tally ────────────────────────────────────────────────────────────

export interface VoteTally {
  targetId: string;
  targetName: string;
  count: number;
}

// ─── Vote Result ───────────────────────────────────────────────────────────

export type VoteOutcome =
  | { kind: "eliminated"; eliminatedId: string }
  | { kind: "tie"; tiedIds: string[] }   // triggers revote
  | { kind: "double-tie" };              // imposter wins in MVP

// ─── Round Result ──────────────────────────────────────────────────────────

export type RoundOutcome =
  | "imposters-win-vote"        // non-imposter eliminated
  | "imposters-win-guess"       // imposter guessed correctly
  | "players-win"               // imposter caught + wrong guess
  | "imposters-win-double-tie"; // persistent tie

export interface RoundResult {
  outcome: RoundOutcome;
  eliminatedPlayerId: string | null;
  eliminatedIsImposter: boolean;
  imposterGuess: string | null;
  guessWasCorrect: boolean;
  secretWord: string;
  hintWord: string;
  imposterId: string; // first imposter (MVP: single imposter)
  votes: VoteTally[];
  scoreDeltas: Record<string, number>; // playerId → Δ score
}

// ─── Game Settings ─────────────────────────────────────────────────────────

export interface GameSettings {
  imposterCount: number;        // 1 by default; ≥1 and < floor(players/2)
  wordPackId: string;
  wordPackIds?: string[];       // multiple selected word packs
  customWordPool?: WordEntry[]; // optional client-side custom/uploaded word entries for offline play
  discussionSeconds: number;    // 0 = no timer
  revealTimeout: boolean;       // whether host can skip reveal
}

// ─── Full Game State ───────────────────────────────────────────────────────

export interface GameState {
  phase: GamePhase;
  players: Player[];
  turnOrder: string[];         // playerIds in clue turn order
  currentTurnIndex: number;    // index into turnOrder
  clues: Clue[];
  votes: Vote[];
  revoteRound: number;         // 0 = first vote; 1 = revote
  eliminatedPlayerId: string | null;
  result: RoundResult | null;
  settings: GameSettings;
  roundNumber: number;
  /** Selected word entry for this round */
  wordEntry: WordEntry | null;
  /** System message for display (e.g. "Revote triggered") */
  systemMessage: string | null;
}

// ─── Error Types ───────────────────────────────────────────────────────────

export type GameErrorCode =
  | "INVALID_PHASE"
  | "INVALID_PLAYER"
  | "ALREADY_SUBMITTED"
  | "INVALID_CLUE"
  | "INVALID_VOTE_TARGET"
  | "CANNOT_VOTE_SELF"
  | "WRONG_TURN"
  | "INSUFFICIENT_PLAYERS"
  | "ALREADY_REVEALED"
  | "NOT_IMPOSTER";

export class GameError extends Error {
  constructor(
    public readonly code: GameErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "GameError";
  }
}

// ─── Scoring constants ─────────────────────────────────────────────────────

export const SCORING = {
  /** Non-imposter player wins */
  normalPlayerWin: 2,
  /** Imposter wins by avoiding elimination */
  imposterWinEvade: 2,
  /** Imposter caught but guesses correctly */
  imposterWinGuess: 3,
  /** Participation: submitted clue */
  participationClue: 1,
  /** Participation: submitted vote */
  participationVote: 1,
} as const;
