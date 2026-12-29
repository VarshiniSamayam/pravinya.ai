import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto("http://localhost:3000", { waitUntil: "networkidle" });
  p.on("pageerror", (e) => console.log(e.message));
  await p.waitForTimeout(2200);
  await click("Photography");
  await p.waitForTimeout(500);
  console.log(p.url(), (await p.locator("body").innerText()).slice(-230));
  await p.getByText("1 / 4").waitFor();
  for (const lang of ["te-IN", "hi-IN", "ta-IN", "en-IN"]) {
    await p.locator("select").selectOption(lang);
    for (let i = 0; i < 3; i++) {
      await p.locator(".segment").nth(i).click();
      await click("Listen to AI Tutor");
      await p.waitForFunction(
        () => document.querySelector("audio")?.currentTime > 0.2,
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await click("Stop");
    }
    console.log(lang, "photography playback passed");
  }
  await click("Practice");
  await click("A");
  await p.getByText("Try again").waitFor();
  await click("B");
  await p.getByText(/90\/100/).waitFor();
  await click("Finish lesson");
  await p
    .getByRole("button", { name: "My Journey", exact: true })
    .last()
    .click();
  await p.getByText(/First finish/).waitFor();
  console.log("Photo game and achievement passed");
} finally {
  await browser.close();
}
