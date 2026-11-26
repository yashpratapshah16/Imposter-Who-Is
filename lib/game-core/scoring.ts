/**
 * lib/game-core/scoring.ts
 *
 * Pure scoring functions.
 * Returns score deltas (Record<playerId, Δscore>).
 */

import type { GameState, RoundResult, RoundOutcome } from "./types";
import { SCORING } from "./types";
import { guessMatchesAnswer } from "./validation";

/**
 * Calculate score deltas for a completed round.
 *
 * Rules (from GAME_RULES.md §2):
 * - Non-imposter wins: each non-imposter +2
 * - Imposter wins by avoiding elimination: each imposter +2
 * - Imposter caught but guesses correctly: imposter +3, others +0
 * - Participation: submitted clue +1, submitted vote +1
 */
export function calculateScoreDeltas(
  state: GameState,
  outcome: RoundOutcome,
): Record<string, number> {
  const deltas: Record<string, number> = {};

  for (const player of state.players) {
    deltas[player.id] = 0;
  }

  for (const player of state.players) {
    const isImposter = player.role === "imposter";

    // Participation
    if (player.hasSubmittedClue) {
      deltas[player.id] += SCORING.participationClue;
    }
    if (player.hasVoted) {
      deltas[player.id] += SCORING.participationVote;
    }

    // Outcome bonuses
    switch (outcome) {
      case "players-win":
        if (!isImposter) deltas[player.id] += SCORING.normalPlayerWin;
        break;
      case "imposters-win-vote":
      case "imposters-win-double-tie":
        if (isImposter) deltas[player.id] += SCORING.imposterWinEvade;
        break;
      case "imposters-win-guess":
        if (isImposter) deltas[player.id] += SCORING.imposterWinGuess;
        break;
    }
  }

  return deltas;
}

/**
 * Apply score deltas to player scores in the state.
 * Returns updated players array.
 */
export function applyScoreDeltas(
  state: GameState,
  deltas: Record<string, number>,
): GameState {
  return {
    ...state,
    players: state.players.map((p) => ({
      ...p,
      score: p.score + (deltas[p.id] ?? 0),
    })),
  };
}

/**
 * Build the full RoundResult from the current state after voting/guess.
 *
 * @param state           - Current state (post-elimination)
 * @param imposterGuess   - The imposter's final guess string (or null if skipped / N/A)
 */
export function buildRoundResult(
  state: GameState,
  imposterGuess: string | null,
): RoundResult {
  if (!state.wordEntry) {
    throw new Error("Cannot build result: wordEntry is null.");
  }

  const { wordEntry, eliminatedPlayerId, players } = state;
  const imposter = players.find((p) => p.role === "imposter");

  if (!imposter) {
    throw new Error("Cannot build result: no imposter found.");
  }

  const eliminatedPlayer = eliminatedPlayerId
    ? players.find((p) => p.id === eliminatedPlayerId)
    : null;

  const eliminatedIsImposter = eliminatedPlayer?.role === "imposter";

  let guessWasCorrect = false;
  if (imposterGuess !== null && eliminatedIsImposter) {
    guessWasCorrect = guessMatchesAnswer(
      imposterGuess,
      wordEntry.answer,
      wordEntry.aliases,
    );
  }

  // Determine outcome
  let outcome: RoundOutcome;

  if (!eliminatedPlayerId) {
    // Double-tie scenario
    outcome = "imposters-win-double-tie";
  } else if (!eliminatedIsImposter) {
    // A normal player was eliminated — imposter wins
    outcome = "imposters-win-vote";
  } else if (guessWasCorrect) {
    // Imposter was caught but guessed the word
    outcome = "imposters-win-guess";
  } else {
    // Imposter was caught and failed to guess — players win
    outcome = "players-win";
  }

  const scoreDeltas = calculateScoreDeltas(state, outcome);

  // Tally for display
  const voteCounts: Record<string, number> = {};
  for (const vote of state.votes) {
    voteCounts[vote.targetId] = (voteCounts[vote.targetId] ?? 0) + 1;
  }
  const votes = Object.entries(voteCounts)
    .map(([targetId, count]) => ({
      targetId,
      targetName: players.find((p) => p.id === targetId)?.name ?? "?",
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    outcome,
    eliminatedPlayerId: eliminatedPlayerId ?? null,
    eliminatedIsImposter,
    imposterGuess,
    guessWasCorrect,
    secretWord: wordEntry.answer,
    hintWord: wordEntry.hintWord,
    imposterId: imposter.id,
    votes,
    scoreDeltas,
  };
}
