import { useEffect, useRef, useState } from "react";
import type { Lang } from "./data";
import { Mic, Send, X, Volume2, Square } from "lucide-react";
type Reply = { text: string; signature: string; question: string };
const labels = {
  "en-IN": ["Ask Tara", "Explain more simply", "Ask about this step"],
  "hi-IN": ["तारा से पूछें", "आसान भाषा में समझाएँ", "इस चरण के बारे में पूछें"],
  "te-IN": ["తారను అడగండి", "మరింత సులభంగా చెప్పండి", "ఈ దశ గురించి అడగండి"],
  "ta-IN": ["தாராவிடம் கேளுங்கள்", "எளிமையாக விளக்குங்கள்", "இந்தப் படி பற்றி கேளுங்கள்"],
};
async function wav(blob: Blob) {
  const context = new OfflineAudioContext(1, 1, 16000);
  const decoded = await context.decodeAudioData(await blob.arrayBuffer());
  const samples = decoded.getChannelData(0);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  function tag(offset: number, value: string) {
    for (let i = 0; i < value.length; i++)
      view.setUint8(offset + i, value.charCodeAt(i));
  }
  tag(0, "RIFF");
  view.setUint32(4, buffer.byteLength - 8, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, buffer.byteLength - 44, true);
  samples.forEach((v, i) =>
    view.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, v)) * 32767, true),
  );
  return new Blob([buffer], { type: "audio/wav" });
}
export function Tara({
  course,
  step,
  lang,
  close,
}: {
  course: "chain" | "guitar" | "photo";
  step: number;
  lang: Lang;
  close: () => void;
}) {
  const [chat, update] = useState<Reply[]>([]),
    [input, type] = useState(""),
    [busy, set] = useState(""),
    [error, fail] = useState(""),
    [translation, translate] = useState(""),
    [recording, record] = useState(false);
  const retry = useRef<() => void>(() => {}),
    request = useRef<AbortController | null>(null),
    audio = useRef<HTMLAudioElement>(null),
    rec = useRef<MediaRecorder | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    end = useRef<HTMLDivElement>(null);
  const last = chat.at(-1),
    l = labels[lang];
  function stop() {
    request.current?.abort();
    request.current = null;
    const r = rec.current;
    if (r) {
      r.onstop = null;
      r.stream.getTracks().forEach((t) => t.stop());
      rec.current = null;
    }
    record(false);
    if (audio.current) {
      audio.current.pause();
      URL.revokeObjectURL(audio.current.src);
      audio.current.removeAttribute("src");
    }
    set("");
  }
  useEffect(() => {
    dialog.current?.showModal();
    return stop;
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [chat, translation, busy]);
  async function run(action: string, q = "", file?: FormData) {
    stop();
    fail("");
    set(action);
    const ctrl = new AbortController();
    request.current = ctrl;
    retry.current = () => run(action, q, file);
    try {
      const body =
        action === "chat"
          ? { action, lang, course, step, question: q, history: chat.slice(-4) }
          : { action, lang, text: last?.text, signature: last?.signature };
      const r = await fetch("/api/tara", {
        method: "POST",
        signal: ctrl.signal,
        headers: file ? {} : { "Content-Type": "application/json" },
        body: file || JSON.stringify(body),
      });
      if (!r.ok) throw Error((await r.json()).message);
      if (action === "listen") {
        const blob = await r.blob();
        if (ctrl.signal.aborted || !audio.current) return;
        audio.current.src = URL.createObjectURL(blob);
        await audio.current.play();
        if (!ctrl.signal.aborted) set("playing");
        return;
      }
      const result = await r.json();
      if (ctrl.signal.aborted) return;
      if (action === "chat") {
        update([...chat.slice(-9), { ...result, question: q }]);
        translate("");
        type("");
      }
      if (action === "translate") translate(result.text);
      if (file) type(result.text);
      set("");
    } catch (e) {
      if (!ctrl.signal.aborted) {
        fail((e as Error).message || "Please retry.");
        set("");
      }
    }
  }
  async function mic() {
    if (recording) {
      rec.current?.stop();
      return;
    }
    stop();
    fail("");
    retry.current = mic;
    set("microphone");
    const ctrl = new AbortController();
    request.current = ctrl;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (ctrl.signal.aborted) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      rec.current = r;
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = async () => {
        stream?.getTracks().forEach((t) => t.stop());
        rec.current = null;
        record(false);
        const fd = new FormData();
        set("transcribe");
        try {
          fd.append(
            "file",
            await wav(new Blob(parts, { type: r.mimeType })),
            "question.wav",
          );
          if (!ctrl.signal.aborted) void run("transcribe", "", fd);
        } catch {
          if (!ctrl.signal.aborted) {
            set("");
            fail("Audio could not be decoded. Try recording again.");
          }
        }
      };
      r.start();
      record(true);
      set("");
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 20000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (!ctrl.signal.aborted) {
        fail("Microphone unavailable. Allow access or type instead.");
        set("");
      }
    }
  }
  const locked = !!busy || recording;
  return (
    <dialog className="tara" ref={dialog} onCancel={close}>
      <div className="flex items-center gap-3">
        <img src="/6.webp" width="62" alt="" />
        <div className="grow">
          <h3>{l[0]}</h3>
          {course === "chain"
            ? "Crochet"
            : course === "photo"
              ? "Photography"
              : "Guitar"}{" "}
          ·{" "}
          {step === (course === "guitar" ? 6 : 3)
            ? "Practice"
            : "Step " + (step + 1)}
        </div>
        <button aria-label="Close Tara" onClick={close}>
          <X />
        </button>
      </div>
      <div className="thread" aria-live="polite">
        {!last && (
          <>
            <p>Tell me what feels tricky, or try a question.</p>
            <button
              className="control"
              disabled={locked}
              onClick={() =>
                run("chat", "Walk me through this step with a simple example.")
              }
            >
              {l[2]}
            </button>
          </>
        )}
        {chat.map((pair, i) => (
          <div key={i}>
            <p className="bubble">{pair.question}</p>
            <p lang={lang}>{pair.text}</p>
          </div>
        ))}
        {translation && (
          <div className="hint">
            Machine translation · Check finger positions against the diagram.
            <br />
            {translation}
          </div>
        )}
        <div ref={end} />
      </div>
      <audio ref={audio} onEnded={() => set("")} />
      {last && !locked && (
        <div className="flex flex-wrap gap-3">
          <button onClick={() => run("listen")}>
            <Volume2 />
            Listen / Replay
          </button>
          <button
            onClick={() =>
              run(
                "chat",
                "Explain your last answer more simply with one short example.",
              )
            }
          >
            {l[1]}
          </button>
          {lang !== "en-IN" && !translation && (
            <button onClick={() => run("translate")}>
              English translation
            </button>
          )}
        </div>
      )}
      {busy && (
        <button role="status" onClick={stop}>
          <Square />
          Stop ·{" "}
          {busy === "playing"
            ? "Speaking"
            : busy === "chat"
              ? "Thinking…"
              : busy + "…"}
        </button>
      )}
      {error && (
        <p role="alert">
          {error} <button onClick={() => retry.current()}>Retry</button>
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim() && !locked) run("chat", input.trim());
        }}
      >
        <button
          type="button"
          disabled={!!busy}
          onClick={mic}
          aria-label={recording ? "Finish recording" : "Record question"}
        >
          {recording ? <Square /> : <Mic />}
        </button>
        <input
          aria-label="Question"
          placeholder={recording ? "Recording… tap square" : l[2]}
          value={input}
          maxLength={600}
          disabled={locked}
          onChange={(e) => type(e.target.value)}
        />
        <button
          className="submit"
          aria-label="Send question"
          disabled={!input.trim() || locked}
        >
          <Send />
        </button>
      </form>
      <div className="text-sm">
        Audio up to 20s and submitted messages go to Sarvam. Check AI answers
        before relying on them.
      </div>
    </dialog>
  );
}
