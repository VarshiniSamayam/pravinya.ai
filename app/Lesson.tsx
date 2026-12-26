import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  Volume2,
  Pause,
  RotateCcw,
  Square,
  ArrowLeft,
  ArrowRight,
  Lightbulb,
} from "lucide-react";
import type { Lang } from "./data";

type Props = {
  title: string;
  subtitle: string;
  lang: Lang;
  steps: { text: string; name: string; hint: string }[];
  Visual: ComponentType<{ step: number; time: number }>;
  choices: string[];
  answer: number;
  question: string;
  explanation: string;
  initial: number;
  onStep: (n: number) => void;
  finish: () => void;
  endpoint?: string;
};
export function Lesson(p: Props) {
  const [i, set] = useState(p.initial),
    [choice, pick] = useState(-1);
  const total = p.steps.length,
    step = p.steps[i];
  function move(n: number) {
    set(n);
    p.onStep(n);
    pick(-1);
  }
  return (
    <article>
      <div className="flex items-center justify-between">
        <small>{p.subtitle}</small>
        <strong>
          {i + 1} / {total + 1}
        </strong>
      </div>
      <h1 lang={p.lang}>{p.title}</h1>
      <div className="flex gap-2 mb-4">
        {[...p.steps.map((s) => s.name), "Practice"].map((name, n) => (
          <button
            aria-label={"Go to " + name}
            key={n}
            aria-current={i === n ? "step" : undefined}
            className="segment"
            onClick={() => move(n)}
          >
            <span style={{ background: n <= i ? "#7744be" : "#e8def5" }} />
          </button>
        ))}
      </div>
      {step ? (
        <Frame key={i + p.lang} {...p} index={i} />
      ) : (
        <div>
          <small>Practice</small>
          <h3 lang={p.lang}>{p.question}</h3>
          <div className="flex gap-4 my-5">
            {p.choices.map((s, n) => (
              <button
                className={choice === n ? "primary" : "control"}
                key={s}
                onClick={() => pick(n)}
              >
                {s}
              </button>
            ))}
          </div>
          {choice >= 0 && (
            <div role="status">
              <strong>{choice === p.answer ? "Correct!" : "Try again"}</strong>
              <p lang={p.lang}>{p.explanation}</p>
            </div>
          )}
        </div>
      )}
      <div className="flex justify-between mt-5 pt-4 border-t border-purple-100">
        <button disabled={!i} onClick={() => move(i - 1)}>
          <ArrowLeft />
          Previous
        </button>
        {step ? (
          <button className="primary" onClick={() => move(i + 1)}>
            {i === total - 1 ? "Practice" : "Next"}
            <ArrowRight />
          </button>
        ) : (
          <button
            className="primary"
            disabled={choice !== p.answer}
            onClick={p.finish}
          >
            Finish lesson
          </button>
        )}
      </div>
    </article>
  );
}
function Frame({
  lang,
  index,
  steps,
  Visual,
  endpoint = "/api/speech",
}: Props & { index: number }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [mode, state] = useState("idle"),
    [error, fail] = useState(""),
    [hint, show] = useState(false),
    [time, tick] = useState(0);
  const busy = mode === "loading",
    playing = mode === "playing",
    step = steps[index];
  useEffect(() => {
    const a = ref.current!;
    return () => {
      a.pause();
      if (a.src) URL.revokeObjectURL(a.src);
    };
  }, []);
  useEffect(() => {
    let id = 0;
    const start = performance.now();
    function frame() {
      const a = ref.current!;
      const t =
        mode === "playing"
          ? a.currentTime / a.duration
          : mode === "idle"
            ? (performance.now() - start) / 3500
            : 1;
      if (t >= 0) tick(Math.min(1, t));
      if (t < 1) id = requestAnimationFrame(frame);
    }
    if (mode === "playing" || mode === "idle") frame();
    return () => cancelAnimationFrame(id);
  }, [mode]);
  async function listen(restart = false, slow = false) {
    const a = ref.current!;
    fail("");
    if (playing && !restart) {
      a.pause();
      state("paused");
      return;
    }
    state("loading");
    try {
      if (!a.src) {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language: lang, step: index }),
        });
        if (!r.ok) throw Error((await r.json()).message);
        const blob = await r.blob();
        if (!a.isConnected) return;
        a.src = URL.createObjectURL(blob);
      }
      if (restart || a.ended) a.currentTime = 0;
      if (restart || mode !== "paused") a.playbackRate = slow ? 0.8 : 1;
      await a.play();
      state("playing");
    } catch (e) {
      state("idle");
      fail(e instanceof Error ? e.message : "Unable to play audio. Retry.");
    }
  }
  return (
    <div>
      <audio
        ref={ref}
        onEnded={() => {
          tick(1);
          state("ended");
        }}
      />
      <Visual step={index} time={time} />
      <h3 lang={lang}>{step.name}</h3>
      <p className="instruction" lang={lang}>
        {step.text}
      </p>
      <div className="flex gap-2 flex-wrap">
        <button className="primary" disabled={busy} onClick={() => listen()}>
          {playing ? <Pause /> : <Volume2 />}
          {busy
            ? "Generating speech…"
            : playing
              ? "Pause"
              : mode === "paused"
                ? "Resume"
                : "Listen to AI Tutor"}
        </button>
        <button
          className="control"
          aria-label="Replay"
          disabled={busy}
          onClick={() => listen(true)}
        >
          <RotateCcw />
        </button>
        <button
          className="control"
          aria-label="Stop"
          disabled={busy}
          onClick={() => {
            ref.current!.pause();
            ref.current!.currentTime = 0;
            tick(0);
            state("stopped");
          }}
        >
          <Square />
        </button>
        <button
          disabled={busy}
          onClick={() => {
            show(true);
            listen(true, true);
          }}
        >
          <Lightbulb />
          Explain Again
        </button>
      </div>
      {hint && (
        <div className="hint" lang={lang}>
          {step.hint}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
