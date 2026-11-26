/**
 * lib/game-core/clues.ts
 *
 * Clue submission and validation.
 * Pure functions.
 */

import type { GameState, Clue } from "./types";
import { GameError } from "./types";
import { assertPhase } from "./stateMachine";
import { isSingleToken, normalizeText } from "./validation";

/**
 * Validate a raw clue string.
 * Returns the normalized clue, or throws GameError.
 */
export function validateClue(raw: string): string {
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    throw new GameError("INVALID_CLUE", "Clue cannot be empty.");
  }

  if (!isSingleToken(trimmed)) {
    throw new GameError(
      "INVALID_CLUE",
      "Clue must be a single word with no spaces.",
    );
  }

  // Reject punctuation/symbol-only input (e.g. "!!!" or "...")
  // Must contain at least one letter or number
  if (!/[a-zA-Z0-9\u00C0-\u024F\u0900-\u097F]/.test(trimmed)) {
    throw new GameError(
      "INVALID_CLUE",
      "Clue must contain at least one letter or number.",
    );
  }

  return normalizeText(trimmed);
}

/**
 * Submit a clue for the current player on their turn.
 * Returns updated GameState (immutable).
 *
 * Enforces:
 * - Correct phase (clue-round)
 * - Correct player turn
 * - Player hasn't already submitted
 * - Clue is valid (single non-empty token)
 */
export function submitClue(
  state: GameState,
  playerId: string,
  rawClue: string,
): GameState {
  assertPhase(state, "clue-round");

  const player = state.players.find((p) => p.id === playerId);
  if (!player) {
    throw new GameError("INVALID_PLAYER", `Player "${playerId}" not found.`);
  }

  if (player.isEliminated) {
    throw new GameError("INVALID_PLAYER", "Eliminated players cannot submit clues.");
  }

  if (player.hasSubmittedClue) {
    throw new GameError("ALREADY_SUBMITTED", "Player has already submitted a clue.");
  }

  // Enforce turn order
  const expectedId = state.turnOrder[state.currentTurnIndex];
  if (playerId !== expectedId) {
    throw new GameError(
      "WRONG_TURN",
      `It is not ${playerId}'s turn. Expected: ${expectedId}.`,
    );
  }

  const normalizedClue = validateClue(rawClue);

  if (state.clues.some((c) => c.clue === normalizedClue)) {
    throw new GameError(
      "INVALID_CLUE",
      `"${normalizedClue}" has already been used as a clue this round. Please choose a different clue.`,
    );
  }

  const clue: Clue = {
    playerId,
    playerName: player.name,
    clue: normalizedClue,
    turnIndex: state.currentTurnIndex,
    submittedAt: Date.now(),
  };

  const updatedPlayers = state.players.map((p) =>
    p.id === playerId ? { ...p, hasSubmittedClue: true } : p,
  );

  return {
    ...state,
    clues: [...state.clues, clue],
    players: updatedPlayers,
    currentTurnIndex: state.currentTurnIndex + 1,
  };
}
