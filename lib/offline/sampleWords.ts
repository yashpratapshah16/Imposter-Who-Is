/**
 * lib/offline/sampleWords.ts
 *
 * Provides the curated official word packs for offline and online play.
 * Backed by lib/words/officialPacks.ts (150 approved word pairs).
 */

import type { WordEntry } from "@/lib/game-core/types";
import { OFFICIAL_WORDS } from "@/lib/words/officialPacks";

export const SAMPLE_WORDS: WordEntry[] = OFFICIAL_WORDS;

const CATEGORY_MAP: Record<string, string> = {
  "daily-life": "everyday-objects",
  food: "indian-food",
  bollywood: "famous-people",
  sports: "sports-entertainment",
  animals: "animals",
  school: "school",
};

export function getSampleWordsByCategory(category: string): WordEntry[] {
  return SAMPLE_WORDS.filter((w) => w.category === category);
}

export function getSampleWordsByPack(packId: string): WordEntry[] {
  const category = CATEGORY_MAP[packId];
  if (!category) return SAMPLE_WORDS;
  const filtered = SAMPLE_WORDS.filter((w) => w.category === category);
  return filtered.length > 0 ? filtered : SAMPLE_WORDS;
}

export function getSampleWordsByPacks(packIds: string[]): WordEntry[] {
  if (!packIds || packIds.length === 0) return SAMPLE_WORDS;
  const categories = new Set(packIds.map((id) => CATEGORY_MAP[id]).filter(Boolean));
  if (categories.size === 0) return SAMPLE_WORDS;
  const filtered = SAMPLE_WORDS.filter((w) => categories.has(w.category));
  return filtered.length > 0 ? filtered : SAMPLE_WORDS;
}
