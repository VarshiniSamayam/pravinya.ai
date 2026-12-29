import { useState, useRef, useEffect } from "react";
import { Lesson } from "./Lesson";
import { guitar } from "./guitarData";
import type { Lang } from "./data";
import "./guitar.css";

const strings = ["E", "A", "D", "G", "B", "E"];
const em = [
  { string: 5, fret: 2, finger: 2 },
  { string: 4, fret: 2, finger: 3 },
];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function Instrument({ step, time }: { step: number; time: number }) {
  const seated = step === 1,
    strum = step === 5;
  const beat = Math.min(3.999, time * 4);
  const labels: [string, number, number, number, number][] = [
    ["Bridge", 85, 125, 60, 38],
    ["Sound hole", 160, 115, 164, 35],
    ["Neck", 300, 117, 298, 45],
    ["Nut", 399, 115, 395, 50],
    ["Headstock", 460, 132, 471, 207],
    ["Tuners", 470, 95, 478, 35],
    ["Body", 130, 177, 175, 223],
  ];
  return (
    <svg
      className="instrument"
      viewBox="0 0 540 260"
      role="img"
      aria-label={
        seated
          ? "Front view of a right-handed player with the guitar on the right thigh and neck raised"
          : strum
            ? "Four downward strokes from string 6 to 1 over the sound hole"
            : "Acoustic guitar with labelled bridge, sound hole, body, neck, nut, headstock and tuning pegs"
      }
    >
      <defs>
        <linearGradient id="wood" x2=".2" y2="1">
          <stop stopColor="#ffdb86" />
          <stop offset="1" stopColor="#ed883c" />
        </linearGradient>
      </defs>
      {seated && (
        <g stroke="#4f305a" strokeWidth="3">
          <path
            d="M142 260V196Q136 161 152 119Q154 92 213 85L266 92Q302 98 309 151L283 233Z"
            fill="#aa89db"
          />
          <path
            d="M195 81V49Q182 5 225 5Q275 3 267 62L273 90Z"
            fill="#47294f"
          />
          <path d="M213 72V94Q231 115 244 94V70" fill="#e79361" />
          <path
            d="M204 44 Q217 44 231 25Q242 42 256 42L254 61 Q229 103 204 62Z"
            fill="#ffbc86"
          />
          <path
            d="M217 51v4m24-4v4m-17 10q6 5 12 0"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M116 265Q98 205 153 201L235 210Q336 185 328 265Z"
            fill="#699c88"
          />
          <path
            d="M280 132Q303 198 326 187L385 128"
            strokeWidth="26"
            stroke="#ffbc86"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      <g
        transform={
          seated
            ? "translate(63 77) rotate(-12 130 120) scale(.83)"
            : strum
              ? "translate(-6 -45) scale(1.36)"
              : "translate(4 2)"
        }
        stroke="#5a3441"
        strokeWidth="3"
        strokeLinejoin="round"
      >
        <path
          d="M28 126C28 54 88 40 130 69C161 90 169 64 199 72C255 88 255 163 199 182C169 192 159 165 130 184C85 212 28 192 28 126Z"
          fill="url(#wood)"
        />
        <circle cx="159" cy="126" r="31" fill="#ffe8ac" />
        <circle cx="159" cy="126" r="26" fill="#39213e" />
        <path d="M176 155Q195 148 200 132Q227 172 176 155" fill="#8d4541" />
        <rect x="76" y="99" width="17" height="54" rx="4" fill="#59344b" />
        <path d="M89 107V145" stroke="#fff0d1" />
        <path d="M198 108L400 114V138L198 144Z" fill="#754549" />
        {Array.from({ length: 14 }, (_, i) => (
          <path
            key={i}
            d={`M${400 - 360 * (1 - 2 ** (-(i + 1) / 12))} ${114 - i * 0.4}v${24 + i * 0.8}`}
            stroke="#efbb84"
            strokeWidth="2"
          />
        ))}
        <path d="M401 113L432 100H501L505 151H432L401 139Z" fill="#b95e37" />
        <path d="M400 112V140" stroke="#ffe6af" strokeWidth="6" />
        {strings.map((_, i) => {
          const sign = i < 3 ? -1 : 1,
            x = 439 + Math.min(i, 5 - i) * 24;
          return (
            <g key={i}>
              <path d={`M${x} ${126 + sign * 15}v${sign * 18}`} />
              <rect
                x={x - 6}
                y={122 + sign * 34}
                width="12"
                height="9"
                rx="3"
                fill="#ffe7bf"
              />
              <circle cx={x} cy={126 + sign * 15} r="4" fill="#fff4d1" />
              <path
                d={`M83 ${111 + i * 6} L401 ${117 + i * 3.6} L${x} ${126 + sign * 15}`}
                stroke="#fff6de"
                strokeWidth={1.9 - i * 0.18}
                fill="none"
              />
            </g>
          );
        })}
      </g>
      {step === 0 &&
        labels.map(([name, x, y, a, b], n) => (
          <g key={name} fill="#482751">
            <path
              d={`M${x} ${y} L${a} ${b + (b < 120 ? 6 : -16)}`}
              stroke="#633a79"
              strokeWidth="1.6"
            />
            <circle
              cx={x}
              cy={y}
              r={Math.floor(time * 7) === n ? 7 : 4}
              fill="#8b47d4"
            />
            <text textAnchor="middle" x={a} y={b}>
              {name}
            </text>
          </g>
        ))}
      {seated && (
        <g stroke="#61374a" strokeWidth="2" fill="#ffbc86">
          <path d="M154 106Q130 105 119 124Q112 134 129 143L189 168Q216 176 210 156L187 143L140 122Z" />
          <path d="M361 155Q350 137 359 126L365 106Q369 102 373 108L370 123L380 105Q386 101 386 109L382 124L392 110Q399 106 397 116L391 139L379 153Z" />
          <text x="356" y="218" fill="#452356" stroke="none">
            Front view
          </text>
        </g>
      )}
      {strum && (
        <g textAnchor="middle" fill="#533261">
          <path
            d="M211 79V175M193 157L211 176L229 157"
            stroke="#f8edc0"
            strokeWidth="5"
            fill="none"
          />
          <path
            transform={`translate(211 ${74 + 104 * clamp((beat % 1) * 1.65)})`}
            d="M-14 -6Q0 -15 14 -6L0 15Z"
            fill="#a778ee"
            stroke="#51298c"
            strokeWidth="3"
          />
          <text x="361" y="72">
            6 ↓ 1
          </text>
          {[1, 2, 3, 4].map((n) => (
            <g key={n}>
              <circle
                cx={308 + n * 43}
                cy="212"
                r="18"
                fill={n === Math.floor(beat) + 1 ? "#6637ae" : "#fffaf1"}
              />
              <text
                x={308 + n * 43}
                y="219"
                fill={n === Math.floor(beat) + 1 ? "white" : "#54316e"}
              >
                {n}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function Board({
  marks,
  choose,
  time = 1,
  focus = 0,
}: {
  marks: typeof em;
  choose?: (s: number, f: number) => void;
  time?: number;
  focus?: number;
}) {
  return (
    <div className="neck" aria-label="Chord diagram, thickest string at left">
      <div className="nut">
        <span>Nut</span>
        {strings.map((note, i) => (
          <div key={i} className={focus === 6 - i ? "lit" : ""}>
            {6 - i}·{note}
            <br />
            {marks.some((m) => m.string === 6 - i) ? "•" : "○"}
          </div>
        ))}
      </div>
      {[1, 2, 3].map((f) => (
        <div key={f} className="wire">
          <span>{f}</span>
          {strings.map((_, i) => {
            const s = 6 - i,
              mark = marks.find((m) => m.string === s && m.fret === f);
            const t = mark
              ? clamp((time - (mark.finger === 3 ? 0.46 : 0.04)) * 3)
              : 0;
            const content = (
              <>
                <i style={{ width: 3.3 - i * 0.44 }} />
                {mark && (
                  <b
                    style={{
                      opacity: t,
                      transform: `translateY(${(t - 1) * 28}px)`,
                    }}
                  >
                    {mark.finger || "●"}
                  </b>
                )}
              </>
            );
            return choose ? (
              <button
                key={i}
                aria-label={`String ${s}, fret ${f}`}
                aria-pressed={!!mark}
                onClick={() => choose(s, f)}
              >
                {content}
              </button>
            ) : (
              <div key={i}>{content}</div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
// Equal-tempered standard tuning, strings 6 to 1. Only individual notes
// or one isolated open-position Em voicing are played on demand.
const pitches = [40, 45, 50, 55, 59, 64];
function SoundExample({ step }: { step: number }) {
  const audio = useRef<AudioContext | null>(null);
  const [error, report] = useState(false);
  const [played, highlight] = useState("");
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  async function pluck(index?: number) {
    try {
      const ctx = (audio.current ??= new AudioContext());
      await ctx.resume();
      report(false);
      const start = ctx.currentTime + 0.015;
      pitches.forEach((midi, i) => {
        if (index !== undefined && index !== i) return;
        const fret =
          index === undefined
            ? (em.find((m) => m.string === 6 - i)?.fret ?? 0)
            : 0;
        const frequency = 440 * 2 ** ((midi + fret - 69) / 12);
        const at = start + (index === undefined ? i * 0.038 : 0);
        for (const harmonic of [1, 2, 3, 4]) {
          const osc = ctx.createOscillator(),
            gain = ctx.createGain();
          osc.frequency.value = frequency * harmonic;
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(
            (index === undefined ? 0.065 : 0.19) / harmonic,
            at + 0.005,
          );
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 2 / harmonic);
          osc.connect(gain).connect(ctx.destination);
          osc.start(at);
          osc.stop(at + 2 / harmonic + 0.01);
        }
      });
      highlight(index === undefined ? "Em" : String(6 - index));
    } catch {
      report(true);
    }
  }
  return (
    <div className="stringSounds">
      {step === 2 ? (
        strings.map((s, i) => (
          <button
            key={i}
            aria-label={"Hear string " + (6 - i)}
            className={played === String(6 - i) ? "lit" : ""}
            onClick={() => pluck(i)}
          >
            ♪ {6 - i} {s}
          </button>
        ))
      ) : (
        <button onClick={() => pluck()}>♫ Hear Em</button>
      )}
      <span>{error ? "Audio unavailable" : "Synthesized example"}</span>
    </div>
  );
}
function Visual({ step, time }: { step: number; time: number }) {
  const [selection, pick] = useState<{ string: number; fret: number } | null>(
    null,
  );
  if (step < 2 || step === 5)
    return (
      <>
        <Instrument step={step} time={time} />
        {step === 5 && <SoundExample step={step} />}
      </>
    );
  const marks = step === 4 ? em : step === 3 ? [{ ...em[0], finger: 0 }] : [];
  return (
    <>
      <div className="studio">
        <Board
          marks={marks}
          time={time}
          focus={step === 2 ? 6 - Math.min(5, Math.floor(time * 6)) : 0}
          choose={
            step === 2 ? undefined : (string, fret) => pick({ string, fret })
          }
        />
        <div className="guide">
          <strong>
            {step === 2 ? "6 → 1" : step === 3 ? "Fret 2" : "Em · 0 2 2 0 0 0"}
          </strong>
          <div>○ Open string</div>
          {step === 2 ? (
            <div>Low E → High E</div>
          ) : (
            <>
              <div>{step === 4 ? "2 Middle · 3 Ring" : "● Fingertip"}</div>
              <div role="status">
                {selection
                  ? `String ${selection.string} · Fret ${selection.fret} — ` +
                    (marks.some(
                      (m) =>
                        m.string === selection.string &&
                        m.fret === selection.fret,
                    )
                      ? "Correct!"
                      : "Find the marked position.")
                  : "Tap a marked position."}
              </div>
            </>
          )}
        </div>
      </div>
      {step !== 3 && <SoundExample step={step} />}
    </>
  );
}
function Practice({
  lang,
  pass,
  missed,
}: {
  lang: Lang;
  pass: () => void;
  missed: () => void;
}) {
  const [round, next] = useState(0),
    [wrong, miss] = useState(false);
  const g = guitar[lang].game;
  return (
    <div lang={lang}>
      <small>Practice · {round === 0 ? "Identify" : "Build Em"}</small>
      <div className="studio">
        <Board
          marks={round === 0 ? em : em.slice(0, round - 1)}
          choose={
            round === 1 || round === 2
              ? (s, f) => {
                  const target = em[round - 1];
                  if (s !== target.string || f !== target.fret) {
                    miss(true);
                    missed();
                    return;
                  }
                  miss(false);
                  next(round + 1);
                  if (round === 2) pass();
                }
              : undefined
          }
        />
        <div className="guide">
          <b>{g[[0, 2, 3, 5][round]]}</b>
          {round === 0 && (
            <div className="flex flex-wrap gap-2 my-3">
              {["Am", "Em", "D"].map((c) => (
                <button
                  className="control"
                  key={c}
                  onClick={() => {
                    miss(c !== "Em");
                    if (c !== "Em") missed();
                    if (c === "Em") next(1);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          <div role="status">
            {wrong
              ? g[round === 0 ? 1 : 4]
              : round > 0
                ? "✓ " + (round - 1) + " / 2"
                : ""}
          </div>
        </div>
      </div>
    </div>
  );
}
export function Guitar({
  lang,
  ...props
}: {
  lang: Lang;
  initial: number;
  finish: (score: number) => void;
  onStep: (n: number) => void;
}) {
  const c = guitar[lang];
  return (
    <Lesson
      {...props}
      lang={lang}
      course="guitar"
      subtitle="Acoustic guitar · Right-handed"
      title={c.title}
      steps={c.steps.map(([name, text, hint]) => ({ name, text, hint }))}
      Visual={Visual}
      Practice={Practice}
    />
  );
}
