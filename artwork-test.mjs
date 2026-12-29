import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
try {
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const dialog = p.getByRole("dialog", { name: "Personalize illustration" });
  const choose = (name) =>
    dialog.getByRole("button", { name, exact: true }).click();
  const image = async (selector, path) => {
    await p.waitForFunction(
      ({ selector, path }) => {
        const imgs = document.querySelectorAll(selector);
        return (
          imgs.length === 1 &&
          imgs[0].getAttribute("src") === path &&
          imgs[0].naturalWidth > 0
        );
      },
      { selector, path },
      { timeout: 12000 },
    );
  };
  const check = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const hero = (path) => image(".art img", path);
  await p.goto(origin);
  await hero("/stories/crochet-neutral.webp");
  await click("Personalize illustration");
  for (const c of ["Female", "Male", "Neutral"]) {
    await choose(c);
    for (const s of [
      "Crochet",
      "Guitar",
      "Painting",
      "Coding",
      "Photography",
      "Cooking",
    ]) {
      await choose(s);
      await image(
        ".storyPreview img",
        s === "Crochet" && c === "Female"
          ? "/hero.webp"
          : "/stories/" + s.toLowerCase() + "-" + c.toLowerCase() + ".webp",
      );
    }
  }
  await choose("Male");
  await choose("Save illustration");
  await hero("/stories/cooking-male.webp");
  await p.reload();
  await hero("/stories/cooking-male.webp");
  for (const [s, route] of [
    ["Guitar", "guitar"],
    ["Photography", "photography"],
    ["Crochet", "crochet"],
  ]) {
    await click(s);
    await p.getByText(/1 \/ [47]/).waitFor();
    await click("Back home");
    await hero("/stories/" + route + "-male.webp");
  }
  await p.waitForTimeout(400);
  await p.screenshot({ path: ".next/art-desktop.png" });
  await p.setViewportSize({ width: 320, height: 630 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await check();
  await click("Personalize illustration");
  await choose("Neutral");
  await choose("Guitar");
  await check();
  await p.screenshot({ path: ".next/art-picker.png" });
  await choose("Save illustration");
  await hero("/stories/guitar-neutral.webp");
  await p.screenshot({ path: ".next/art-mobile.png" });
  await p.evaluate(() => localStorage.setItem("pravinya:scene:guest", "other"));
  await p.reload();
  await hero("/stories/general.webp");
  await check();
  assert.deepEqual(errors, []);
  console.log(
    "18 scene variants, reload, skill tracking, guest preferences, mobile, reduced motion and fallback passed",
  );
} finally {
  await b.close();
}
