import { lessons, type Lang } from "./data";
import { Lesson } from "./Lesson";

const copy = {
  "en-IN": [
    "Grip & tension",
    "Yarn over",
    "Pull through",
    "Pinch the knot with your left thumb and middle finger. Guide the working yarn over your index finger.",
    "Catch the strand from the ball in the groove of the hook. Leave the short tail alone.",
    "Turn the tip slightly down. Keep the knot steady as you draw the new loop through.",
    "How many loops stay on the hook after one chain?",
    "The original loop slips off. Only the new loop stays on the hook.",
  ],
  "te-IN": [
    "దారాన్ని పట్టుకోండి",
    "దారాన్ని చుట్టండి",
    "ఉచ్చు గుండా లాగండి",
    "ఎడమ బొటనవేలు, మధ్యవేలుతో ముడిని పట్టుకోండి. దారాన్ని చూపుడువేలిపై ఉంచండి.",
    "బంతి నుంచి వచ్చే దారాన్ని హుక్‌కి తగిలించండి. చిన్న చివరను వదిలేయండి.",
    "హుక్ కొనను కాస్త కిందికి తిప్పండి. ముడిని పట్టుకుని కొత్త ఉచ్చును బయటకు లాగండి.",
    "ఒక చైన్ వేసిన తర్వాత హుక్‌పై ఎన్ని ఉచ్చులు ఉంటాయి?",
    "పాత ఉచ్చు జారిపోతుంది. కొత్త ఉచ్చు ఒక్కటే మిగులుతుంది.",
  ],
  "hi-IN": [
    "धागा पकड़ें",
    "धागा लपेटें",
    "फंदे से खींचें",
    "बाएँ अँगूठे और मध्यमा से गाँठ पकड़ें। धागा तर्जनी पर रखें।",
    "गोले से आने वाले धागे को हुक में फँसाएँ। छोटे सिरे को छोड़ दें।",
    "हुक की नोक थोड़ी नीचे करें। गाँठ पकड़कर नया फंदा बाहर खींचें।",
    "एक चेन के बाद हुक पर कितने फंदे रहते हैं?",
    "पुराना फंदा उतर जाता है। सिर्फ नया फंदा बचता है।",
  ],
  "ta-IN": [
    "நூலைப் பிடியுங்கள்",
    "நூலைச் சுற்றுங்கள்",
    "இழுங்கள்",
    "இடது கட்டைவிரல் மற்றும் நடுவிரலால் முடிச்சைப் பிடியுங்கள். நூலை ஆள்காட்டி விரல் மேல் வையுங்கள்.",
    "பந்திலிருந்து வரும் நூலைக் கொக்கியில் மாட்டுங்கள். குறுகிய முனையை விடுங்கள்.",
    "கொக்கியின் முனையைச் சற்று கீழே திருப்புங்கள். முடிச்சைப் பிடித்து புதிய வளையத்தை இழுங்கள்.",
    "ஒரு சங்கிலித் தையலுக்குப் பிறகு ஊசியில் எத்தனை வளையங்கள் இருக்கும்?",
    "பழைய வளையம் கழன்றுவிடும். புதிய வளையம் மட்டும் இருக்கும்.",
  ],
};
function Diagram({ step, time }: { step: number; time: number }) {
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const wrap = step === 0 ? 0 : step === 1 ? clamp(time * 1.7) : 1;
  const pull = step === 2 ? clamp((time - 0.12) * 1.55) : 0;
  const shift = pull * 135;
  const x = 300 - 77 * wrap + shift;
  const y = 124 - 51 * wrap;
  const slip = clamp((pull - 0.5) * 2);
  const skin = { fill: "#efab79", stroke: "#8a4e46", strokeWidth: 2.5 };
  function yarn(d: string, c = "#783eb6") {
    return (
      <g fill="none" strokeLinecap="round">
        <path d={d} stroke={c} strokeWidth="10" />
        <path
          d={d}
          stroke="#fff"
          opacity=".38"
          strokeWidth="3"
          strokeDasharray="3 6"
        />
      </g>
    );
  }
  return (
    <svg
      className="diagram"
      viewBox="0 0 600 235"
      role="img"
      aria-label={
        [
          "Right hand holds the hook. Left index guides yarn and thumb pinches the knot.",
          "Working yarn crosses over the shaft just behind the hook tip.",
          "Hook moves right through the old loop, leaving one fresh loop.",
        ][step]
      }
    >
      <defs>
        <marker
          id="tip"
          markerWidth="6"
          markerHeight="6"
          refX="5"
          refY="3"
          orient="auto"
        >
          <path fill="#bc5823" d="M0 0L6 3 0 6Z" />
        </marker>
      </defs>
      <g {...skin}>
        <path d="M-10 234L54 124 115 42Q132 19 151 35Q168 47 152 69L111 133 263 129Q310 121 306 150L229 204 174 248H-10Z" />
        <path d="M44 204Q79 135 116 155L147 180Q165 205 138 216L96 192M20 221Q42 180 66 192L106 218Q117 238 100 245" />
      </g>
      {yarn("M12 161 Q64 145 114 53 Q128 25 149 42")}
      {yarn("M300 142Q347 173 321 197T344 244", "#ac73d7")}
      {yarn(`M300 141 Q265 ${66 + slip * 84} 301 ${70 + slip * 64}`, "#a36bcf")}
      {yarn(`M149 42 Q176 44 ${x} ${y} L${x} 100`)}
      <g transform={`translate(${shift} 0)`}>
        <path
          {...skin}
          d="M630 68L502 51Q466 41 439 59L394 85Q376 111 395 146Q411 170 431 144Q450 170 467 149L532 212 640 201Z"
        />
        <path
          fill="#f7bf62"
          stroke="#905226"
          strokeWidth="3"
          d="M514 82H238 Q217 81 213 74 Q211 65 201 73 Q180 91 208 99H514Z"
        />
        <rect x="348" y="76" width="220" height="31" rx="15" fill="#634391" />
        <path
          {...skin}
          d="M622 122Q557 74 511 86L405 86Q369 89 385 114Q393 127 459 129L507 177Q536 196 620 210"
        />
        <path
          d="M411 92Q378 90 394 111L416 113Q425 106 411 92"
          fill="#ffd2ae"
        />
      </g>
      {wrap > 0 && yarn(`M${x} ${y} Q${x - 8} 104 300 141`)}
      {yarn(
        `M301 ${70 + slip * 64} Q${338 - slip * 17} ${94 + slip * 82} 296 149L283 137L310 132`,
        "#a36bcf",
      )}
      {slip > 0 && (
        <g opacity={slip}>
          {yarn("M302 142 Q281 120 321 109 Q332 135 302 142", "#ac73d7")}
        </g>
      )}
      <path
        {...skin}
        d="M91 246Q144 178 221 158L273 139Q302 130 309 154Q315 177 269 190L219 224 198 252"
      />
      <path fill="#ffd2ae" d="M267 151Q299 133 301 159L276 172Z" />
      <path
        fill="none"
        stroke="#bc5823"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="7 7"
        markerEnd="url(#tip)"
        d={["M55 30Q64 47 98 51", "M273 53Q231 4 196 55", "M210 41H365"][step]}
      />
      {step === 0 && (
        <circle
          cx="299"
          cy="141"
          r={27 + time * 9}
          stroke="#bc5823"
          fill="none"
          strokeDasharray="4 5"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
export function Chain({
  lang,
  finish,
  initial,
  onStep,
}: {
  lang: Lang;
  finish: (score: number) => void;
  initial: number;
  onStep: (n: number) => void;
}) {
  const c = copy[lang];
  return (
    <Lesson
      {...{ lang, finish, initial, onStep }}
      title={lessons[lang][1]}
      subtitle="Crochet for beginners · Right-handed"
      steps={lessons[lang]
        .slice(2)
        .map((text, i) => ({ text, name: c[i], hint: c[i + 3] }))}
      Visual={Diagram}
      question={c[6]}
      explanation={c[7]}
      choices={["0", "1", "2"]}
      answer={1}
    />
  );
}
