import { useCopy } from "./copy";
import { contestant, type ModelKey } from "@/game/roster";

const ink = "#191b19";
const white = "#fffcf0";
const paints = {
  claude: "#ff7347",
  gpt: "#fffdf1",
  muse: "#91ceff",
  deepseek: "#6595ff",
  mistral: "#ffbc25",
  qwen: "#b299ff",
  glm: "#626577",
  gemini: "#63d7ab",
};

function shape(key: ModelKey) {
  switch (key) {
    case "claude":
      return (
        <path
          d={
            Array.from({ length: 12 }, (_, i) => {
              const point = (angle: number, r: number) =>
                [Math.cos(angle) * r, Math.sin(angle) * r].map(Math.round).join(" ");
              const a = (i * Math.PI) / 6;
              return `${i ? "L" : "M"}${point(a - 0.26, 78)} L${point(a - 0.12, 108)} Q${point(a, 127)} ${point(a + 0.12, 108)}`;
            }).join(" ") + "Z"
          }
        />
      );
    case "qwen":
      return (
        <>
          <path fill="#7752c2" d="M-112 0L-62-36 -55-99 0-68 55-99 62-36 112 0 62 36 55 99 0 68-55 99-62 36Z" />
          <path d="M0-120 Q32-64 99-60 Q69 0 99 60 Q35 57 0 115 Q-35 57-99 60 Q-69 0-99-60 Q-32-64 0-120Z" />
        </>
      );
    case "gemini":
      return (
        <path d="M-13-112 Q0-140 13-112 Q33-38 110-15 Q140 0 110 15 Q33 38 13 112 Q0 140-13 112 Q-33 38-110 15 Q-140 0-110-15 Q-33-38-13-112Z" />
      );
    case "gpt":
      return (
        <>
          <path d="M0-88C42-114 88-91 86-47C124-26 119 28 86 47C88 90 42 114 0 88C-42 114-88 90-86 47C-119 28-124-26-86-47C-88-91-42-114 0-88Z" />
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 60})`} fill="none" d="M0-88 Q21-81 37-62" />
          ))}
        </>
      );
    case "glm":
      return (
        <>
          <rect x="-89" y="-83" width="178" height="174" rx="35" />
          <path fill={white} d="M-81-67L-30-115H82L30-67Z" />
        </>
      );
    case "mistral":
      return (
        <>
          <path fill="#ffda40" d="M-92-95H-50V-62H50V-95H92V71H-92Z" />
          {["#ffaf1e", "#ff8828", "#ff592a", "#ec4030"].map((fill, i) => (
            <rect key={fill} x="-92" y={-59 + i * 35} width="184" height="35" fill={fill} strokeWidth="2.5" />
          ))}
        </>
      );
    case "deepseek":
      return (
        <>
          <path d="M-14-67 Q-10-113-55-120 Q-22-149 4-124 Q38-150 61-120 Q20-113 19-64Z" />
          <ellipse rx="105" ry="84" />
          <path fill="#daeaff" d="M-95 34Q0-8 95 34 C65 105-65 105-95 34Z" />
        </>
      );
    case "muse":
      return (
        <>
          <ellipse rx="102" ry="88" />
          <path fill="none" d="M0 0C-108-141-108 141 0 0S108 141 0 0" stroke="#2264ce" strokeWidth="20" />
        </>
      );
  }
}

function Face({ model, seat }: { model: ModelKey; seat: number }) {
  const look = [10, -9, 10, -11, -9][seat];
  return (
    <g fill={paints[model]}>
      {shape(model)}
      <g className="glance" style={{ animationDelay: `${-seat * 1.7}s` }}>
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * 23} -6)`}>
            <ellipse rx="23" ry="32" fill={white} />
            <ellipse cx={look} cy={seat === 1 ? -6 : 3} rx="10" ry="18" stroke="none" fill={ink} />
          </g>
        ))}
      </g>
      <path
        stroke={model === "glm" ? white : ink}
        strokeWidth="7"
        d={
          [
            "M-46-50l26 5 M16-44l25-13",
            "M-46-44q12-20 28-11 M13-53l26 11",
            "M-42-55l28 12 M14-43l28-11",
            "M-44-44l25-10 M14-53q17-13 29 4",
            "M-42-57l26 13 M16-46l26-4",
          ][seat]
        }
        fill="none"
      />
      <path
        stroke={model === "glm" ? white : ink}
        fill="none"
        d={
          ["M-12 39q19 7 28-7", "M-16 40q11-11 27-4", "M-16 36q20 16 39-4", "M-13 36h25", "M-17 33q12 11 25 6"][
            seat
          ]
        }
      />
    </g>
  );
}

function Portrait({ model }: { model: ModelKey }) {
  return (
    <svg
      viewBox="-130 -142 260 275"
      aria-hidden
      stroke={ink}
      strokeWidth="8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Face model={model} seat={2} />
    </svg>
  );
}

/** A model's portrait, or the masked human for `null`. */
export function PlayerIcon({ model }: { model: ModelKey | null }) {
  if (model) return <Portrait model={model} />;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="50" r="44" fill="#fff5db" stroke="#191b19" strokeWidth="4" />
      <path d="M10 35Q50 44 90 35C90 68 70 76 50 61C30 76 10 68 10 35Z" fill="#191b19" />
      <path d="M23 45Q39 45 43 56Q28 62 23 45M77 45Q61 45 57 56Q72 62 77 45" fill="white" />
      <path d="M42 73Q50 82 61 71" stroke="#191b19" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Hand({ side }: { side: number }) {
  return (
    <g transform={`scale(${side} 1)`} fill={white}>
      <path d="M66 114C95 106 75 78 52 83L34 89C21 94 25 105 33 105C19 110 24 121 32 121C25 130 33 139 55 131Q72 128 66 114Z" />
      <path d="M33 105l14-4M32 121l18-5" fill="none" strokeWidth="3" />
    </g>
  );
}

const seats = [
  [150, 191, 10],
  [374, 145, 5],
  [600, 126, -4],
  [826, 145, -6],
  [1050, 191, -11],
];
export function Lineup({ cast }: { cast: ModelKey[] }) {
  const t = useCopy();
  return (
    <svg
      className="lineup"
      viewBox="0 0 1200 370"
      role="img"
      aria-label={t.opponents(cast.map((key) => contestant(key).name).join(", "))}
      stroke={ink}
      strokeWidth="4.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {seats.map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <title>{contestant(cast[i]).name}</title>
          <path d="M-98 162 Q-99 56 0 53 Q99 56 98 162" fill={paints[cast[i]]} />
          <g transform={`rotate(${a})`}>
            <Face model={cast[i]} seat={i} />
          </g>
        </g>
      ))}
      <path d="M-1800 352H-80 Q600 146 1280 352H3000V400H-1800Z" fill="#14654f" />
      <path d="M-80 373 Q600 167 1280 373" stroke="#f8df98" strokeWidth="2" strokeDasharray="9 10" fill="none" />
      {seats.map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ellipse cx="0" cy="142" rx="90" ry="12" stroke="none" fill="#0c4638" />
          <g transform={`rotate(${-a} 0 105)`}>
            <rect x="-43" y="59" width="86" height="94" rx="8" fill={white} />
            <rect x="-36" y="66" width="72" height="80" rx="4" fill="#252846" stroke="none" />
            <path fill="#ffda56" stroke="none" d="M0 82 L6 99 21 106 6 112 0 130-6 112-21 106-6 99Z" />
            <Hand side={1} />
            <Hand side={-1} />
          </g>
        </g>
      ))}
      <path d="M60 86l-20-19m37 5-9-24M1120 83l15-30m1 42 27-16" strokeWidth="6" />
    </svg>
  );
}
