/**
 * lib/game-core/stateMachine.ts
 *
 * Phase transition logic for the Imposter game.
 * Pure functions — no side effects.
 */

import {
  type GamePhase,
  type GameState,
  PHASE_TRANSITIONS,
  GameError,
} from "./types";

/**
 * Returns true if transitioning from `from` to `to` is a valid move.
 */
export function isValidTransition(from: GamePhase, to: GamePhase): boolean {
  return PHASE_TRANSITIONS[from].includes(to);
}

/**
 * Assert that a transition is valid; throw GameError otherwise.
 */
export function assertValidTransition(from: GamePhase, to: GamePhase): void {
  if (!isValidTransition(from, to)) {
    throw new GameError(
      "INVALID_PHASE",
      `Cannot transition from "${from}" to "${to}".`,
    );
  }
}

/**
 * Assert that the current game phase matches the expected phase.
 * Used to guard actions (submit clue, vote, etc.).
 */
export function assertPhase(state: GameState, expected: GamePhase): void {
  if (state.phase !== expected) {
    throw new GameError(
      "INVALID_PHASE",
      `Action requires phase "${expected}", but current phase is "${state.phase}".`,
    );
  }
}

/**
 * Returns the next phase after all role reveals are done.
 * (role-reveal → clue-round)
 */
export function allPlayersRevealed(state: GameState): boolean {
  return state.players.every((p) => p.hasRevealed || p.isEliminated);
}

/**
 * Returns true when every active player has submitted a clue.
 */
export function allCluesSubmitted(state: GameState): boolean {
  const active = state.players.filter((p) => !p.isEliminated);
  return active.every((p) => p.hasSubmittedClue);
}

/**
 * Returns true when every active player has submitted a vote.
 */
export function allVotesSubmitted(state: GameState): boolean {
  const active = state.players.filter((p) => !p.isEliminated);
  return active.every((p) => p.hasVoted);
}

/**
 * Transition the game to a new phase, resetting per-phase state as needed.
 * Returns a new GameState (immutable update).
 */
export function transitionTo(state: GameState, to: GamePhase): GameState {
  assertValidTransition(state.phase, to);

  const base: GameState = { ...state, phase: to, systemMessage: null };

  switch (to) {
    case "role-reveal":
      // Reset per-round flags on all players
      return {
        ...base,
        clues: [],
        votes: [],
        revoteRound: 0,
        eliminatedPlayerId: null,
        result: null,
        currentTurnIndex: 0,
        players: base.players.map((p) => ({
          ...p,
          hasRevealed: false,
          hasSubmittedClue: false,
          hasVoted: false,
          isEliminated: false,
          role: undefined,
          secretWord: undefined,
          imposterHint: undefined,
        })),
      };

    case "clue-round":
      return {
        ...base,
        clues: [],
        currentTurnIndex: 0,
        players: base.players.map((p) => ({
          ...p,
          hasSubmittedClue: false,
        })),
      };

    case "voting":
      return {
        ...base,
        votes: [],
        players: base.players.map((p) => ({
          ...p,
          hasVoted: false,
        })),
      };

    default:
      return base;
  }
}
