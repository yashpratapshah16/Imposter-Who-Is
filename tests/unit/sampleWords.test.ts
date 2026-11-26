/**
 * tests/unit/sampleWords.test.ts
 *
 * Tests for lib/offline/sampleWords.ts
 */

import {
  SAMPLE_WORDS,
  getSampleWordsByPack,
  getSampleWordsByPacks,
  getSampleWordsByCategory,
} from "@/lib/offline/sampleWords";
import { validateWordPackEntries } from "@/lib/game-core/wordPackValidation";

describe("SAMPLE_WORDS", () => {
  it("contains 150 curated official words", () => {
    expect(SAMPLE_WORDS.length).toBeGreaterThanOrEqual(150);
  });

  it("passes all official word pack validation rules (1-word hint, no answer leakage, no duplicates)", () => {
    const result = validateWordPackEntries(SAMPLE_WORDS);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("each entry has required fields", () => {
    for (const word of SAMPLE_WORDS) {
      expect(word.id).toBeDefined();
      expect(word.answer).toBeDefined();
      expect(word.hintWord).toBeDefined();
      expect(word.answer.trim().length).toBeGreaterThan(0);
      expect(word.hintWord.trim().length).toBeGreaterThan(0);
      expect(word.category).toBeDefined();
      expect(word.difficulty).toBeDefined();
      expect(word.reviewStatus).toBe("approved");
    }
  });

  it("hint word is different from answer", () => {
    for (const word of SAMPLE_WORDS) {
      expect(word.hintWord.toUpperCase()).not.toBe(word.answer.toUpperCase());
    }
  });
});

describe("getSampleWordsByPack", () => {
  it("returns words for daily-life pack", () => {
    const words = getSampleWordsByPack("daily-life");
    expect(words.length).toBeGreaterThan(0);
  });

  it("returns words for food pack", () => {
    const words = getSampleWordsByPack("food");
    expect(words.length).toBeGreaterThan(0);
  });

  it("falls back to all words for unknown pack", () => {
    const words = getSampleWordsByPack("unknown-pack-id");
    expect(words.length).toBe(SAMPLE_WORDS.length);
  });
});

describe("getSampleWordsByCategory", () => {
  it("filters by category", () => {
    const foodWords = getSampleWordsByCategory("indian-food");
    expect(foodWords.length).toBeGreaterThan(0);
    for (const w of foodWords) {
      expect(w.category).toBe("indian-food");
    }
  });
});

describe("getSampleWordsByPacks", () => {
  it("returns combined words from multiple selected packs", () => {
    const dailyWords = getSampleWordsByPack("daily-life");
    const foodWords = getSampleWordsByPack("food");
    const combined = getSampleWordsByPacks(["daily-life", "food"]);

    expect(combined.length).toBe(dailyWords.length + foodWords.length);
  });

  it("falls back to all words when empty list provided", () => {
    const all = getSampleWordsByPacks([]);
    expect(all.length).toBe(SAMPLE_WORDS.length);
  });
});
