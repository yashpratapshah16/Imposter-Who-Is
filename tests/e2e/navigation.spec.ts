import { test, expect } from "@playwright/test";

test.describe("Navigation — all routes render", () => {
  test("Landing page loads with 3 CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Imposter/i);
    await expect(page.getByRole("link", { name: /play offline/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /create online room/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /join a room/i })).toBeVisible();
  });

  test("/play — mode selector page renders", async ({ page }) => {
    await page.goto("/play");
    await expect(page.getByRole("heading", { name: /choose mode/i })).toBeVisible();
    await expect(page.getByText(/play offline/i).first()).toBeVisible();
  });

  test("/play/offline — setup page renders", async ({ page }) => {
    await page.goto("/play/offline");
    await expect(page.getByRole("heading", { name: /offline game/i })).toBeVisible();
    await expect(page.getByText(/players/i).first()).toBeVisible();
    await expect(page.getByText(/word pack/i)).toBeVisible();
  });

  test("/join — join page renders with form", async ({ page }) => {
    await page.goto("/join");
    await expect(page.getByRole("heading", { name: /join a room/i })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /room code/i })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /nickname/i })).toBeVisible();
  });

  test("/room/[code] — lobby page handles invalid room", async ({ page }) => {
    await page.goto("/room/XKCD42");
    await expect(page.getByRole("heading", { name: /room not found/i })).toBeVisible();
  });

  test("/game/[code] — game page handles inactive room", async ({ page }) => {
    await page.goto("/game/XKCD42");
    await expect(page.getByRole("heading", { name: /no active round/i })).toBeVisible();
  });

  test("/how-to-play — renders rules", async ({ page }) => {
    await page.goto("/how-to-play");
    await expect(page.getByRole("heading", { name: /how to play/i })).toBeVisible();
    await expect(page.getByText(/1\. Role Reveal/i)).toBeVisible();
    await expect(page.getByText(/imposter/i).first()).toBeVisible();
  });

  test("/privacy — renders", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { name: /privacy policy/i })).toBeVisible();
  });

  test("/terms — renders", async ({ page }) => {
    await page.goto("/terms");
    await expect(page.getByRole("heading", { name: /terms of service/i })).toBeVisible();
  });
});

test.describe("Game flow — phase cycling", () => {
  test("Can cycle through offline role reveal and clue round", async ({ page }) => {
    await page.goto("/play/offline");
    await page.getByRole("button", { name: /start game/i }).click();

    // Player 1
    await page.getByRole("button", { name: /ready/i }).click();
    await page.getByText(/hold to reveal your role/i).click();
    await page.getByRole("button", { name: /proceed & pass device/i }).click();

    // Player 2
    await page.getByRole("button", { name: /ready/i }).click();
    await page.getByText(/hold to reveal your role/i).click();
    await page.getByRole("button", { name: /proceed & pass device/i }).click();

    // Player 3
    await page.getByRole("button", { name: /ready/i }).click();
    await page.getByText(/hold to reveal your role/i).click();
    await page.getByRole("button", { name: /proceed & pass device/i }).click();

    // Everyone is ready screen -> Start Clue Round
    await expect(page.getByRole("heading", { name: /everyone is ready/i })).toBeVisible();
    await page.getByRole("button", { name: /start clue round/i }).click();

    // Clue turn
    await expect(page.getByRole("heading", { name: /give your clue/i })).toBeVisible();
    await page.getByPlaceholder(/one-word/i).fill("18");
    await page.getByRole("button", { name: /submit clue/i }).click();
    await expect(page.getByText(/pass the device to/i)).toBeVisible();
  });
});

test.describe("Join form — validation", () => {
  test("Join button disabled until code and nickname filled", async ({ page }) => {
    await page.goto("/join");
    // Should show disabled button initially
    await expect(page.getByRole("button", { name: /join room/i })).toBeDisabled();

    await page.getByRole("textbox", { name: /room code/i }).fill("ABCD");
    await page.getByRole("textbox", { name: /nickname/i }).fill("Yash");
    // After filling, the button is enabled
    await expect(page.getByRole("button", { name: /join room/i })).toBeEnabled();
  });
});

test.describe("Offline setup — player management", () => {
  test("Can add and edit player names", async ({ page }) => {
    await page.goto("/play/offline");

    // Can directly edit an existing player name
    const p1Input = page.getByLabel(/player 1 name/i);
    await expect(p1Input).toHaveValue("Player 1");
    await p1Input.fill("Yash");
    await expect(p1Input).toHaveValue("Yash");

    // Can add a new player and verify it displays as editable input
    await page.getByPlaceholder(/add player name/i).fill("Deepak");
    await page.getByRole("button", { name: /add player/i }).click();
    await expect(page.getByLabel(/player 4 name/i)).toHaveValue("Deepak");
  });

  test("Can select multiple word packs", async ({ page }) => {
    await page.goto("/play/offline");
    // Initially Daily Life is selected (1 selected)
    await expect(page.getByText(/1 selected/i)).toBeVisible();

    // Select Food & Drink as well
    await page.getByText(/food & drink/i).click();
    await expect(page.getByText(/2 selected/i)).toBeVisible();
  });

  test("Can start offline game and progress through role reveal", async ({ page }) => {
    await page.goto("/play/offline");
    await page.getByRole("button", { name: /start game/i }).click();

    // In role reveal, privacy screen for Player 1
    await expect(page.getByText(/pass the device to/i)).toBeVisible();
    await page.getByRole("button", { name: /ready/i }).click();

    // Hold to reveal card, then release to see Proceed
    await page.getByText(/hold to reveal your role/i).click();
    await expect(page.getByText(/proceed & pass device/i)).toBeVisible();
    await page.getByRole("button", { name: /proceed & pass device/i }).click();

    // Privacy screen for Player 2
    await expect(page.getByText(/pass the device to/i)).toBeVisible();
  });
});
