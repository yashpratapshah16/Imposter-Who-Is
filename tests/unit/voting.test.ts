/**
 * tests/unit/voting.test.ts
 *
 * Tests for lib/game-core/voting.ts
 */

import {
  submitVote,
  tallyVotes,
  resolveVote,
  applyVoteOutcome,
} from "@/lib/game-core/voting";
import type { GameState, Player, WordEntry } from "@/lib/game-core/types";

// ─── Helpers ───────────────────────────────────────────────────────────────

const MOCK_WORD: WordEntry = {
  id: "test-001",
  answer: "ROTI",
  hintWord: "ROUND",
  aliases: [],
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
    hasVoted: false,
    isEliminated: false,
    score: 0,
    ...overrides,
  };
}

function makeVotingState(overrides: Partial<GameState> = {}): GameState {
  const players: Player[] = [
    makePlayer({ id: "p0", name: "Alice" }),
    makePlayer({ id: "p1", name: "Bob" }),
    makePlayer({ id: "p2", name: "Carol" }),
  ];
  return {
    phase: "voting",
    players,
    turnOrder: ["p0", "p1", "p2"],
    currentTurnIndex: 3,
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

// ─── submitVote ────────────────────────────────────────────────────────────

describe("submitVote", () => {
  it("returns updated state with vote added", () => {
    const state = makeVotingState();
    const next = submitVote(state, "p0", "p1");
    expect(next.votes).toHaveLength(1);
    expect(next.votes[0]).toMatchObject({ voterId: "p0", targetId: "p1" });
  });

  it("marks voter hasVoted=true", () => {
    const state = makeVotingState();
    const next = submitVote(state, "p0", "p1");
    const alice = next.players.find((p) => p.id === "p0")!;
    expect(alice.hasVoted).toBe(true);
  });

  it("does not mutate original state", () => {
    const state = makeVotingState();
    submitVote(state, "p0", "p1");
    expect(state.votes).toHaveLength(0);
  });

  it("throws CANNOT_VOTE_SELF when voter === target", () => {
    const state = makeVotingState();
    expect(() => submitVote(state, "p0", "p0")).toThrow(
      expect.objectContaining({ code: "CANNOT_VOTE_SELF" }),
    );
  });

  it("throws ALREADY_SUBMITTED when voter has already voted", () => {
    const state = makeVotingState({
      players: [
        makePlayer({ id: "p0", name: "Alice", hasVoted: true }),
        makePlayer({ id: "p1", name: "Bob" }),
        makePlayer({ id: "p2", name: "Carol" }),
      ],
    });
    expect(() => submitVote(state, "p0", "p1")).toThrow(
      expect.objectContaining({ code: "ALREADY_SUBMITTED" }),
    );
  });

  it("throws INVALID_PLAYER when voter is eliminated", () => {
    const state = makeVotingState({
      players: [
        makePlayer({ id: "p0", name: "Alice", isEliminated: true }),
        makePlayer({ id: "p1", name: "Bob" }),
        makePlayer({ id: "p2", name: "Carol" }),
      ],
    });
    expect(() => submitVote(state, "p0", "p1")).toThrow(
      expect.objectContaining({ code: "INVALID_PLAYER" }),
    );
  });

  it("throws INVALID_VOTE_TARGET when target is eliminated", () => {
    const state = makeVotingState({
      players: [
        makePlayer({ id: "p0", name: "Alice" }),
        makePlayer({ id: "p1", name: "Bob", isEliminated: true }),
        makePlayer({ id: "p2", name: "Carol" }),
      ],
    });
    expect(() => submitVote(state, "p0", "p1")).toThrow(
      expect.objectContaining({ code: "INVALID_VOTE_TARGET" }),
    );
  });

  it("throws INVALID_PLAYER for unknown voter id", () => {
    const state = makeVotingState();
    expect(() => submitVote(state, "ghost", "p1")).toThrow(
      expect.objectContaining({ code: "INVALID_PLAYER" }),
    );
  });

  it("throws INVALID_VOTE_TARGET for unknown target id", () => {
    const state = makeVotingState();
    expect(() => submitVote(state, "p0", "nobody")).toThrow(
      expect.objectContaining({ code: "INVALID_VOTE_TARGET" }),
    );
  });

  it("throws INVALID_PHASE when phase is not voting", () => {
    const state = makeVotingState({ phase: "discussion" });
    expect(() => submitVote(state, "p0", "p1")).toThrow(
      expect.objectContaining({ code: "INVALID_PHASE" }),
    );
  });
});

// ─── tallyVotes ────────────────────────────────────────────────────────────

describe("tallyVotes", () => {
  it("returns empty array when no votes", () => {
    const state = makeVotingState();
    expect(tallyVotes(state)).toHaveLength(0);
  });

  it("counts votes per target sorted descending", () => {
    const state = makeVotingState({
      votes: [
        { voterId: "p0", targetId: "p2", submittedAt: 1 },
        { voterId: "p1", targetId: "p2", submittedAt: 2 },
        { voterId: "p2", targetId: "p0", submittedAt: 3 },
      ],
    });
    const tally = tallyVotes(state);
    expect(tally[0]).toMatchObject({ targetId: "p2", count: 2 });
    expect(tally[1]).toMatchObject({ targetId: "p0", count: 1 });
  });

  it("includes player names in tally", () => {
    const state = makeVotingState({
      votes: [{ voterId: "p0", targetId: "p1", submittedAt: 1 }],
    });
    const tally = tallyVotes(state);
    expect(tally[0].targetName).toBe("Bob");
  });
});

// ─── resolveVote ───────────────────────────────────────────────────────────

describe("resolveVote", () => {
  it("returns eliminated when one player has clear majority", () => {
    const state = makeVotingState({
      votes: [
        { voterId: "p0", targetId: "p2", submittedAt: 1 },
        { voterId: "p1", targetId: "p2", submittedAt: 2 },
        { voterId: "p2", targetId: "p0", submittedAt: 3 },
      ],
    });
    const outcome = resolveVote(state);
    expect(outcome).toEqual({ kind: "eliminated", eliminatedId: "p2" });
  });

  it("returns tie when votes are split (revoteRound=0)", () => {
    // p0: 1 vote (from p1), p1: 1 vote (from p0) — tie
    const twoVoteState = makeVotingState({
      revoteRound: 0,
      votes: [
        { voterId: "p0", targetId: "p1", submittedAt: 1 },
        { voterId: "p2", targetId: "p0", submittedAt: 2 },
      ],
    });
    const outcome = resolveVote(twoVoteState);
    expect(outcome.kind).toBe("tie");
    if (outcome.kind === "tie") {
      expect(outcome.tiedIds).toContain("p0");
      expect(outcome.tiedIds).toContain("p1");
    }
  });

  it("returns double-tie when votes are still tied (revoteRound>=1)", () => {
    const state = makeVotingState({
      revoteRound: 1,
      votes: [
        { voterId: "p0", targetId: "p1", submittedAt: 1 },
        { voterId: "p2", targetId: "p0", submittedAt: 2 },
      ],
    });
    const outcome = resolveVote(state);
    expect(outcome.kind).toBe("double-tie");
  });

  it("returns double-tie when there are no votes at all", () => {
    const state = makeVotingState({ votes: [] });
    const outcome = resolveVote(state);
    expect(outcome.kind).toBe("double-tie");
  });
});

// ─── applyVoteOutcome ──────────────────────────────────────────────────────

describe("applyVoteOutcome", () => {
  it("marks eliminated player on 'eliminated' outcome", () => {
    const state = makeVotingState();
    const next = applyVoteOutcome(state, {
      kind: "eliminated",
      eliminatedId: "p1",
    });
    const bob = next.players.find((p) => p.id === "p1")!;
    expect(bob.isEliminated).toBe(true);
    expect(next.eliminatedPlayerId).toBe("p1");
  });

  it("does not mark other players on 'eliminated' outcome", () => {
    const state = makeVotingState();
    const next = applyVoteOutcome(state, {
      kind: "eliminated",
      eliminatedId: "p1",
    });
    const alice = next.players.find((p) => p.id === "p0")!;
    expect(alice.isEliminated).toBe(false);
  });

  it("resets votes and increments revoteRound on 'tie'", () => {
    const state = makeVotingState({
      votes: [{ voterId: "p0", targetId: "p1", submittedAt: 1 }],
      revoteRound: 0,
    });
    const next = applyVoteOutcome(state, {
      kind: "tie",
      tiedIds: ["p0", "p1"],
    });
    expect(next.votes).toHaveLength(0);
    expect(next.revoteRound).toBe(1);
    // All players should have hasVoted reset
    for (const p of next.players) {
      expect(p.hasVoted).toBe(false);
    }
  });

  it("sets systemMessage on 'tie'", () => {
    const state = makeVotingState();
    const next = applyVoteOutcome(state, {
      kind: "tie",
      tiedIds: ["p0", "p1"],
    });
    expect(next.systemMessage).toContain("Tied vote");
  });

  it("sets eliminatedPlayerId=null and systemMessage on 'double-tie'", () => {
    const state = makeVotingState();
    const next = applyVoteOutcome(state, { kind: "double-tie" });
    expect(next.eliminatedPlayerId).toBeNull();
    expect(next.systemMessage).toContain("Imposter wins");
  });

  it("does not mutate original state on 'eliminated'", () => {
    const state = makeVotingState();
    applyVoteOutcome(state, { kind: "eliminated", eliminatedId: "p1" });
    const bob = state.players.find((p) => p.id === "p1")!;
    expect(bob.isEliminated).toBe(false);
  });
});
