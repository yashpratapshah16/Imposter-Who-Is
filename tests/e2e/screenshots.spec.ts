import { test } from "@playwright/test";
import path from "node:path";

const screenshotDir = path.resolve(process.cwd(), "docs/screenshots");

test.describe("Visual screenshots", () => {
  test("Capture screenshots of all key screens", async ({ page }, testInfo) => {
    const projectName = testInfo.project.name.toLowerCase().replace(/\s+/g, "-");

    // 1. Landing
    await page.goto("/");
    await page.screenshot({ path: `${screenshotDir}/${projectName}-01-landing.png`, fullPage: true });

    // 2. Play mode select
    await page.goto("/play");
    await page.screenshot({ path: `${screenshotDir}/${projectName}-02-play-mode.png`, fullPage: true });

    // 3. Offline setup
    await page.goto("/play/offline");
    await page.screenshot({ path: `${screenshotDir}/${projectName}-03-offline-setup.png`, fullPage: true });

    // 4. Join room
    await page.goto("/join");
    await page.screenshot({ path: `${screenshotDir}/${projectName}-04-join.png`, fullPage: true });

    // 5. Lobby
    await page.goto("/room/XKCD42");
    await page.screenshot({ path: `${screenshotDir}/${projectName}-05-lobby.png`, fullPage: true });

    // 6. Game — Role reveal
    await page.goto("/game/offline");
    await page.screenshot({ path: `${screenshotDir}/${projectName}-06-game-role-reveal.png`, fullPage: true });

    // Tap to reveal secret
    await page.locator(".rounded-2xl.border").first().click();
    await page.screenshot({ path: `${screenshotDir}/${projectName}-07-game-word-revealed.png`, fullPage: true });

    // 7. How to Play
    await page.goto("/how-to-play");
    await page.screenshot({ path: `${screenshotDir}/${projectName}-08-how-to-play.png`, fullPage: true });
  });
});
