import { limit } from "../limit";
import { photo } from "../../photoData";
import { lessons, type Lang } from "../../data";
import { guitar } from "../../guitarData";
import { createHmac } from "node:crypto";
const fail = (message: string, status = 400) =>
  Response.json({ message }, { status });
const headers = { "Cache-Control": "no-store" };
const names = {
  "en-IN": "English",
  "te-IN": "Telugu",
  "ta-IN": "Tamil",
  "hi-IN": "Hindi",
};
export const maxDuration = 60;
export async function POST(req: Request) {
  if (limit(req, "tara", 24))
    return Response.json(
      { message: "Too many requests. Retry in a minute." },
      { status: 429 },
    );
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) return fail("Tara needs a server-side Sarvam key.", 503);
  const type = req.headers.get("content-type") || "";
  if (
    Number(req.headers.get("content-length")) >
    (type.startsWith("multipart/") ? 2500000 : 32000)
  )
    return fail("Request too large.", 413);
  async function ask(path: string, data: object) {
    const form = data instanceof FormData;
    const r = await fetch("https://api.sarvam.ai/" + path, {
      method: "POST",
      cache: "no-store",
      headers: {
        "api-subscription-key": key,
        ...(!form ? { "Content-Type": "application/json" } : {}),
      },
      body: form ? data : JSON.stringify(data),
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(45000)]),
    });
    if (!r.ok) throw r.status;
    return r.json();
  }
  try {
    if (type.startsWith("multipart/form-data")) {
      const file = (await req.formData()).get("file");
      if (
        !(file instanceof File) ||
        file.size < 100 ||
        file.size > 2400000 ||
        !/^audio\/(webm|ogg|mp4|wav)/.test(file.type)
      )
        return fail("Record up to 20 seconds of audio.");
      const body = new FormData();
      body.append(
        "file",
        file,
        "question." + file.type.split("/")[1].split(";")[0],
      );
      body.append("model", "saaras:v4");
      body.append("mode", "transcribe");
      const transcript = (await ask("speech-to-text", body)).transcript?.trim();
      return transcript
        ? Response.json({ text: transcript.slice(0, 600) }, { headers })
        : fail("No speech detected. Try again.", 422);
    }
    if (!type.startsWith("application/json")) return fail("Expected JSON.");
    const b = await req.json().catch(() => null);
    if (!b || typeof b.lang !== "string" || !Object.hasOwn(names, b.lang))
      return fail("Choose a supported language.");
    const lang = b.lang as Lang;
    const sign = (text: string) =>
      createHmac("sha256", key!)
        .update(JSON.stringify(["tara", lang, text]))
        .digest("hex");
    if (b.action === "listen" || b.action === "translate") {
      if (
        typeof b.text !== "string" ||
        b.text.length > 1800 ||
        sign(b.text) !== b.signature
      )
        return fail("Ask Tara again to refresh this reply.", 403);
      if (b.action === "translate") {
        const text = (
          await ask("translate", {
            model: "mayura:v1",
            source_language_code: lang,
            target_language_code: "en-IN",
            input: b.text,
          })
        ).translated_text;
        if (!text) throw 502;
        return Response.json({ text }, { headers });
      }
      const audio = (
        await ask("text-to-speech", {
          model: "bulbul:v4-flash",
          text: b.text,
          target_language_code: lang,
          output_audio_codec: "wav",
        })
      ).audios?.[0];
      if (!audio) throw 502;
      const bytes = Buffer.from(audio, "base64");
      if (bytes.toString("ascii", 8, 12) !== "WAVE") throw 502;
      return new Response(new Uint8Array(bytes), {
        headers: { ...headers, "Content-Type": "audio/wav" },
      });
    }
    if (
      b.action !== "chat" ||
      !["chain", "guitar", "photo"].includes(b.course) ||
      typeof b.question !== "string" ||
      !b.question.trim() ||
      b.question.length > 600 ||
      !Array.isArray(b.history) ||
      b.history.length > 4
    )
      return fail("Ask a question of up to 600 characters.");
    const course =
      b.course === "photo"
        ? [2, 5, 8].map((i) => photo["en-IN"][i])
        : b.course === "chain"
          ? lessons["en-IN"].slice(2)
          : guitar["en-IN"].steps.map((s) => s[1]);
    if (!Number.isInteger(b.step) || b.step < 0 || b.step > course.length)
      return fail("Invalid step.");
    const messages = [
      {
        role: "system",
        content: `You are Tara, Pravinya's friendly practical skills tutor. Answer only learning questions. Use ${names[lang]} in its own script for every response, even when asked in English. Give one concrete action or example. Use 2 to 4 short spoken sentences under 80 words, no markdown. Adapt to the learner's questions. Never claim to hear or see their performance. Course: ${b.course === "chain" ? "right-handed beginner crochet" : b.course === "photo" ? "phone photography" : "right-handed acoustic guitar in standard tuning"}. Lesson: ${course.join(" ")} Current focus: ${course[b.step] || "Practice quiz. Give hints before solutions."}`,
      },
    ];
    for (const pair of b.history) {
      if (
        !pair ||
        typeof pair.question !== "string" ||
        pair.question.length > 600 ||
        typeof pair.text !== "string" ||
        pair.text.length > 1800 ||
        pair.signature !== sign(pair.text)
      )
        return fail("Clear this chat and try again.");
      messages.push(
        { role: "user", content: pair.question },
        { role: "assistant", content: pair.text },
      );
    }
    messages.push({ role: "user", content: b.question });
    const result = await ask("v2/chat/completions", {
      model: "sarvam-105b",
      reasoning_effort: null,
      max_tokens: 3000,
      messages,
    });
    let text = result.choices?.[0]?.message?.content?.trim();
    if (
      lang !== "en-IN" &&
      (!text ||
        text.length > 1300 ||
        result.choices[0].finish_reason === "length")
    ) {
      const en = await ask("v2/chat/completions", {
        model: "sarvam-105b",
        reasoning_effort: null,
        max_tokens: 2000,
        messages: [
          {
            role: "system",
            content: messages[0].content.replace(names[lang], "English"),
          },
          ...messages.slice(1),
        ],
      });
      const input = en.choices?.[0]?.message?.content?.trim();
      if (
        input &&
        input.length < 900 &&
        en.choices[0].finish_reason !== "length"
      )
        text = (
          await ask("translate", {
            model: "mayura:v1",
            source_language_code: "en-IN",
            target_language_code: lang,
            input,
          })
        ).translated_text;
      else text = "";
    }
    if (
      !text ||
      text.length > 1300 ||
      (lang === "en-IN" && result.choices[0].finish_reason === "length")
    )
      return fail("Try a shorter question for Tara.", 502);
    return Response.json({ text, signature: sign(text) }, { headers });
  } catch (e) {
    return fail(
      e === 429
        ? "Sarvam is busy. Wait a moment and retry."
        : e === 402
          ? "Sarvam credits are unavailable."
          : typeof e === "number"
            ? "Sarvam request failed (" + e + "). Please retry."
            : "Connection interrupted. Please retry.",
      e === 429 ? 429 : 502,
    );
  }
}
