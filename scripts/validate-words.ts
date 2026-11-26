/**
 * scripts/validate-words.ts
 *
 * Validates all curated official word pairs against WORD_PACK_GUIDE.md rules.
 * Run with: npx tsx scripts/validate-words.ts
 */

import { OFFICIAL_WORDS } from "../lib/words/officialPacks";
import { validateWordPackEntries } from "../lib/game-core/wordPackValidation";

function main() {
  console.log(`Validating ${OFFICIAL_WORDS.length} official word pairs...`);

  const result = validateWordPackEntries(OFFICIAL_WORDS);
  if (!result.valid) {
    console.error(`Validation failed with ${result.errors.length} error(s):`);
    for (const err of result.errors) {
      const entry = OFFICIAL_WORDS[err.index];
      console.error(`  - [${entry?.id ?? err.index}] ${err.error}`);
    }
    process.exit(1);
  }

  const countsByCategory: Record<string, number> = {};
  for (const word of OFFICIAL_WORDS) {
    countsByCategory[word.category] = (countsByCategory[word.category] ?? 0) + 1;
  }

  console.log("All word pairs passed validation! Category breakdown:");
  for (const [category, count] of Object.entries(countsByCategory)) {
    console.log(`  - ${category}: ${count}`);
  }
  console.log(`Total approved entries: ${OFFICIAL_WORDS.length}`);
}

main();
