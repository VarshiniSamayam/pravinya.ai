import { limit } from "../limit";
import { photo } from "../../photoData";
import { guitar } from "../../guitarData";
import { lessons, type Lang } from "../../data";
const error = (message: string, status: number) =>
  Response.json({ message }, { status });
const cache = new Map<string, Blob>();
const pending = new Map<string, Promise<Blob>>();
async function generate(
  language: Lang,
  key: string,
  id: string,
  course: string,
  step?: number,
) {
  const response = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": key,
    },
    body: JSON.stringify({
      text:
        course === "photo"
          ? photo[language][2 + step! * 3]
          : course === "guitar"
            ? guitar[language].steps[step!][1]
            : step !== undefined
              ? lessons[language][step + 2]
              : lessons[language]
                  .slice(1)
                  .join(". ")
                  .replaceAll("..", ".")
                  .replaceAll("।.", "।"),
      target_language_code: language,
      model: "bulbul:v4-flash",
      output_audio_codec: "wav",
    }),
  });
  if (!response.ok) throw response.status;
  const audio = (await response.json()).audios?.[0];
  if (typeof audio !== "string") throw 502;
  const bytes = Buffer.from(audio, "base64");
  if (
    bytes.length <= 44 ||
    bytes.toString("ascii", 0, 4) !== "RIFF" ||
    bytes.toString("ascii", 8, 12) !== "WAVE"
  )
    throw 502;
  const blob = new Blob([new Uint8Array(bytes)], { type: "audio/wav" });
  cache.set(id, blob);
  return blob;
}
export async function POST(req: Request) {
  if (limit(req, "speech", 65))
    return Response.json(
      { message: "Too many requests. Retry in a minute." },
      { status: 429 },
    );
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 128
  )
    return error("Invalid request.", 400);
  const {
    language,
    step,
    course = "chain",
  } = (await req.json().catch(() => null)) ?? {};
  if (course !== "chain" && course !== "guitar" && course !== "photo")
    return error("Invalid course.", 400);
  if (
    (course !== "chain" || step !== undefined) &&
    (!Number.isInteger(step) ||
      step < 0 ||
      step >=
        (course === "guitar"
          ? guitar["en-IN"].steps.length
          : lessons["en-IN"].length - 2))
  )
    return error("Invalid step.", 400);

  if (typeof language !== "string" || !Object.hasOwn(lessons, language))
    return error("Choose a supported language.", 400);
  const id = course + ":" + language + ":" + step;
  const lang = language as Lang;
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key)
    return error(
      "Speech needs a Sarvam key. Set SARVAM_API_KEY in .env.local and restart the server.",
      503,
    );
  try {
    if (!cache.has(id) && !pending.has(id))
      pending.set(id, generate(lang, key, id, course, step));
    return new Response(cache.get(id) ?? (await pending.get(id)), {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    if (e === 429)
      return error("Sarvam rate limit reached. Try again later.", 429);
    return error(
      e === 401 || e === 403
        ? "Check your Sarvam key and Flash access."
        : e === 402
          ? "Check your Sarvam balance."
          : typeof e === "number"
            ? "Sarvam speech unavailable (" +
              e +
              "). Check model access and retry."
            : "Speech request failed. Check connectivity and retry.",
      502,
    );
  } finally {
    pending.delete(id);
  }
}
