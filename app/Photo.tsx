import { Lesson } from "./Lesson";
import type { Lang } from "./data";
import { photo } from "./photoData";

function Frame({ step, time }: { step: number; time: number }) {
  const x = step === 0 ? 180 : step === 1 ? 180 + 60 * time : 240,
    y = step === 0 ? 120 : step === 1 ? 120 - 40 * time : 80;
  return (
    <svg
      className="photo"
      viewBox="0 0 360 240"
      role="img"
      aria-label={
        step === 0
          ? "Flower beside a bright window"
          : step === 1
            ? "Flower on the upper right grid intersection"
            : "Focus brackets around the petals"
      }
    >
      <rect width="360" height="240" rx="15" fill="#fae1bc" />
      <path d="M0 188H360V240H0Z" fill="#e1aa79" />
      {step === 0 && (
        <>
          <rect x="12" y="14" width="100" height="150" fill="#fffef2" />
          <path d="M62 14V164M12 89H112" stroke="#d8bd91" strokeWidth="6" />
          <path d="M112 14L350 210H112" fill="white" opacity={time * 0.45} />
        </>
      )}
      <g transform={`translate(${x} ${y})`}>
        <ellipse
          cx={step === 0 ? 32 + time * 23 : 22}
          cy={216 - y}
          rx="54"
          ry="8"
          fill="#844e5b"
          opacity=".2"
        />
        <path
          d={`M0 0V${200 - y}M0 62Q-40 62 -48 30Q-5 36 0 62M0 49Q0 22 39 21Q22 49 0 49`}
          stroke="#356955"
          fill="#78a782"
          strokeWidth="4"
        />
        <path d={`M-22 ${168 - y}h44l-6 48h-32z`} fill="#936acb" />
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            rx="13"
            ry="23"
            cy="-20"
            transform={`rotate(${45 * i})`}
            fill="#ff8755"
            stroke="#c75039"
          />
        ))}
        <circle r="16" fill="#ffe58c" />
        {step === 2 && (
          <rect
            x="-48"
            y="-48"
            width="96"
            height="96"
            fill="none"
            stroke={time > 0.5 ? "#176e48" : "white"}
            strokeWidth="4"
            strokeDasharray="24 48 24 0"
          />
        )}
      </g>
      {step === 1 && (
        <path
          d="M120 0V240M240 0V240M0 80H360M0 160H360"
          stroke="#4b2755"
          strokeWidth="2"
          opacity=".8"
        />
      )}
    </svg>
  );
}
export function Photo({
  lang,
  ...props
}: {
  lang: Lang;
  initial: number;
  finish: (score: number) => void;
  onStep: (n: number) => void;
}) {
  const t = photo[lang];
  return (
    <Lesson
      {...props}
      lang={lang}
      course="photo"
      title={t[0]}
      subtitle="Phone photography"
      steps={[1, 4, 7].map((n) => ({
        name: t[n],
        text: t[n + 1],
        hint: t[n + 2],
      }))}
      Visual={Frame}
      choices={["A", "B"]}
      answer={1}
      question={t[10]}
      explanation={t[11]}
      exercise={
        <div className="flex gap-4">
          {[0, 1].map((n) => (
            <div key={n}>
              <Frame step={1} time={n} />
              <b>{n ? "B" : "A"}</b>
            </div>
          ))}
        </div>
      }
    />
  );
}
