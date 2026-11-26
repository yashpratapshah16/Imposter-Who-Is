/**
 * tests/unit/scoring.test.ts
 *
 * Tests for lib/game-core/scoring.ts
 */

import {
  calculateScoreDeltas,
  applyScoreDeltas,
  buildRoundResult,
} from "@/lib/game-core/scoring";
import { SCORING } from "@/lib/game-core/types";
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
    hasSubmittedClue: true,
    hasVoted: true,
    isEliminated: false,
    score: 0,
    ...overrides,
  };
}

/** Build a state where imposter=p2 is eliminated */
function makeResultState(overrides: Partial<GameState> = {}): GameState {
  const players: Player[] = [
    makePlayer({ id: "p0", name: "Alice", role: "normal" }),
    makePlayer({ id: "p1", name: "Bob", role: "normal" }),
    makePlayer({
      id: "p2",
      name: "Carol",
      role: "imposter",
      secretWord: undefined,
      imposterHint: "ROUND",
      isEliminated: true,
    }),
  ];
  return {
    phase: "reveal",
    players,
    turnOrder: ["p0", "p1", "p2"],
    currentTurnIndex: 3,
    clues: [],
    votes: [
      { voterId: "p0", targetId: "p2", submittedAt: 1 },
      { voterId: "p1", targetId: "p2", submittedAt: 2 },
      { voterId: "p2", targetId: "p0", submittedAt: 3 },
    ],
    revoteRound: 0,
    eliminatedPlayerId: "p2",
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

// ─── calculateScoreDeltas ──────────────────────────────────────────────────

describe("calculateScoreDeltas", () => {
  it("gives normal players +2 and imposter +0 on players-win", () => {
    const state = makeResultState();
    const deltas = calculateScoreDeltas(state, "players-win");

    // Normals get normalPlayerWin (2) + participation (2) = 4
    expect(deltas["p0"]).toBe(SCORING.normalPlayerWin + 2);
    expect(deltas["p1"]).toBe(SCORING.normalPlayerWin + 2);
    // Imposter gets only participation (2), 0 win bonus
    expect(deltas["p2"]).toBe(2);
  });

  it("gives imposter +2 and normals +0 bonus on imposters-win-vote", () => {
    // Normal player p0 eliminated, imposter p2 survives
    const state = makeResultState({
      players: [
        makePlayer({ id: "p0", name: "Alice", role: "normal", isEliminated: true }),
        makePlayer({ id: "p1", name: "Bob", role: "normal" }),
        makePlayer({
          id: "p2",
          name: "Carol",
          role: "imposter",
          secretWord: undefined,
          imposterHint: "ROUND",
        }),
      ],
      eliminatedPlayerId: "p0",
    });
    const deltas = calculateScoreDeltas(state, "imposters-win-vote");
    // Imposter gets evade bonus (2) + participation (2) = 4
    expect(deltas["p2"]).toBe(SCORING.imposterWinEvade + 2);
    // Normals get only participation (2), 0 win bonus
    expect(deltas["p0"]).toBe(2);
    expect(deltas["p1"]).toBe(2);
  });

  it("gives imposter +3 on imposters-win-guess", () => {
    const state = makeResultState();
    const deltas = calculateScoreDeltas(state, "imposters-win-guess");
    // p2 is imposter: should get participationClue + participationVote + imposterWinGuess
    const expected =
      SCORING.participationClue + SCORING.participationVote + SCORING.imposterWinGuess;
    expect(deltas["p2"]).toBe(expected);
  });

  it("gives imposter +2 on imposters-win-double-tie", () => {
    const state = makeResultState();
    const deltas = calculateScoreDeltas(state, "imposters-win-double-tie");
    const expected =
      SCORING.participationClue + SCORING.participationVote + SCORING.imposterWinEvade;
    expect(deltas["p2"]).toBe(expected);
  });

  it("adds participation clue bonus (+1) for players who submitted clues", () => {
    const state = makeResultState({
      players: [
        makePlayer({ id: "p0", name: "Alice", role: "normal", hasSubmittedClue: true, hasVoted: false }),
        makePlayer({ id: "p1", name: "Bob", role: "normal", hasSubmittedClue: false, hasVoted: false }),
        makePlayer({
          id: "p2",
          name: "Carol",
          role: "imposter",
          secretWord: undefined,
          imposterHint: "ROUND",
          hasSubmittedClue: false,
          hasVoted: false,
          isEliminated: true,
        }),
      ],
    });
    const deltas = calculateScoreDeltas(state, "players-win");
    // p0 submitted clue: +2 (win) + 1 (clue) = 3
    expect(deltas["p0"]).toBe(SCORING.normalPlayerWin + SCORING.participationClue);
    // p1 did not submit: +2 (win)
    expect(deltas["p1"]).toBe(SCORING.normalPlayerWin);
  });

  it("adds participation vote bonus (+1) for players who voted", () => {
    const state = makeResultState({
      players: [
        makePlayer({ id: "p0", name: "Alice", role: "normal", hasSubmittedClue: false, hasVoted: true }),
        makePlayer({ id: "p1", name: "Bob", role: "normal", hasSubmittedClue: false, hasVoted: false }),
        makePlayer({
          id: "p2",
          name: "Carol",
          role: "imposter",
          secretWord: undefined,
          imposterHint: "ROUND",
          hasSubmittedClue: false,
          hasVoted: false,
          isEliminated: true,
        }),
      ],
    });
    const deltas = calculateScoreDeltas(state, "players-win");
    expect(deltas["p0"]).toBe(SCORING.normalPlayerWin + SCORING.participationVote);
    expect(deltas["p1"]).toBe(SCORING.normalPlayerWin);
  });

  it("initializes delta to 0 for every player", () => {
    const state = makeResultState({
      players: [
        makePlayer({ id: "p0", name: "Alice", role: "normal", hasSubmittedClue: false, hasVoted: false }),
        makePlayer({ id: "p1", name: "Bob", role: "normal", hasSubmittedClue: false, hasVoted: false }),
        makePlayer({
          id: "p2",
          name: "Carol",
          role: "imposter",
          secretWord: undefined,
          imposterHint: "ROUND",
          hasSubmittedClue: false,
          hasVoted: false,
        }),
      ],
    });
    const deltas = calculateScoreDeltas(state, "imposters-win-vote");
    // All 3 players should have entries
    expect(Object.keys(deltas)).toHaveLength(3);
  });
});

// ─── applyScoreDeltas ──────────────────────────────────────────────────────

describe("applyScoreDeltas", () => {
  it("adds delta to each player's score", () => {
    const state = makeResultState();
    const deltas = { p0: 3, p1: 1, p2: 0 };
    const next = applyScoreDeltas(state, deltas);
    expect(next.players.find((p) => p.id === "p0")!.score).toBe(3);
    expect(next.players.find((p) => p.id === "p1")!.score).toBe(1);
    expect(next.players.find((p) => p.id === "p2")!.score).toBe(0);
  });

  it("accumulates on existing score", () => {
    const state = makeResultState({
      players: [
        makePlayer({ id: "p0", name: "Alice", role: "normal", score: 5 }),
        makePlayer({ id: "p1", name: "Bob", role: "normal", score: 2 }),
        makePlayer({
          id: "p2",
          name: "Carol",
          role: "imposter",
          secretWord: undefined,
          imposterHint: "ROUND",
          score: 0,
          isEliminated: true,
        }),
      ],
    });
    const deltas = { p0: 2, p1: 2, p2: 1 };
    const next = applyScoreDeltas(state, deltas);
    expect(next.players.find((p) => p.id === "p0")!.score).toBe(7);
    expect(next.players.find((p) => p.id === "p1")!.score).toBe(4);
    expect(next.players.find((p) => p.id === "p2")!.score).toBe(1);
  });

  it("treats missing delta as 0", () => {
    const state = makeResultState();
    // Only provide delta for p0
    const next = applyScoreDeltas(state, { p0: 2 });
    expect(next.players.find((p) => p.id === "p1")!.score).toBe(0);
  });

  it("does not mutate original state", () => {
    const state = makeResultState();
    applyScoreDeltas(state, { p0: 10, p1: 10, p2: 10 });
    expect(state.players[0].score).toBe(0);
  });
});

// ─── buildRoundResult ──────────────────────────────────────────────────────

describe("buildRoundResult", () => {
  it("returns players-win when imposter is caught and guess is null", () => {
    const state = makeResultState(); // imposter p2 eliminated
    const result = buildRoundResult(state, null);
    expect(result.outcome).toBe("players-win");
    expect(result.guessWasCorrect).toBe(false);
    expect(result.eliminatedIsImposter).toBe(true);
  });

  it("returns players-win when imposter is caught and guesses wrong", () => {
    const state = makeResultState();
    const result = buildRoundResult(state, "NAAN");
    expect(result.outcome).toBe("players-win");
    expect(result.guessWasCorrect).toBe(false);
  });

  it("returns imposters-win-guess when imposter is caught and guesses correctly", () => {
    const state = makeResultState();
    const result = buildRoundResult(state, "ROTI");
    expect(result.outcome).toBe("imposters-win-guess");
    expect(result.guessWasCorrect).toBe(true);
  });

  it("accepts aliases as correct guess", () => {
    const state = makeResultState();
    const result = buildRoundResult(state, "CHAPATI");
    expect(result.outcome).toBe("imposters-win-guess");
    expect(result.guessWasCorrect).toBe(true);
  });

  it("returns imposters-win-vote when normal player is eliminated", () => {
    const state = makeResultState({
      players: [
        makePlayer({ id: "p0", name: "Alice", role: "normal", isEliminated: true }),
        makePlayer({ id: "p1", name: "Bob", role: "normal" }),
        makePlayer({
          id: "p2",
          name: "Carol",
          role: "imposter",
          secretWord: undefined,
          imposterHint: "ROUND",
        }),
      ],
      eliminatedPlayerId: "p0",
    });
    const result = buildRoundResult(state, null);
    expect(result.outcome).toBe("imposters-win-vote");
    expect(result.eliminatedIsImposter).toBe(false);
  });

  it("returns imposters-win-double-tie when eliminatedPlayerId is null", () => {
    const state = makeResultState({ eliminatedPlayerId: null });
    const result = buildRoundResult(state, null);
    expect(result.outcome).toBe("imposters-win-double-tie");
  });

  it("includes secretWord and hintWord in result", () => {
    const state = makeResultState();
    const result = buildRoundResult(state, null);
    expect(result.secretWord).toBe("ROTI");
    expect(result.hintWord).toBe("ROUND");
  });

  it("includes imposterId in result", () => {
    const state = makeResultState();
    const result = buildRoundResult(state, null);
    expect(result.imposterId).toBe("p2");
  });

  it("includes vote tally sorted by count descending", () => {
    const state = makeResultState(); // 2 votes on p2, 1 on p0
    const result = buildRoundResult(state, null);
    expect(result.votes[0].count).toBeGreaterThanOrEqual(result.votes[1].count);
  });

  it("includes scoreDeltas in result", () => {
    const state = makeResultState();
    const result = buildRoundResult(state, null);
    expect(result.scoreDeltas).toBeDefined();
    expect(typeof result.scoreDeltas["p0"]).toBe("number");
  });

  it("throws when wordEntry is null", () => {
    const state = makeResultState({ wordEntry: null });
    expect(() => buildRoundResult(state, null)).toThrow("wordEntry is null");
  });

  it("throws when no imposter exists in player list", () => {
    const state = makeResultState({
      players: [
        makePlayer({ id: "p0", name: "Alice", role: "normal" }),
        makePlayer({ id: "p1", name: "Bob", role: "normal" }),
        makePlayer({ id: "p2", name: "Carol", role: "normal" }),
      ],
    });
    expect(() => buildRoundResult(state, null)).toThrow("no imposter found");
  });
});
