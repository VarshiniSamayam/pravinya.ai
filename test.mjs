import test from "node:test";
import assert from "node:assert/strict";
const url = "http://localhost:3000";
const post = (language) =>
  fetch(url + "/api/speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language }),
  });
test("home", async () =>
  assert.match(await (await fetch(url)).text(), /Welcome back/));
test("reject invalid language", async () =>
  assert.equal((await post("__proto__")).status, 400));
test("Telugu speech or explicit configuration error", async (t) => {
  const res = await post("te-IN");
  if (res.status === 503) {
    assert.match((await res.json()).message, /SARVAM_API_KEY/);
    t.skip("Missing key, speech unverified");
    return;
  }
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "audio/wav");
  assert.equal(
    Buffer.from(await res.arrayBuffer()).toString("ascii", 8, 12),
    "WAVE",
  );
});
