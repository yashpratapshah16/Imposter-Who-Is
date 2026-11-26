import { test, expect } from "@playwright/test";

test.describe("QA Flows — Full Offline Round & Validation", () => {
  test("Completes a full offline round from setup to results with duplicate-clue guard", async ({ page }) => {
    await page.goto("/play/offline");
    await page.getByRole("button", { name: /start game/i }).click();

    // Role Reveal for 3 players (Hold to Reveal -> Proceed)
    for (let i = 0; i < 3; i++) {
      await page.getByRole("button", { name: /ready/i }).click();
      await page.getByText(/hold to reveal your role/i).click();
      await page.getByRole("button", { name: /proceed & pass device/i }).click();
    }

    await page.getByRole("button", { name: /start clue round/i }).click();

    // Clue 1: Player 1 submits "ROUND"
    await page.getByPlaceholder(/one-word/i).fill("ROUND");
    await page.getByRole("button", { name: /submit clue/i }).click();

    // Clue 2: Duplicate "round" is rejected; "18" (number clue) succeeds
    await page.getByPlaceholder(/one-word/i).fill("round");
    await page.getByRole("button", { name: /submit clue/i }).click();
    await expect(page.getByText(/already been used/i)).toBeVisible();

    await page.getByPlaceholder(/one-word/i).fill("18");
    await page.getByRole("button", { name: /submit clue/i }).click();

    // Clue 3: Third player submits "BRIGHT"
    await page.getByPlaceholder(/one-word/i).fill("BRIGHT");
    await page.getByRole("button", { name: /submit clue/i }).click();

    // Discussion -> Start Voting
    await expect(page.getByRole("heading", { name: /discuss the clues/i })).toBeVisible();
    await page.getByRole("button", { name: /start voting/i }).click();

    // Voting: 3 players vote
    for (let i = 0; i < 3; i++) {
      await page.getByRole("button", { name: /ready/i }).click();
      // Select first candidate button
      await page.locator("button:has-text('Clue:')").first().click();
      await page.getByRole("button", { name: /confirm vote/i }).click();
    }

    // Either Reveal or Tie revote (if 3-way tie, vote again for Player 1/2)
    const isTie = await page.getByText(/tie/i).isVisible().catch(() => false);
    if (isTie) {
      // Handle revote if 3-way tie occurred
      for (let i = 0; i < 3; i++) {
        await page.getByRole("button", { name: /ready/i }).click();
        await page.locator("button:has-text('Clue:')").first().click();
        await page.getByRole("button", { name: /confirm vote/i }).click();
      }
    }

    // Should now be on Reveal
    const seeResultsBtn = page.getByRole("button", { name: /see final results/i });
    const guessChanceBtn = page.getByRole("button", { name: /last chance to guess/i });

    if (await seeResultsBtn.isVisible().catch(() => false)) {
      await seeResultsBtn.click();
    } else if (await guessChanceBtn.isVisible().catch(() => false)) {
      await guessChanceBtn.click();
      await page.getByRole("button", { name: /forfeit guess/i }).click();
    }

    // Results screen should be visible with Scoreboard
    await expect(page.getByText(/scoreboard/i)).toBeVisible();
  });
});

test.describe("QA Flows — Custom Packs & Admin Security", () => {
  test("/packs validates multi-word hints in real time", async ({ page }) => {
    await page.goto("/packs");
    await expect(page.getByRole("heading", { name: /custom word packs/i })).toBeVisible();

    await page.getByPlaceholder(/Secret Word/i).first().fill("CHAI");
    await page.getByPlaceholder(/1-Word Hint/i).first().fill("TWO WORDS");
    await expect(page.getByText(/single word/i)).toBeVisible();
  });

  test("/admin/word-packs enforces password gate and rejects invalid password", async ({ page }) => {
    await page.goto("/admin/word-packs");
    await expect(page.getByRole("heading", { name: /admin word pack upload/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /csv template/i })).not.toBeVisible();

    await page.getByPlaceholder(/enter admin password/i).fill("wrong-password-123");
    await page.getByRole("button", { name: /unlock/i }).click();
    await expect(page.locator("p[role='alert']")).toBeVisible();
    await expect(page.getByRole("button", { name: /csv template/i })).not.toBeVisible();
  });

  test("GET /api/health returns 200 ok", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("ok");
  });
});
