/**
 * tests/unit/validation.test.ts
 *
 * Tests for lib/game-core/validation.ts
 */

import {
  normalizeText,
  isSingleToken,
  isValidNickname,
  isValidRoomCode,
  guessMatchesAnswer,
} from "@/lib/game-core/validation";

describe("normalizeText", () => {
  it("uppercases and trims", () => {
    expect(normalizeText("  roti  ")).toBe("ROTI");
  });

  it("collapses internal whitespace", () => {
    expect(normalizeText("pressure  cooker")).toBe("PRESSURE COOKER");
  });

  it("NFC normalizes Unicode", () => {
    // café — composed vs decomposed
    expect(normalizeText("caf\u00E9")).toBe("CAF\u00C9");
  });
});

describe("isSingleToken", () => {
  it("returns true for single word", () => {
    expect(isSingleToken("ROTI")).toBe(true);
  });

  it("returns true for Hinglish hyphenated word", () => {
    expect(isSingleToken("chai-wala")).toBe(true);
  });

  it("returns false for two words with space", () => {
    expect(isSingleToken("pressure cooker")).toBe(false);
  });

  it("returns false for empty string", () => {
    expect(isSingleToken("")).toBe(false);
  });

  it("returns false for whitespace-only", () => {
    expect(isSingleToken("   ")).toBe(false);
  });
});

describe("isValidNickname", () => {
  it("accepts normal name", () => {
    expect(isValidNickname("Yash")).toBe(true);
  });

  it("rejects empty string", () => {
    expect(isValidNickname("")).toBe(false);
  });

  it("rejects name longer than 20 chars", () => {
    expect(isValidNickname("A".repeat(21))).toBe(false);
  });

  it("rejects control characters", () => {
    expect(isValidNickname("Yash\u0000")).toBe(false);
  });
});

describe("isValidRoomCode", () => {
  it("accepts 4-char alphanumeric", () => {
    expect(isValidRoomCode("ABCD")).toBe(true);
  });

  it("accepts 6-char code", () => {
    expect(isValidRoomCode("XKCD42")).toBe(true);
  });

  it("rejects lowercase", () => {
    expect(isValidRoomCode("abcd")).toBe(false);
  });

  it("rejects 3-char code", () => {
    expect(isValidRoomCode("ABC")).toBe(false);
  });

  it("rejects 7-char code", () => {
    expect(isValidRoomCode("ABCDEFG")).toBe(false);
  });
});

describe("guessMatchesAnswer", () => {
  it("matches exact answer", () => {
    expect(guessMatchesAnswer("ROTI", "ROTI", [])).toBe(true);
  });

  it("matches alias", () => {
    expect(guessMatchesAnswer("chapati", "ROTI", ["CHAPATI", "CHAPATTI"])).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(guessMatchesAnswer("roti", "ROTI", [])).toBe(true);
  });

  it("rejects wrong guess", () => {
    expect(guessMatchesAnswer("NAAN", "ROTI", ["CHAPATI"])).toBe(false);
  });

  it("matches with leading/trailing whitespace in guess", () => {
    expect(guessMatchesAnswer("  ROTI  ", "ROTI", [])).toBe(true);
  });
});
