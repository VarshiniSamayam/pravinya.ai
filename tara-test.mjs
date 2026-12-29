import assert from "node:assert/strict";
const send = async (body) => {
  const form = body instanceof FormData;
  const r = await fetch("http://localhost:3000/api/tara", {
    method: "POST",
    headers: form ? {} : { "Content-Type": "application/json" },
    body: form ? body : JSON.stringify(body),
  });
  if (!r.ok) throw Error(r.status + " " + (await r.json()).message);
  return r.headers.get("content-type").includes("audio") ? r.blob() : r.json();
};
for (const lang of ["en-IN", "te-IN", "hi-IN", "ta-IN"]) {
  try {
    const base = {
      action: "chat",
      course: "guitar",
      step: 4,
      lang,
      history: [],
      question: "Which two strings should I press here?",
    };
    const reply = await send(base);
    console.log(lang, reply.text.slice(0, 120));
    const audio = await send({ lang, ...reply, action: "listen" });
    console.log("WAV", audio.size);
    assert(audio.size > 1000);
    if (lang === "en-IN") {
      const fd = new FormData();
      fd.append("file", audio, "test.wav");
      console.log("Saaras", (await send(fd)).text.slice(0, 125));
      console.log(
        "follow up",
        (
          await send({
            ...base,
            history: [{ question: base.question, ...reply }],
            question: "Explain that more simply.",
          })
        ).text.slice(0, 120),
      );
    } else
      console.log(
        "Mayura",
        (await send({ action: "translate", lang, ...reply })).text.slice(
          0,
          100,
        ),
      );
  } catch (e) {
    console.log(lang, e.message);
    process.exitCode = 1;
  }
}
