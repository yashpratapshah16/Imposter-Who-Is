/**
 * lib/words/csvParser.ts
 *
 * Pure CSV parser and template generator for bulk word pack uploads.
 * Expected header: answer,hintWord,aliases,difficulty
 */

import type { Difficulty } from "@/lib/game-core/types";

export interface ParsedCsvWordRow {
  lineNumber: number;
  answer: string;
  hintWord: string;
  aliases: string[];
  difficulty: Difficulty;
}

export const CSV_TEMPLATE_CONTENT = [
  "answer,hintWord,aliases,difficulty",
  'CHAI,KETTLE,"TEA,MASALA CHAI",easy',
  "SAMOSA,TRIANGLE,,easy",
  "PRESSURE COOKER,WHISTLE,COOKER,medium",
].join("\n");

/**
 * Parse a single CSV line respecting double-quoted fields and escaped quotes ("").
 */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizeDifficulty(raw: string | undefined): Difficulty {
  const val = (raw ?? "").trim().toLowerCase();
  if (val === "medium" || val === "hard") return val;
  return "easy";
}

export function parseWordPackCsv(csvText: string): {
  rows: ParsedCsvWordRow[];
  parseErrors: string[];
} {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { rows: [], parseErrors: ["CSV file is empty."] };
  }

  const firstRow = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader =
    firstRow[0] === "answer" ||
    firstRow[1] === "hintword" ||
    firstRow[1] === "hint";

  const startIdx = hasHeader ? 1 : 0;
  const rows: ParsedCsvWordRow[] = [];
  const parseErrors: string[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 2) {
      parseErrors.push(`Line ${i + 1}: expected at least "answer,hintWord".`);
      continue;
    }

    const answer = cols[0] ?? "";
    const hintWord = cols[1] ?? "";
    const rawAliases = cols[2] ?? "";
    const aliases = rawAliases
      ? rawAliases
          .split(/[;|,]/)
          .map((a) => a.trim())
          .filter(Boolean)
      : [];
    const difficulty = normalizeDifficulty(cols[3]);

    rows.push({
      lineNumber: i + 1,
      answer,
      hintWord,
      aliases,
      difficulty,
    });
  }

  return { rows, parseErrors };
}
