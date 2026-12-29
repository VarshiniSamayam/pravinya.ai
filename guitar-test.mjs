import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(40000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const shot = async (n) =>
    p.locator("article").screenshot({ path: ".next/guitar" + n + ".png" });
  const check = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const play = async () => {
    await click("Listen to AI Tutor");
    await p.waitForFunction(
      () =>
        document.querySelector("audio")?.currentTime > 0.2 ||
        document.querySelector("article [role=alert]"),
    );
    const duration = await p.locator("audio").evaluate((a) => a.duration);
    assert.ok(
      duration > 1,
      await p
        .locator("article [role=alert]")
        .allTextContents()
        .then((a) => a.join()),
    );
    return duration;
  };
  await p.goto("http://localhost:3000", { waitUntil: "networkidle" });
  await click("Guitar");
  await p.getByText("1 / 7").waitFor();
  for (let i = 0; i < 6; i++) {
    if (i) await click("Next");
    await p.waitForTimeout(3550);
    if (i === 2) for (let n = 6; n >= 1; n--) await click("Hear string " + n);
    if (i === 4 || i === 5)
      await p.getByText("Hear Em", { exact: false }).click();
    assert.equal(await p.getByText("Audio unavailable").count(), 0);
    await shot(i);
    await p.setViewportSize({ width: 360, height: 800 });
    await check();
    if (i === 4) {
      await click("String 5, fret 2");
      await p.getByText(/Correct!/).waitFor();
      await shot("mobile");
    }
    await p.setViewportSize({ width: 1280, height: 850 });
  }
  await click("Practice");
  await click("Am");
  await p.getByText(/Try again/).waitFor();
  await click("Em");
  await click("String 5, fret 1");
  await p.getByText(/Try again/).waitFor();
  assert.equal(await p.getByText("Finish lesson").isEnabled(), false);
  await click("String 5, fret 2");
  await click("String 4, fret 2");
  await click("Finish lesson");
  await click("Review guitar · Step 1 of 7");
  await click("Next");
  await click("Back home");
  await click("Continue lesson");
  await click("Next");
  await click("Next");
  await click("Back home");
  await click("Guitar");
  await p.getByText("2 / 7").waitFor();
  await click("Previous");
  console.log("Game, mobile width and separate guest progress passed");
  if (!process.argv.includes("--visual")) {
    for (const lang of ["en-IN", "te-IN", "hi-IN", "ta-IN"]) {
      await p.locator("select").selectOption(lang);
      await p.locator(".segment").first().click();
      for (let i = 0; i < 6; i++) {
        if (i) await click("Next");
        console.log(lang, i + 1, await play());
        if (i === 0) {
          await click("Pause");
          assert(await p.locator("audio").evaluate((a) => a.paused));
          await click("Resume");
          await click("Replay");
          await click("Explain Again");
          await p.waitForFunction(
            () =>
              document.querySelector("audio").playbackRate === 0.8 &&
              !document.querySelector("audio").paused,
          );
        }
        await click("Stop");
      }
    }
  }
  await click("Back home");
  await click("Crochet");
  await p.getByText("3 / 4").waitFor();
  console.log("Crochet position preserved");
} finally {
  await b.close();
}
