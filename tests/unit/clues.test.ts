/**
 * tests/unit/clues.test.ts
 *
 * Tests for lib/game-core/clues.ts
 */

import { validateClue, submitClue } from "@/lib/game-core/clues";
import { GameError } from "@/lib/game-core/types";
import type { GameState, Player, WordEntry } from "@/lib/game-core/types";

// ─── Helpers ───────────────────────────────────────────────────────────────

const MOCK_WORD: WordEntry = {
  id: "test-001",
  answer: "ROTI",
  hintWord: "ROUND",
  aliases: ["CHAPATI"],
  category: "indian-food",
  difficulty: "easy",
  locale: "en-IN",
  reviewStatus: "approved",
};

function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    id: "p0",
    name: "Alice",
    role: "normal",
    secretWord: "ROTI",
    hasRevealed: true,
    hasSubmittedClue: false,
    hasVoted: false,
    isEliminated: false,
    score: 0,
    ...overrides,
  };
}

function makeClueRoundState(overrides: Partial<GameState> = {}): GameState {
  const players: Player[] = [
    makePlayer({ id: "p0", name: "Alice" }),
    makePlayer({ id: "p1", name: "Bob" }),
    makePlayer({ id: "p2", name: "Carol" }),
  ];
  return {
    phase: "clue-round",
    players,
    turnOrder: ["p0", "p1", "p2"],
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
    wordEntry: MOCK_WORD,
    systemMessage: null,
    ...overrides,
  };
}

// ─── validateClue ──────────────────────────────────────────────────────────

describe("validateClue", () => {
  it("returns normalized uppercase for a valid word", () => {
    expect(validateClue("ROTI")).toBe("ROTI");
  });

  it("trims and normalizes lowercase input", () => {
    expect(validateClue("  roti  ")).toBe("ROTI");
  });

  it("throws INVALID_CLUE for empty string", () => {
    expect(() => validateClue("")).toThrow(GameError);
    expect(() => validateClue("")).toThrow("Clue cannot be empty.");
  });

  it("throws INVALID_CLUE for whitespace only", () => {
    expect(() => validateClue("   ")).toThrow(GameError);
  });

  it("throws INVALID_CLUE for two words (space-separated)", () => {
    expect(() => validateClue("pressure cooker")).toThrow(GameError);
  });

  it("throws INVALID_CLUE for punctuation-only input", () => {
    expect(() => validateClue("!!!")).toThrow(GameError);
    expect(() => validateClue("...")).toThrow(GameError);
    expect(() => validateClue("---")).toThrow(GameError);
  });

  it("accepts a hyphenated single-token word", () => {
    // isSingleToken allows hyphens as long as no space
    const result = validateClue("chai-tea");
    expect(result).toBe("CHAI-TEA");
  });

  it("accepts numbers and alphanumeric tokens as clues", () => {
    expect(validateClue("18")).toBe("18");
    expect(validateClue("7")).toBe("7");
    expect(validateClue("2024")).toBe("2024");
    expect(validateClue("T-20")).toBe("T-20");
  });
});

// ─── submitClue ────────────────────────────────────────────────────────────

describe("submitClue", () => {
  it("returns updated state on successful clue submission", () => {
    const state = makeClueRoundState();
    const next = submitClue(state, "p0", "ROUND");
    expect(next.clues).toHaveLength(1);
    expect(next.clues[0].clue).toBe("ROUND");
    expect(next.clues[0].playerId).toBe("p0");
    expect(next.currentTurnIndex).toBe(1);
  });

  it("marks player hasSubmittedClue=true after submission", () => {
    const state = makeClueRoundState();
    const next = submitClue(state, "p0", "WARM");
    const alice = next.players.find((p) => p.id === "p0")!;
    expect(alice.hasSubmittedClue).toBe(true);
  });

  it("does not mutate the original state", () => {
    const state = makeClueRoundState();
    submitClue(state, "p0", "HOT");
    expect(state.clues).toHaveLength(0);
    expect(state.currentTurnIndex).toBe(0);
  });

  it("throws INVALID_CLUE for duplicate clues in the same round (case-insensitive)", () => {
    const state = makeClueRoundState();
    const afterFirst = submitClue(state, "p0", "ROUND");
    expect(() => submitClue(afterFirst, "p1", "round")).toThrow(
      expect.objectContaining({ code: "INVALID_CLUE" }),
    );
  });

  it("throws WRONG_TURN when it is not the player's turn", () => {
    const state = makeClueRoundState(); // turnOrder[0] = "p0"
    expect(() => submitClue(state, "p1", "SOMETHING")).toThrow(
      expect.objectContaining({ code: "WRONG_TURN" }),
    );
  });

  it("throws ALREADY_SUBMITTED if player already submitted a clue", () => {
    const state = makeClueRoundState({
      players: [
        makePlayer({ id: "p0", name: "Alice", hasSubmittedClue: true }),
        makePlayer({ id: "p1", name: "Bob" }),
        makePlayer({ id: "p2", name: "Carol" }),
      ],
    });
    // Even if currentTurnIndex wrongly matches, hasSubmittedClue should fire first
    // Let's force it to p0's turn but mark p0 already submitted
    expect(() => submitClue(state, "p0", "CLUE")).toThrow(
      expect.objectContaining({ code: "ALREADY_SUBMITTED" }),
    );
  });

  it("throws INVALID_PLAYER for a non-existent player", () => {
    const state = makeClueRoundState();
    expect(() => submitClue(state, "unknown-id", "CLUE")).toThrow(
      expect.objectContaining({ code: "INVALID_PLAYER" }),
    );
  });

  it("throws INVALID_PLAYER for an eliminated player", () => {
    const state = makeClueRoundState({
      players: [
        makePlayer({ id: "p0", name: "Alice", isEliminated: true }),
        makePlayer({ id: "p1", name: "Bob" }),
        makePlayer({ id: "p2", name: "Carol" }),
      ],
    });
    expect(() => submitClue(state, "p0", "CLUE")).toThrow(
      expect.objectContaining({ code: "INVALID_PLAYER" }),
    );
  });

  it("throws INVALID_CLUE when the clue text is invalid", () => {
    const state = makeClueRoundState();
    expect(() => submitClue(state, "p0", "two words")).toThrow(
      expect.objectContaining({ code: "INVALID_CLUE" }),
    );
  });

  it("throws INVALID_PHASE when phase is not clue-round", () => {
    const state = makeClueRoundState({ phase: "discussion" });
    expect(() => submitClue(state, "p0", "CLUE")).toThrow(
      expect.objectContaining({ code: "INVALID_PHASE" }),
    );
  });

  it("advances currentTurnIndex through all players sequentially", () => {
    let state = makeClueRoundState();
    state = submitClue(state, "p0", "CLUE1");
    expect(state.currentTurnIndex).toBe(1);
    state = submitClue(state, "p1", "CLUE2");
    expect(state.currentTurnIndex).toBe(2);
    state = submitClue(state, "p2", "CLUE3");
    expect(state.currentTurnIndex).toBe(3);
    expect(state.clues).toHaveLength(3);
  });
});
