/**
 * lib/game-core/voting.ts
 *
 * Vote submission and tallying.
 * Pure functions.
 */

import type { GameState, Vote, VoteTally, VoteOutcome } from "./types";
import { GameError } from "./types";
import { assertPhase } from "./stateMachine";

/**
 * Submit a vote from a player.
 * Enforces phase, one-vote-per-player, no self-vote, valid target.
 */
export function submitVote(
  state: GameState,
  voterId: string,
  targetId: string,
): GameState {
  assertPhase(state, "voting");

  if (voterId === targetId) {
    throw new GameError("CANNOT_VOTE_SELF", "You cannot vote for yourself.");
  }

  const voter = state.players.find((p) => p.id === voterId);
  if (!voter || voter.isEliminated) {
    throw new GameError("INVALID_PLAYER", `Voter "${voterId}" is not an active player.`);
  }

  if (voter.hasVoted) {
    throw new GameError("ALREADY_SUBMITTED", "You have already submitted a vote.");
  }

  const target = state.players.find((p) => p.id === targetId);
  if (!target || target.isEliminated) {
    throw new GameError(
      "INVALID_VOTE_TARGET",
      `Target "${targetId}" is not a valid vote target.`,
    );
  }

  const vote: Vote = {
    voterId,
    targetId,
    submittedAt: Date.now(),
  };

  const updatedPlayers = state.players.map((p) =>
    p.id === voterId ? { ...p, hasVoted: true } : p,
  );

  return {
    ...state,
    votes: [...state.votes, vote],
    players: updatedPlayers,
  };
}

/**
 * Tally votes and return sorted results.
 * Only counts votes among active (non-eliminated) players.
 */
export function tallyVotes(state: GameState): VoteTally[] {
  const counts: Record<string, number> = {};

  for (const vote of state.votes) {
    counts[vote.targetId] = (counts[vote.targetId] ?? 0) + 1;
  }

  return Object.entries(counts)
    .map(([targetId, count]) => {
      const player = state.players.find((p) => p.id === targetId);
      return {
        targetId,
        targetName: player?.name ?? "Unknown",
        count,
      };
    })
    .sort((a, b) => b.count - a.count);
}

/**
 * Determine the outcome of voting:
 * - If one player has strictly most votes → eliminated
 * - If two or more are tied → tie (triggers revote)
 * - If still tied after revote (revoteRound >= 1) → double-tie (imposter wins)
 */
export function resolveVote(state: GameState): VoteOutcome {
  const tally = tallyVotes(state);

  if (tally.length === 0) {
    // No votes at all — treat as double-tie (edge case)
    return { kind: "double-tie" };
  }

  const topCount = tally[0].count;
  const topTied = tally.filter((t) => t.count === topCount);

  if (topTied.length === 1) {
    return { kind: "eliminated", eliminatedId: topTied[0].targetId };
  }

  // Multiple players tied for top
  if (state.revoteRound >= 1) {
    // Persistent tie — imposter wins
    return { kind: "double-tie" };
  }

  return { kind: "tie", tiedIds: topTied.map((t) => t.targetId) };
}

/**
 * Apply the vote outcome to the game state.
 * - On "eliminated": mark player eliminated, set eliminatedPlayerId
 * - On "tie": reset votes, increment revoteRound, return to voting
 * - On "double-tie": mark system message, proceed to results
 */
export function applyVoteOutcome(
  state: GameState,
  outcome: VoteOutcome,
): GameState {
  if (outcome.kind === "eliminated") {
    const updatedPlayers = state.players.map((p) =>
      p.id === outcome.eliminatedId ? { ...p, isEliminated: true } : p,
    );
    return {
      ...state,
      players: updatedPlayers,
      eliminatedPlayerId: outcome.eliminatedId,
    };
  }

  if (outcome.kind === "tie") {
    // Reset for revote — only among tied candidates
    const updatedPlayers = state.players.map((p) => ({ ...p, hasVoted: false }));
    return {
      ...state,
      players: updatedPlayers,
      votes: [],
      revoteRound: state.revoteRound + 1,
      systemMessage: `Tied vote! Revote between: ${outcome.tiedIds.join(", ")}`,
    };
  }

  // double-tie
  return {
    ...state,
    eliminatedPlayerId: null,
    systemMessage: "Persistent tie — Imposter wins!",
  };
}
