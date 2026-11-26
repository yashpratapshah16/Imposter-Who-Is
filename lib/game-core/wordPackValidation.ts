/**
 * lib/game-core/wordPackValidation.ts
 *
 * Pure validation rules for official and custom word packs.
 * Enforces WORD_PACK_GUIDE.md constraints:
 * - Non-empty answer
 * - Exactly one-word hint (letters/numbers only, no spaces/hyphens/punctuation/emojis)
 * - No answer leakage (hint cannot contain or be contained in answer/aliases)
 * - Duplicate detection within a pack
 * - Basic profanity screening
 */

export interface WordPairInput {
  answer: string;
  hintWord: string;
  aliases?: string[];
}

export interface WordValidationResult {
  valid: boolean;
  error?: string;
}

const PROFANITY_BLOCKLIST = new Set([
  "FUCK",
  "SHIT",
  "BITCH",
  "ASSHOLE",
  "BASTARD",
  "DICK",
  "CUNT",
  "SLUT",
  "WHORE",
]);

function normalizeToken(value: string): string {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

export function validateWordPair(
  pair: WordPairInput,
  existingAnswers?: Set<string>,
): WordValidationResult {
  const answer = normalizeToken(pair.answer);
  const hint = pair.hintWord.trim().toUpperCase();

  if (answer.length === 0) {
    return { valid: false, error: "Answer cannot be empty." };
  }

  if (answer.length > 40) {
    return { valid: false, error: "Answer must be 40 characters or fewer." };
  }

  if (hint.length === 0) {
    return { valid: false, error: "Hint word cannot be empty." };
  }

  // Must be exactly one word (letters or numbers, no spaces/hyphens/punctuation/emojis)
  if (!/^[A-Z0-9]+$/.test(hint)) {
    return {
      valid: false,
      error: "Hint must be a single word with letters/numbers only (no spaces or punctuation).",
    };
  }

  if (hint.length > 24) {
    return { valid: false, error: "Hint word must be 24 characters or fewer." };
  }

  // Profanity check
  const answerTokens = answer.split(/[^A-Z0-9]+/).filter(Boolean);
  if (PROFANITY_BLOCKLIST.has(hint) || answerTokens.some((t) => PROFANITY_BLOCKLIST.has(t))) {
    return { valid: false, error: "Entry contains restricted words." };
  }

  // No answer leakage in hint
  const compactAnswer = answer.replace(/[^A-Z0-9]/g, "");
  if (
    hint === compactAnswer ||
    (hint.length >= 3 && compactAnswer.includes(hint)) ||
    (compactAnswer.length >= 3 && hint.includes(compactAnswer))
  ) {
    return {
      valid: false,
      error: `Hint "${hint}" leaks or overlaps with answer "${answer}".`,
    };
  }

  if (pair.aliases) {
    for (const rawAlias of pair.aliases) {
      const compactAlias = normalizeToken(rawAlias).replace(/[^A-Z0-9]/g, "");
      if (
        compactAlias.length >= 3 &&
        (hint === compactAlias || compactAlias.includes(hint) || hint.includes(compactAlias))
      ) {
        return {
          valid: false,
          error: `Hint "${hint}" overlaps with alias "${rawAlias}".`,
        };
      }
    }
  }

  if (existingAnswers && existingAnswers.has(answer)) {
    return {
      valid: false,
      error: `Duplicate answer "${answer}" in pack.`,
    };
  }

  return { valid: true };
}

export function validateWordPackEntries(
  entries: WordPairInput[],
): { valid: boolean; errors: Array<{ index: number; error: string }> } {
  const seenAnswers = new Set<string>();
  const errors: Array<{ index: number; error: string }> = [];

  entries.forEach((entry, index) => {
    const res = validateWordPair(entry, seenAnswers);
    if (!res.valid && res.error) {
      errors.push({ index, error: res.error });
    } else {
      seenAnswers.add(normalizeToken(entry.answer));
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}
