import { describe, it, expect } from "vitest";
import { hashToken } from "../../convex/guests";
import { validateClue } from "../../lib/game-core/clues";

describe("Online Game Security & Hashing", () => {
  it("computes deterministic SHA-256 token hash", async () => {
    const token = "a".repeat(32);
    const hash1 = await hashToken(token);
    const hash2 = await hashToken(token);

    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64);
    expect(/^[0-9a-f]{64}$/.test(hash1)).toBe(true);
  });

  it("produces different hashes for different tokens", async () => {
    const tokenA = "a".repeat(32);
    const tokenB = "b".repeat(32);

    const hashA = await hashToken(tokenA);
    const hashB = await hashToken(tokenB);

    expect(hashA).not.toBe(hashB);
  });
});

describe("Online Multiplayer Data Privacy Guard", () => {
  interface MockRoundDoc {
    phase: "roles" | "clues" | "discussion" | "voting" | "reveal" | "imposter-guess" | "results";
    secretWord: string;
    hintWord: string;
    imposterIds: string[];
    eliminatedPlayerId?: string;
  }

  function sanitizeRound(round: MockRoundDoc) {
    const isResultsPhase = round.phase === "results";
    const canRevealEliminated =
      round.phase === "reveal" ||
      round.phase === "imposter-guess" ||
      isResultsPhase;

    return {
      phase: round.phase,
      eliminatedPlayerId: round.eliminatedPlayerId ?? null,
      eliminatedIsImposter:
        canRevealEliminated && round.eliminatedPlayerId
          ? round.imposterIds.includes(round.eliminatedPlayerId)
          : null,
      secretWord: isResultsPhase ? round.secretWord : null,
      hintWord: isResultsPhase ? round.hintWord : null,
      imposterIds: isResultsPhase ? round.imposterIds : null,
    };
  }

  it("redacts secretWord, hintWord, and imposterIds during roles, clues, discussion, voting, and reveal phases", () => {
    const hiddenPhases: Array<MockRoundDoc["phase"]> = [
      "roles",
      "clues",
      "discussion",
      "voting",
      "reveal",
      "imposter-guess",
    ];

    for (const phase of hiddenPhases) {
      const sanitized = sanitizeRound({
        phase,
        secretWord: "CRICKET",
        hintWord: "BAT",
        imposterIds: ["player-2"],
        eliminatedPlayerId: phase === "reveal" ? "player-2" : undefined,
      });

      expect(sanitized.secretWord).toBeNull();
      expect(sanitized.hintWord).toBeNull();
      expect(sanitized.imposterIds).toBeNull();
    }
  });

  it("reveals secretWord, hintWord, and imposterIds strictly when phase is results", () => {
    const sanitized = sanitizeRound({
      phase: "results",
      secretWord: "CRICKET",
      hintWord: "BAT",
      imposterIds: ["player-2"],
      eliminatedPlayerId: "player-2",
    });

    expect(sanitized.secretWord).toBe("CRICKET");
    expect(sanitized.hintWord).toBe("BAT");
    expect(sanitized.imposterIds).toEqual(["player-2"]);
    expect(sanitized.eliminatedIsImposter).toBe(true);
  });

  it("allows revealing whether the eliminated player was imposter during reveal phase without exposing imposterIds array", () => {
    const sanitized = sanitizeRound({
      phase: "reveal",
      secretWord: "CRICKET",
      hintWord: "BAT",
      imposterIds: ["player-2"],
      eliminatedPlayerId: "player-2",
    });

    expect(sanitized.eliminatedIsImposter).toBe(true);
    expect(sanitized.imposterIds).toBeNull(); // Still protected from public inspection!
  });
});

describe("Online Clue & Voting Enforcement", () => {
  it("validates clue constraints for single words, numbers, and alphanumerics", () => {
    expect(validateClue("Shadow")).toBe("SHADOW");
    expect(validateClue("18")).toBe("18");
    expect(validateClue("2024")).toBe("2024");
    expect(validateClue("T-20")).toBe("T-20");

    expect(() => validateClue("two words")).toThrow();
    expect(() => validateClue("   ")).toThrow();
    expect(() => validateClue("!!!")).toThrow();
  });

  it("tallies online votes and correctly handles vote counts", () => {
    const votes = [
      { voterId: "p1", targetId: "p2" },
      { voterId: "p3", targetId: "p2" },
      { voterId: "p2", targetId: "p4" },
      { voterId: "p4", targetId: "p4" },
    ];

    const tallies: Record<string, number> = {};
    for (const v of votes) {
      tallies[v.targetId] = (tallies[v.targetId] ?? 0) + 1;
    }

    expect(tallies["p2"]).toBe(2);
    expect(tallies["p4"]).toBe(2);

    const sorted = Object.entries(tallies).sort((a, b) => b[1] - a[1]);
    const isTie = sorted.length > 1 && sorted[0][1] === sorted[1][1];
    expect(isTie).toBe(true);
  });
});
