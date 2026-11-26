/**
 * tests/unit/stateMachine.test.ts
 *
 * Tests for lib/game-core/stateMachine.ts
 */

import {
  isValidTransition,
  assertValidTransition,
  assertPhase,
  transitionTo,
  allCluesSubmitted,
  allVotesSubmitted,
} from "@/lib/game-core/stateMachine";
import type { GameState } from "@/lib/game-core/types";
import { GameError } from "@/lib/game-core/types";

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    phase: "lobby",
    players: [],
    turnOrder: [],
    currentTurnIndex: 0,
    clues: [],
    votes: [],
    revoteRound: 0,
    eliminatedPlayerId: null,
    result: null,
    settings: {
      imposterCount: 1,
      wordPackId: "daily-life",
      discussionSeconds: 0,
      revealTimeout: false,
    },
    roundNumber: 1,
    wordEntry: null,
    systemMessage: null,
    ...overrides,
  };
}

describe("isValidTransition", () => {
  it("lobby → role-reveal is valid", () => {
    expect(isValidTransition("lobby", "role-reveal")).toBe(true);
  });

  it("lobby → voting is invalid", () => {
    expect(isValidTransition("lobby", "voting")).toBe(false);
  });

  it("role-reveal → clue-round is valid", () => {
    expect(isValidTransition("role-reveal", "clue-round")).toBe(true);
  });

  it("reveal → imposter-guess is valid", () => {
    expect(isValidTransition("reveal", "imposter-guess")).toBe(true);
  });

  it("reveal → results is valid", () => {
    expect(isValidTransition("reveal", "results")).toBe(true);
  });

  it("results → lobby is valid (new round or exit)", () => {
    expect(isValidTransition("results", "lobby")).toBe(true);
  });

  it("results → role-reveal is valid (play again)", () => {
    expect(isValidTransition("results", "role-reveal")).toBe(true);
  });

  it("clue-round → lobby is invalid", () => {
    expect(isValidTransition("clue-round", "lobby")).toBe(false);
  });
});

describe("assertValidTransition", () => {
  it("does not throw for valid transition", () => {
    expect(() => assertValidTransition("lobby", "role-reveal")).not.toThrow();
  });

  it("throws GameError for invalid transition", () => {
    expect(() => assertValidTransition("voting", "role-reveal")).toThrow(GameError);
  });
});

describe("assertPhase", () => {
  it("does not throw when phase matches", () => {
    const state = makeState({ phase: "voting" });
    expect(() => assertPhase(state, "voting")).not.toThrow();
  });

  it("throws GameError when phase mismatches", () => {
    const state = makeState({ phase: "lobby" });
    expect(() => assertPhase(state, "voting")).toThrow(GameError);
  });
});

describe("transitionTo", () => {
  it("transitions lobby → role-reveal and resets per-round state", () => {
    const state = makeState({
      phase: "lobby",
      players: [
        { id: "p1", name: "A", hasRevealed: true, hasSubmittedClue: true, hasVoted: true, isEliminated: false, score: 5, role: "normal", secretWord: "ROTI" },
      ],
    });
    const next = transitionTo(state, "role-reveal");
    expect(next.phase).toBe("role-reveal");
    expect(next.players[0].hasRevealed).toBe(false);
    expect(next.players[0].hasSubmittedClue).toBe(false);
    expect(next.players[0].secretWord).toBeUndefined();
    // Score preserved
    expect(next.players[0].score).toBe(5);
  });

  it("throws when transition is invalid", () => {
    const state = makeState({ phase: "lobby" });
    expect(() => transitionTo(state, "voting")).toThrow(GameError);
  });
});

describe("allCluesSubmitted", () => {
  it("returns true when all active players submitted", () => {
    const state = makeState({
      players: [
        { id: "p1", name: "A", hasRevealed: true, hasSubmittedClue: true, hasVoted: false, isEliminated: false, score: 0 },
        { id: "p2", name: "B", hasRevealed: true, hasSubmittedClue: true, hasVoted: false, isEliminated: false, score: 0 },
      ],
    });
    expect(allCluesSubmitted(state)).toBe(true);
  });

  it("returns false when a player hasn't submitted", () => {
    const state = makeState({
      players: [
        { id: "p1", name: "A", hasRevealed: true, hasSubmittedClue: true, hasVoted: false, isEliminated: false, score: 0 },
        { id: "p2", name: "B", hasRevealed: true, hasSubmittedClue: false, hasVoted: false, isEliminated: false, score: 0 },
      ],
    });
    expect(allCluesSubmitted(state)).toBe(false);
  });

  it("ignores eliminated players", () => {
    const state = makeState({
      players: [
        { id: "p1", name: "A", hasRevealed: true, hasSubmittedClue: true, hasVoted: false, isEliminated: false, score: 0 },
        { id: "p2", name: "B", hasRevealed: false, hasSubmittedClue: false, hasVoted: false, isEliminated: true, score: 0 },
      ],
    });
    expect(allCluesSubmitted(state)).toBe(true);
  });
});

describe("allVotesSubmitted", () => {
  it("returns true when all active players voted", () => {
    const state = makeState({
      players: [
        { id: "p1", name: "A", hasRevealed: true, hasSubmittedClue: true, hasVoted: true, isEliminated: false, score: 0 },
        { id: "p2", name: "B", hasRevealed: true, hasSubmittedClue: true, hasVoted: true, isEliminated: false, score: 0 },
      ],
    });
    expect(allVotesSubmitted(state)).toBe(true);
  });
});
