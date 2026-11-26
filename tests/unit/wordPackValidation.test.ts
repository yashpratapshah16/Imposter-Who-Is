import { describe, it, expect } from "vitest";
import {
  validateWordPair,
  validateWordPackEntries,
} from "@/lib/game-core/wordPackValidation";

describe("validateWordPair", () => {
  it("accepts a clean word pair with 1-word hint", () => {
    expect(validateWordPair({ answer: "ROTI", hintWord: "ROUND" })).toEqual({
      valid: true,
    });
  });

  it("rejects multi-word or hyphenated hints", () => {
    expect(validateWordPair({ answer: "CRICKET", hintWord: "BAT BALL" }).valid).toBe(false);
    expect(validateWordPair({ answer: "CRICKET", hintWord: "BAT-BALL" }).valid).toBe(false);
    expect(validateWordPair({ answer: "CRICKET", hintWord: "BAT!" }).valid).toBe(false);
  });

  it("rejects hints that leak or overlap with the answer or aliases", () => {
    expect(validateWordPair({ answer: "SUNGLASSES", hintWord: "GLASS" }).valid).toBe(false);
    expect(validateWordPair({ answer: "RAIN", hintWord: "RAINCOAT" }).valid).toBe(false);
    expect(
      validateWordPair({
        answer: "DEEPIKA",
        hintWord: "PADUKONE",
        aliases: ["DEEPIKA PADUKONE"],
      }).valid,
    ).toBe(false);
  });

  it("rejects duplicate answers within the same pack", () => {
    const res = validateWordPackEntries([
      { answer: "CHAI", hintWord: "KETTLE" },
      { answer: "chai", hintWord: "CUP" },
    ]);
    expect(res.valid).toBe(false);
    expect(res.errors[0].index).toBe(1);
  });
});
