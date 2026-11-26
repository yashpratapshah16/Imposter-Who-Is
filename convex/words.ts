import { SAMPLE_WORDS, getSampleWordsByPacks } from "../lib/offline/sampleWords";

export { SAMPLE_WORDS, getSampleWordsByPacks };

export function selectRandomWord(packIds: string[]) {
  const pool = getSampleWordsByPacks(packIds);
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}
