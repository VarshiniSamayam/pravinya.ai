import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  p.setDefaultTimeout(55000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto("http://localhost:3000/#guitar", { waitUntil: "networkidle" });
  p.on("pageerror", (e) => console.log(e.message));
  await p.getByText("1 / 7").waitFor();
  await click("Ask Tara");
  console.log(
    await p
      .locator("body")
      .innerText()
      .then((s) => s.slice(-210)),
  );
  await p
    .getByLabel("Question", { exact: true })
    .fill("What does the bridge do?");
  await click("Send question");
  await click("Listen / Replay");
  await p.waitForFunction(
    () => document.querySelector("dialog.tara audio")?.currentTime > 0.25,
  );
  console.log(
    "Tara playback",
    await p.locator("dialog.tara audio").evaluate((a) => a.duration),
  );
  await p.getByText("Stop · Speaking").click();
  await click("Explain more simply");
  await p.locator(".bubble").nth(1).waitFor();
  await click("Record question");
  await p.getByText(/Microphone unavailable/).waitFor();
  await click("Close Tara");
  await click("Next");
  await p.getByText("2 / 7").waitFor();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("Mobile tutor, follow-up, denied mic and lesson return passed");
} finally {
  await b.close();
}
