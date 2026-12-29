import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
const sample = resolve(".next/tara-mic.wav");
const r = await fetch(origin + "/api/speech", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ language: "en-IN", course: "chain", step: 1 }),
});
assert.equal(r.status, 200);
writeFileSync(sample, Buffer.from(await r.arrayBuffer()));
const b = await chromium.launch({
  channel: "msedge",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--use-file-for-fake-audio-capture=" + sample,
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const home = async () => {
    await p.goto(origin, { waitUntil: "networkidle" });
    await p.waitForTimeout(1600);
  };
  await home();
  await p.screenshot({ path: "docs/mobile.png", fullPage: true });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("Learn");
  await p.waitForURL("**/#skills");
  await click("Practice");
  await p
    .getByRole("dialog")
    .getByText(/Photography/)
    .click();
  await p.getByText("4 / 4").waitFor();
  await click("Back home");
  for (const area of ["Skill Swap", "Collaborate"]) {
    await p.locator(".shortcuts").getByText(area, { exact: true }).click();
    await p.waitForURL(/account\?required/);
    await p.getByText(/Sign in to access/).waitFor();
    assert(await p.getByRole("button", { name: /Google/ }).isDisabled());
    await home();
  }
  console.log("Guest navigation, mobile and login gates passed");
  await click("Ask Tara");
  await click("Record question");
  await p.getByRole("button", { name: "Finish recording" }).waitFor();
  await p.waitForTimeout(4500);
  await click("Finish recording");
  await p.waitForFunction(
    () =>
      document.querySelector("dialog input")?.value.length > 3 ||
      document.querySelector("dialog [role=alert]"),
  );
  const transcript = await p
    .getByLabel("Question", { exact: true })
    .inputValue();
  console.log("Audio fixture through microphone UI:", transcript.slice(0, 100));
  assert.match(transcript, /hook|yarn|back|front/i);
  await click("Send question");
  await p.getByText("Listen / Replay").waitFor({ timeout: 55000 });
  await p.screenshot({ path: "docs/tara.png" });
  await click("Close Tara");
  await p.setViewportSize({ width: 1360, height: 940 });
  await home();
  await p.screenshot({ path: "docs/home.png", fullPage: true });
  assert.deepEqual(errors, []);
  console.log("Tara mic pipeline and browser runtime checks passed");
} finally {
  await b.close();
}
