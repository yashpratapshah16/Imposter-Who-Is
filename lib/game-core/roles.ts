/**
 * lib/game-core/roles.ts
 *
 * Role assignment and word selection.
 * Pure functions — accepts an injectable random function for testability.
 */

import type { Player, WordEntry, GameSettings, GameState } from "./types";
import { GameError } from "./types";

/** Minimum and maximum players */
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;

/**
 * Validate player count before starting.
 */
export function validatePlayerCount(
  players: Player[],
  settings: GameSettings,
): void {
  if (players.length < MIN_PLAYERS) {
    throw new GameError(
      "INSUFFICIENT_PLAYERS",
      `Need at least ${MIN_PLAYERS} players to start, got ${players.length}.`,
    );
  }
  if (players.length > MAX_PLAYERS) {
    throw new GameError(
      "INSUFFICIENT_PLAYERS",
      `Maximum ${MAX_PLAYERS} players, got ${players.length}.`,
    );
  }
  const maxImposters = Math.floor((players.length - 1) / 2);
  if (settings.imposterCount < 1 || settings.imposterCount > maxImposters) {
    throw new GameError(
      "INSUFFICIENT_PLAYERS",
      `Imposter count must be between 1 and ${maxImposters} for ${players.length} players.`,
    );
  }
}

/**
 * Select a random word entry from an available pool.
 * @param pool - Available word entries
 * @param rng  - Seedable random function (defaults to Math.random)
 */
export function selectWord(
  pool: WordEntry[],
  rng: () => number = Math.random,
): WordEntry {
  if (pool.length === 0) {
    throw new GameError(
      "INVALID_PHASE",
      "No word entries available in this pack.",
    );
  }
  const idx = Math.floor(rng() * pool.length);
  return pool[idx];
}

/**
 * Randomly shuffle an array (Fisher-Yates).
 * Returns a new array; does not mutate the input.
 */
export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Assign roles to players.
 * Returns an updated list of players with role, secretWord, and imposterHint set.
 * Order of players in the returned list matches the input order.
 *
 * @param players       - Current player list
 * @param wordEntry     - Selected word for this round
 * @param imposterCount - How many imposters
 * @param rng           - Random function
 */
export function assignRoles(
  players: Player[],
  wordEntry: WordEntry,
  imposterCount: number,
  rng: () => number = Math.random,
): Player[] {
  if (players.length < MIN_PLAYERS) {
    throw new GameError(
      "INSUFFICIENT_PLAYERS",
      `Need at least ${MIN_PLAYERS} players.`,
    );
  }

  // Pick imposter indices from shuffled positions
  const indices = shuffle(
    players.map((_, i) => i),
    rng,
  );
  const imposterIndices = new Set(indices.slice(0, imposterCount));

  return players.map((player, i) => {
    const isImposter = imposterIndices.has(i);
    return {
      ...player,
      role: isImposter ? "imposter" : "normal",
      secretWord: isImposter ? undefined : wordEntry.answer,
      imposterHint: isImposter ? wordEntry.hintWord : undefined,
      hasRevealed: false,
      hasSubmittedClue: false,
      hasVoted: false,
      isEliminated: false,
    };
  });
}

/**
 * Generate a randomized clue turn order (player IDs).
 * Shuffles all non-eliminated players.
 */
export function generateTurnOrder(
  players: Player[],
  rng: () => number = Math.random,
): string[] {
  const active = players.filter((p) => !p.isEliminated).map((p) => p.id);
  return shuffle(active, rng);
}

/**
 * Apply role assignment and turn order to game state.
 * Returns updated GameState (immutable).
 */
export function applyRoleAssignment(
  state: GameState,
  wordEntry: WordEntry,
  rng: () => number = Math.random,
): GameState {
  const { settings } = state;
  const assignedPlayers = assignRoles(
    state.players,
    wordEntry,
    settings.imposterCount,
    rng,
  );
  const turnOrder = generateTurnOrder(assignedPlayers, rng);

  return {
    ...state,
    players: assignedPlayers,
    wordEntry,
    turnOrder,
    currentTurnIndex: 0,
  };
}
