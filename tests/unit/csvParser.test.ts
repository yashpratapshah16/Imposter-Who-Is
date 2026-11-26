import { describe, it, expect } from "vitest";
import { CSV_TEMPLATE_CONTENT, parseWordPackCsv } from "@/lib/words/csvParser";
import { validateWordPackEntries } from "@/lib/game-core/wordPackValidation";

describe("parseWordPackCsv", () => {
  it("parses the built-in CSV template cleanly and passes word pack validation", () => {
    const { rows, parseErrors } = parseWordPackCsv(CSV_TEMPLATE_CONTENT);
    expect(parseErrors).toEqual([]);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      answer: "CHAI",
      hintWord: "KETTLE",
      aliases: ["TEA", "MASALA CHAI"],
      difficulty: "easy",
    });

    const validation = validateWordPackEntries(rows);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
  });

  it("handles CSV without header and semicolon-separated aliases", () => {
    const csv = "ROTI,ROUND,CHAPATI;PHULKA,easy\nDOSA,CRISPY,,medium";
    const { rows, parseErrors } = parseWordPackCsv(csv);
    expect(parseErrors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0].aliases).toEqual(["CHAPATI", "PHULKA"]);
    expect(rows[1].difficulty).toBe("medium");
  });

  it("reports parse error on empty CSV", () => {
    const { rows, parseErrors } = parseWordPackCsv("   \n  ");
    expect(rows).toHaveLength(0);
    expect(parseErrors.length).toBeGreaterThan(0);
  });
});
