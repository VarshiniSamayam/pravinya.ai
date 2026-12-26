import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage();
  await p.goto("http://localhost:3000");
  await p.waitForTimeout(1800);
  await p.screenshot({ path: ".next/home.png" });
  await p.setViewportSize({ width: 375, height: 812 });
  const check = async () => {
    if (
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    )
      throw Error("overflow");
  };
  await check();
  await p.locator("select").selectOption("te-IN");
  await p.getByText("Continue lesson").click();
  await p.locator('h1[lang="te-IN"]').waitFor();
  await check();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Listen to AI Tutor");
  await p.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.3,
  );
  console.log(
    "Telugu duration",
    await p.locator("audio").evaluate((a) => a.duration),
  );
  await click("Pause");
  await click("Resume");
  await click("Replay");
  await click("Stop");
  await p.waitForFunction(() => {
    const a = document.querySelector("audio");
    return a.paused && a.currentTime === 0;
  });
  await click("Explain Again");
  await p.waitForFunction(
    () => document.querySelector("audio").playbackRate === 0.8,
  );
  for (const lang of ["te-IN", "ta-IN", "hi-IN", "en-IN"]) {
    await p.locator("select").selectOption(lang);
    await p.locator(".segment").first().click();
    for (let i = 0; i < 3; i++) {
      if (i) await click("Next");
      await click("Replay");
      await p.waitForFunction(
        () => document.querySelector("audio")?.currentTime > 0.15,
      );
      console.log(
        lang,
        i,
        await p.locator("audio").evaluate((a) => a.duration),
      );
      if (lang === "te-IN") {
        await p.waitForFunction(() => document.querySelector("audio").ended);
        await p
          .locator(".diagram")
          .screenshot({ path: ".next/step" + i + ".png" });
      }
    }
  }
  await click("Practice");
  await click("2");
  await p.getByText("Try again").waitFor();
  await click("1");
  await click("Finish lesson");
  await p.getByText("Review lesson").waitFor();
  console.log("Playback, practice passed");
} finally {
  await browser.close();
}
