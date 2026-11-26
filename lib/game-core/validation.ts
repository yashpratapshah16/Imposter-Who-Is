/**
 * lib/game-core/validation.ts
 *
 * Shared input validators — no game-state dependency.
 * Pure functions.
 */

/**
 * Normalize a text string:
 * - Trim leading/trailing whitespace
 * - Collapse internal whitespace to single space
 * - Unicode NFC normalization
 * - Uppercase
 */
export function normalizeText(input: string): string {
  return input
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

/**
 * Returns true if the string is exactly one "token":
 * no whitespace inside, no empty string.
 * Allows Hinglish transliterations with hyphens (like "CHAI-WALA") — treat as one word.
 */
export function isSingleToken(input: string): boolean {
  const trimmed = input.trim();
  if (trimmed.length === 0) return false;
  // A single token has no internal spaces
  return !/\s/.test(trimmed);
}

/**
 * Validate a player nickname.
 * Rules: 1–20 chars, no leading/trailing space, no control characters.
 */
export function isValidNickname(name: string): boolean {
  if (typeof name !== "string") return false;
  const trimmed = name.trim();
  return (
    trimmed.length >= 1 &&
    trimmed.length <= 20 &&
    // no control characters
    !/[\u0000-\u001F\u007F]/.test(trimmed)
  );
}

/**
 * Validate a room code.
 * Rules: 4–6 uppercase alphanumeric.
 */
export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{4,6}$/.test(code);
}

/**
 * Returns true if `guess` matches the `answer` or any of its `aliases`.
 * Comparison is case-insensitive and normalized.
 */
export function guessMatchesAnswer(
  guess: string,
  answer: string,
  aliases: string[],
): boolean {
  const normalizedGuess = normalizeText(guess);
  const candidates = [answer, ...aliases].map(normalizeText);
  return candidates.includes(normalizedGuess);
}
