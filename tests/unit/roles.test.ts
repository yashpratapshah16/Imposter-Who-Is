/**
 * tests/unit/roles.test.ts
 *
 * Tests for lib/game-core/roles.ts
 */

import {
  assignRoles,
  generateTurnOrder,
  shuffle,
  selectWord,
  validatePlayerCount,
  MIN_PLAYERS,
  MAX_PLAYERS,
} from "@/lib/game-core/roles";
import type { Player, WordEntry } from "@/lib/game-core/types";
import { GameError } from "@/lib/game-core/types";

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

function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i}`,
    name: `Player${i}`,
    hasRevealed: false,
    hasSubmittedClue: false,
    hasVoted: false,
    isEliminated: false,
    score: 0,
  }));
}

/** Deterministic RNG for tests */
let rngSeed = 0;
function seededRng() {
  rngSeed = (rngSeed + 1) % 10;
  return rngSeed / 10;
}

describe("shuffle", () => {
  it("returns array of same length", () => {
    const arr = [1, 2, 3, 4, 5];
    expect(shuffle(arr)).toHaveLength(5);
  });

  it("contains same elements", () => {
    const arr = [1, 2, 3, 4, 5];
    expect(shuffle(arr).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("does not mutate the original", () => {
    const arr = [1, 2, 3];
    shuffle(arr);
    expect(arr).toEqual([1, 2, 3]);
  });
});

describe("selectWord", () => {
  it("returns a word from the pool", () => {
    const pool = [MOCK_WORD];
    expect(selectWord(pool)).toBe(MOCK_WORD);
  });

  it("throws when pool is empty", () => {
    expect(() => selectWord([])).toThrow(GameError);
  });
});

describe("validatePlayerCount", () => {
  const settings = { imposterCount: 1, wordPackId: "x", discussionSeconds: 0, revealTimeout: false };

  it(`accepts ${MIN_PLAYERS} players`, () => {
    expect(() => validatePlayerCount(makePlayers(MIN_PLAYERS), settings)).not.toThrow();
  });

  it(`accepts ${MAX_PLAYERS} players`, () => {
    expect(() => validatePlayerCount(makePlayers(MAX_PLAYERS), settings)).not.toThrow();
  });

  it("rejects < 3 players", () => {
    expect(() => validatePlayerCount(makePlayers(2), settings)).toThrow(GameError);
  });

  it("rejects imposterCount >= half of players", () => {
    // 3 players → max imposters = 1; imposterCount=1 is valid; 2 would be invalid
    const tooManyImposters = { ...settings, imposterCount: 2 };
    expect(() => validatePlayerCount(makePlayers(3), tooManyImposters)).toThrow(GameError);
  });
});

describe("assignRoles", () => {
  rngSeed = 0;

  it("assigns exactly imposterCount imposters", () => {
    const players = makePlayers(5);
    const result = assignRoles(players, MOCK_WORD, 1, seededRng);
    const imposters = result.filter((p) => p.role === "imposter");
    expect(imposters).toHaveLength(1);
  });

  it("assigns 2 imposters when configured", () => {
    const players = makePlayers(6);
    const result = assignRoles(players, MOCK_WORD, 2, seededRng);
    const imposters = result.filter((p) => p.role === "imposter");
    expect(imposters).toHaveLength(2);
  });

  it("gives normal players the secret word", () => {
    const players = makePlayers(4);
    const result = assignRoles(players, MOCK_WORD, 1, seededRng);
    const normals = result.filter((p) => p.role === "normal");
    for (const p of normals) {
      expect(p.secretWord).toBe("ROTI");
      expect(p.imposterHint).toBeUndefined();
    }
  });

  it("gives imposters only the hint word", () => {
    const players = makePlayers(4);
    const result = assignRoles(players, MOCK_WORD, 1, seededRng);
    const imposters = result.filter((p) => p.role === "imposter");
    for (const p of imposters) {
      expect(p.imposterHint).toBe("ROUND");
      expect(p.secretWord).toBeUndefined();
    }
  });

  it("throws with fewer than MIN_PLAYERS", () => {
    expect(() => assignRoles(makePlayers(2), MOCK_WORD, 1, seededRng)).toThrow(GameError);
  });
});

describe("generateTurnOrder", () => {
  it("contains all active player IDs", () => {
    const players = makePlayers(5);
    const order = generateTurnOrder(players, seededRng);
    expect(order.sort()).toEqual(players.map((p) => p.id).sort());
  });

  it("excludes eliminated players", () => {
    const players = makePlayers(4).map((p, i) =>
      i === 2 ? { ...p, isEliminated: true } : p,
    );
    const order = generateTurnOrder(players, seededRng);
    expect(order).toHaveLength(3);
    expect(order).not.toContain("p2");
  });
});
