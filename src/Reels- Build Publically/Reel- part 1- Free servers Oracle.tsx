import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SafeGuide } from "../shared/safe-area";

/* ==================================================================== */
/*  REEL PART 1 v4 — timing locked to the voiceover                    */
/*  1080x1920 · 30fps · 2040 frames (68 s)                             */
/*                                                                     */
/*  Audio (free-oracle-part1.mp3, 67.79 s) is the source of truth.     */
/*  Every scene boundary, caption and animation cue below was derived  */
/*  from word timestamps of the audio, not from the old 46 s plan.     */
/*                                                                     */
/*  Scenes (global frames  |  audio time):                             */
/*    1     0– 178   0.0–5.9s    Hook                                  */
/*    2   178– 388   5.9–12.9s   Step 1 Free Oracle server (+2 CPU/12GB)*/
/*    3   388– 562  12.9–18.7s   Step 2 FastAPI                        */
/*    4   562– 822  18.7–27.4s   Step 3 Supabase                       */
/*    5   822–1062  27.4–35.4s   Step 4 MinIO                          */
/*    6  1062–1225  35.4–40.8s   Step 5 Firebase                       */
/*    7  1225–1417  40.8–47.2s   Step 6 App + website                  */
/*    8  1417–1654  47.2–55.1s   The bill                             */
/*    9  1654–1756  55.1–58.5s   Open source, less overhead            */
/*   10  1756–2040  58.5–68.0s   Recap + Part 2                        */
/*                                                                     */
/*  Root.tsx: durationInFrames={2040}                                  */
/* ==================================================================== */

export const config = {
  durationInFrames: 2040,
  fps: 30,
  width: 1080,
  height: 1920,
};

const FPS = 30;
const DEBUG_SAFE = false;
// Delete / verify before posting. "" hides the pill in the recap.
const APP_STATS = "4.2★ · 10K+ installs";

/* ------------------------------------------------------------------ */
/*  THEME                                                              */
/* ------------------------------------------------------------------ */
const C = {
  bg: "#F7F5F6",
  ink: "#1C1A1F",
  mute: "#9A9A9E",
  line: "rgba(28,26,31,0.08)",
  blue: "#2F6FE4",
  bluePale: "#DCE6FB",
  rust: "#B2563B",
  green: "#2FA36B",
  amber: "#E8A02F",
  violet: "#7A5AF8",
  teal: "#1AA6B7",
  paper: "#FBF8F1",
};
const SANS = `"Plus Jakarta Sans", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif`;
const SERIF = `"Instrument Serif", "Playfair Display", "Newsreader", Georgia, serif`;
const MONO = `"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace`;
const SHADOW =
  "0 34px 60px -24px rgba(28,26,31,.22), 0 10px 22px -8px rgba(28,26,31,.08), inset 0 1px 0 #fff";

type IconName =
  | "bolt" | "globe" | "database" | "search" | "chat" | "phone" | "flame" | "file"
  | "user" | "check" | "code" | "trend" | "server" | "cpu" | "memory" | "terminal"
  | "lock" | "cloud" | "shield" | "dollar" | "receipt" | "arrow" | "sparkle" | "star"
  | "layers" | "x" | "activity" | "box" | "key";

type Bill = {id: string; icon: IconName; label: string; sub: string; price: number; color: string};
const BILLS: Bill[] = [
  {id: "api", icon: "bolt", label: "Backend hosting", sub: "3 services", price: 70, color: C.blue},
  {id: "web", icon: "globe", label: "Website hosting", sub: "Managed host", price: 25, color: C.violet},
  {id: "db", icon: "database", label: "Managed database", sub: "Postgres + files", price: 25, color: C.green},
  {id: "search", icon: "search", label: "Stock search", sub: "Hosted search", price: 20, color: C.amber},
  {id: "support", icon: "chat", label: "Customer support", sub: "2 agents", price: 30, color: C.teal},
];
const MONTHLY = BILLS.reduce((s, b) => s + b.price, 0); // 170
const YEARLY = MONTHLY * 12; // 2196
const fmt = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

/* ------------------------------------------------------------------ */
/*  HELPERS                                                            */
/* ------------------------------------------------------------------ */
const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const prog = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
const lin = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
const bump = (f: number, a: number, len = 12) => Math.sin(Math.PI * lin(f, a, a + len));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const usePop = (delay = 0, damping = 13, stiffness = 170) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping, stiffness, mass: 0.7}});
};

type P = [number, number];
const bez = (t: number, a: P, b: P, c: P, d: P): P => {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
};
const pathD = (p: [P, P, P, P]) =>
  `M ${p[0][0]} ${p[0][1]} C ${p[1][0]} ${p[1][1]}, ${p[2][0]} ${p[2][1]}, ${p[3][0]} ${p[3][1]}`;

/* ------------------------------------------------------------------ */
/*  SVG ICONS                                                          */
/* ------------------------------------------------------------------ */
const ICONS: Record<IconName, React.ReactNode> = {
  bolt: <path d="M13 2 3 14h9l-1 8 10-12h-9z" />,
  globe: (<><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z" /></>),
  database: (<><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5" /><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3" /></>),
  search: (<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>),
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  phone: (<><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" /></>),
  flame: <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3 0 1.4 1 2.5 2.5 2.5z" />,
  file: (<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
  check: <path d="M20 6 9 17l-5-5" />,
  code: (<><path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" /></>),
  trend: (<><path d="M3 17l6-6 4 4 8-8" /><path d="M14 7h7v7" /></>),
  server: (<><rect x="2" y="3" width="20" height="7" rx="2" /><rect x="2" y="14" width="20" height="7" rx="2" /><path d="M6 6.5h.01M6 17.5h.01" /></>),
  cpu: (<><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" /><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" /></>),
  memory: (<><rect x="2" y="7" width="20" height="10" rx="2" /><path d="M6 11v2M10 11v2M14 11v2M18 11v2M6 17v3M10 17v3M14 17v3M18 17v3" /></>),
  terminal: (<><path d="m4 17 6-6-6-6" /><path d="M12 19h8" /></>),
  lock: (<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>),
  cloud: <path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z" />,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  dollar: (<><path d="M12 2v20" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>),
  receipt: (<><path d="M4 2v20l3-2 2 2 3-2 3 2 2-2 3 2V2l-3 2-2-2-3 2-3-2-2 2z" /><path d="M8 8h8M8 12h8" /></>),
  arrow: (<><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>),
  sparkle: <path d="M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z" />,
  star: <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />,
  layers: (<><path d="m12 2 10 5-10 5L2 7z" /><path d="m2 17 10 5 10-5" /><path d="m2 12 10 5 10-5" /></>),
  x: (<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>),
  activity: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  box: (<><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="M3 8l9 5 9-5" /><path d="M12 13v8" /></>),
  key: <path d="M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4" />,
};

const Icon: React.FC<{name: IconName; size?: number; color?: string; stroke?: number}> = ({
  name, size = 40, color = C.ink, stroke = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    {ICONS[name]}
  </svg>
);

/* ------------------------------------------------------------------ */
/*  UI ATOMS                                                           */
/* ------------------------------------------------------------------ */
const card = (extra?: React.CSSProperties): React.CSSProperties => ({
  background: "#fff",
  border: `1px solid ${C.line}`,
  borderRadius: 32,
  boxShadow: SHADOW,
  ...extra,
});

const Tile: React.FC<{name: IconName; color: string; size?: number}> = ({name, color, size = 72}) => (
  <div
    style={{
      width: size, height: size, borderRadius: size * 0.32, flexShrink: 0,
      background: `linear-gradient(160deg, ${color}2b, ${color}0d)`,
      border: `1.5px solid ${color}33`,
      boxShadow: "inset 0 1px 0 #fff",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}
  >
    <Icon name={name} size={size * 0.52} color={color} />
  </div>
);

const Mono: React.FC<{children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties}> = ({
  children, size = 20, color = C.mute, style,
}) => (
  <div style={{fontFamily: MONO, fontSize: size, color, letterSpacing: size * 0.14, fontWeight: 600, textTransform: "uppercase", ...style}}>
    {children}
  </div>
);

const Chip: React.FC<{
  children: React.ReactNode; color?: string; dark?: boolean; size?: number; style?: React.CSSProperties;
}> = ({children, color = C.ink, dark = false, size = 26, style}) => (
  <div
    style={{
      display: "inline-flex", alignItems: "center", gap: 10, whiteSpace: "nowrap",
      padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 999,
      background: dark ? C.ink : color + "18",
      border: dark ? "none" : `1.5px solid ${color}44`,
      color: dark ? "#fff" : color,
      fontFamily: SANS, fontWeight: 800, fontSize: size,
      boxShadow: dark ? "0 12px 24px -8px rgba(28,26,31,.4)" : "none",
      ...style,
    }}
  >
    {children}
  </div>
);

const Cursor: React.FC<{x: number; y: number; click?: number; opacity?: number}> = ({x, y, click = 0, opacity = 1}) => (
  <div style={{position: "absolute", left: x, top: y, opacity, zIndex: 60, pointerEvents: "none"}}>
    {click > 0 && click < 1 && (
      <div
        style={{
          position: "absolute", left: -32, top: -32, width: 64, height: 64, borderRadius: "50%",
          border: `3px solid ${C.blue}`, opacity: 1 - click, transform: `scale(${0.3 + click})`,
        }}
      />
    )}
    <svg width={44} height={44} viewBox="0 0 24 24" style={{filter: "drop-shadow(0 6px 8px rgba(0,0,0,.25))", transform: `scale(${1 - bump(click * 10, 0, 10) * 0.12})`}}>
      <path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z" fill={C.ink} stroke="#fff" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  </div>
);

/** `at` = local frame it starts existing. Before that it is not rendered at all. */
const Sparkle: React.FC<{x: number; y: number; s?: number; d?: number; color?: string; at?: number}> = ({
  x, y, s = 26, d = 0, color = C.amber, at = 0,
}) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const t = 0.5 + 0.5 * Math.sin((f + d) / 9);
  const k = lin(f, at, at + 10);
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" style={{position: "absolute", left: x, top: y, opacity: (0.25 + 0.75 * t) * k, transform: `scale(${0.6 + 0.5 * t}) rotate(${t * 20}deg)`}}>
      <path d="M12 0c.6 6.5 5.5 11.4 12 12-6.5.6-11.4 5.5-12 12-.6-6.5-5.5-11.4-12-12 6.5-.6 11.4-5.5 12-12z" fill={color} />
    </svg>
  );
};

const Ring: React.FC<{cx: number; cy: number; start: number; color?: string; max?: number; w?: number; h?: number}> = ({
  cx, cy, start, color = C.blue, max = 1.6, w = 300, h = 300,
}) => {
  const f = useCurrentFrame();
  const t = lin(f, start, start + 26);
  if (t <= 0 || t >= 1) return null;
  return (
    <div
      style={{
        position: "absolute", left: cx - w / 2, top: cy - h / 2, width: w, height: h, borderRadius: "50%",
        border: `3px solid ${color}`, opacity: (1 - t) * 0.8, transform: `scale(${0.4 + t * max})`,
      }}
    />
  );
};

/* ---- Soft-3D server unit ---- */
const ServerUnit: React.FC<{w?: number; h?: number; led?: string}> = ({w = 520, h = 380, led = C.green}) => {
  const f = useCurrentFrame();
  const pad = 26, gap = 16;
  const bay = (h - pad * 2 - gap * 2) / 3;
  return (
    <div
      style={{
        ...card({borderRadius: 40}), width: w, height: h, padding: pad, boxSizing: "border-box",
        display: "flex", flexDirection: "column", gap,
        background: "linear-gradient(180deg, #ffffff, #F3F1F4)",
      }}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            height: bay, borderRadius: 20, background: "#EEECF0", border: `1px solid ${C.line}`,
            boxShadow: "inset 0 2px 6px rgba(28,26,31,.08)", display: "flex", alignItems: "center", padding: "0 24px", gap: 12,
          }}
        >
          {[0, 1, 2].map((j) => (
            <div
              key={j}
              style={{
                width: 14, height: 14, borderRadius: 7, background: led, boxShadow: `0 0 12px ${led}`,
                opacity: 0.35 + 0.65 * Math.abs(Math.sin((f + i * 13 + j * 7) / 8)),
              }}
            />
          ))}
          <div style={{flex: 1}} />
          {[0, 1, 2, 3, 4].map((k) => (
            <div key={k} style={{width: 6, height: bay * 0.42, borderRadius: 3, background: "rgba(28,26,31,.14)"}} />
          ))}
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  BACKGROUND                                                         */
/* ------------------------------------------------------------------ */
const Background: React.FC = () => {
  const f = useCurrentFrame();
  const drift = (f * 0.35) % 96;
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <AbsoluteFill
        style={{
          backgroundImage: "linear-gradient(rgba(28,26,31,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(28,26,31,.045) 1px, transparent 1px)",
          backgroundSize: "96px 96px", backgroundPosition: `0 ${drift}px`,
          maskImage: "radial-gradient(ellipse at 50% 45%, #000 25%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 45%, #000 25%, transparent 78%)",
        }}
      />
      <div style={{position: "absolute", width: 900, height: 900, borderRadius: "50%", left: -380, top: 1000 + Math.sin(f / 50) * 50, background: "radial-gradient(#F4E7DF, transparent 68%)"}} />
      <div style={{position: "absolute", width: 900, height: 900, borderRadius: "50%", right: -400, top: 60 + Math.cos(f / 60) * 50, background: "radial-gradient(#F3E6EC, transparent 68%)"}} />
      <div style={{position: "absolute", width: 700, height: 700, borderRadius: "50%", left: 200, top: 700, background: "radial-gradient(rgba(220,230,251,.55), transparent 70%)", transform: `translateX(${Math.sin(f / 70) * 60}px)`}} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  STEP TRACKER HUD — visible during steps 1–6 (frames 178–1417)      */
/* ------------------------------------------------------------------ */
const STEPS: {icon: IconName; at: number; name: string}[] = [
  {icon: "server", at: 178, name: "Free server"},
  {icon: "bolt", at: 388, name: "FastAPI"},
  {icon: "database", at: 562, name: "Supabase"},
  {icon: "box", at: 822, name: "MinIO"},
  {icon: "key", at: 1062, name: "Firebase"},
  {icon: "phone", at: 1225, name: "App + web"},
];

const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const vis = prog(f, 178, 200) * (1 - lin(f, 1405, 1420));
  if (vis <= 0.001) return null;
  const idx = Math.max(0, STEPS.filter((s) => f >= s.at).length - 1);
  const cur = STEPS[idx];
  return (
    <div
      style={{
        position: "absolute", left: 60, top: 1440, width: 960, height: 124, ...card({borderRadius: 40}),
        opacity: vis, transform: `translateY(${(1 - vis) * 60}px)`,
        display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 34px", boxSizing: "border-box",
      }}
    >
      <div>
        <Mono size={18} color={C.mute}>Step {idx + 1} / 6</Mono>
        <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 42, color: C.ink, letterSpacing: -1.5, marginTop: 4}}>{cur.name}</div>
      </div>
      <div style={{display: "flex", gap: 14}}>
        {STEPS.map((s, i) => {
          const done = f >= s.at;
          const active = i === idx;
          const pop = 1 + (done ? bump(f, s.at, 14) * 0.18 : 0);
          return (
            <div
              key={i}
              style={{
                width: 64, height: 64, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center",
                background: active ? C.ink : done ? C.blue + "1c" : "rgba(28,26,31,.05)",
                border: `1.5px solid ${active ? C.ink : done ? C.blue + "66" : "transparent"}`,
                transform: `scale(${pop})`,
              }}
            >
              <Icon name={s.icon} size={30} color={active ? "#fff" : done ? C.blue : "#B8B6BC"} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  CAPTIONS — timestamps are AUDIO SECONDS (a = speech start,         */
/*  b = speech end), measured from free-oracle-part1.mp3.             */
/*  Words highlight across the real spoken span, weighted by length.   */
/*  Wrap a word in *asterisks* for the serif accent.                   */
/* ------------------------------------------------------------------ */
type Seg = {a: number; b: number; text: string};
const SCRIPT: Seg[] = [
  // Hook
  {a: 0.03, b: 3.33, text: "Hosting my app can cost over *$2,000* a year."},
  {a: 3.64, b: 5.54, text: "I pay *zero*. Here's how."},
  // Step 1
  {a: 5.92, b: 8.67, text: "Step one: one *free* server from Oracle."},
  {a: 8.86, b: 11.32, text: "2 CPUs, 12 GB of RAM."},
  {a: 11.55, b: 12.57, text: "*$0*."},
  // Step 2
  {a: 12.93, b: 16.32, text: "Step two: *FastAPI* is the brain of my app."},
  {a: 16.49, b: 18.37, text: "It runs all my backend services."},
  // Step 3
  {a: 18.75, b: 21.81, text: "Step three: a *database* is where data lives."},
  {a: 21.97, b: 25.33, text: "Users, orders, prices, in *Supabase* tables."},
  {a: 25.52, b: 27.03, text: "Self-hosted. Free."},
  // Step 4
  {a: 27.39, b: 30.81, text: "Step four: photos and PDFs need a *file* store."},
  {a: 30.99, b: 33.73, text: "*MinIO* does that, just like Amazon S3."},
  {a: 33.89, b: 34.89, text: "On my own server."},
  // Step 5
  {a: 35.39, b: 38.03, text: "Step five: *Firebase* handles login."},
  {a: 38.2, b: 40.82, text: "Sign in once, the server knows it's you."},
  // Step 6
  {a: 40.83, b: 43.98, text: "Step six: my app and website share it all."},
  {a: 43.99, b: 47.21, text: "Same data. Same server. *Live* prices."},
  // Bill
  {a: 47.22, b: 50.78, text: "Paid separately, this costs *$170* a month."},
  {a: 50.79, b: 52.85, text: "That's over *$2,000* a year."},
  {a: 53.12, b: 54.94, text: "My server? *$0*."},
  // Open source
  {a: 55.12, b: 57.33, text: "Search and support? *Open source* too."},
  {a: 57.34, b: 58.52, text: "*Less* overhead."},
  // Recap
  {a: 58.53, b: 59.44, text: "Quick recap."},
  {a: 59.45, b: 64.2, text: "Free server, FastAPI, Supabase, MinIO, Firebase."},
  {a: 64.35, b: 67.77, text: "One setup. *$0*. Part two is next."},
];

const SEGS = SCRIPT.map((s, i) => {
  const from = Math.round(s.a * FPS);
  const end = Math.round(s.b * FPS);
  const nxt = SCRIPT[i + 1] ? Math.round(SCRIPT[i + 1].a * FPS) : end + 30;
  return {from, end, to: Math.max(end + 1, Math.min(end + 8, nxt)), text: s.text};
});

const ScriptSeg: React.FC<{s: (typeof SEGS)[number]}> = ({s}) => {
  const f = useCurrentFrame();
  if (f < s.from || f >= s.to) return null;
  const toks = s.text.split(" ").map((raw) => ({t: raw.replace(/\*/g, ""), acc: raw.includes("*")}));
  const wts = toks.map((k) => k.t.length + 2 + (/[.,?!:]$/.test(k.t) ? 2 : 0));
  const total = wts.reduce((a, b) => a + b, 0);
  const startOf = (i: number) => s.from + (wts.slice(0, i).reduce((a, b) => a + b, 0) / total) * (s.end - s.from);
  let active = -1;
  toks.forEach((_, i) => {
    if (f >= startOf(i)) active = i;
  });
  const inn = lin(f, s.from, s.from + 5);
  const out = lin(f, s.to - 4, s.to);
  const blur = (1 - inn) * 8 + out * 8;
  return (
    <div
      style={{
        position: "absolute", left: 60, top: 250, width: 960, height: 210, display: "flex", justifyContent: "center",
        opacity: inn * (1 - out), filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        transform: `translateY(${(1 - inn) * 14}px)`,
      }}
    >
      <div
        style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center", alignContent: "flex-start", rowGap: 6, columnGap: 2,
          fontFamily: SANS, fontWeight: 800, fontSize: 60, letterSpacing: -2, lineHeight: 1.12,
        }}
      >
        {toks.map((w, i) => {
          const isActive = i === active;
          const spoken = i < active;
          const st: React.CSSProperties = {
            display: "inline-block", padding: "2px 14px", borderRadius: 16, border: "2.5px solid transparent",
            color: C.ink, opacity: isActive || spoken ? 1 : 0.22,
            background: isActive ? C.bluePale : "transparent",
            borderColor: isActive ? C.blue : "transparent",
            transform: `scale(${isActive ? 1.05 : 1})`,
          };
          if (w.acc) {
            Object.assign(st, {fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, color: C.rust, fontSize: 60 * 1.14, letterSpacing: -1});
          }
          return (
            <span key={i} style={st}>
              {w.t}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const ScriptCaptions: React.FC = () => (
  <>
    {SEGS.map((s, i) => (
      <ScriptSeg key={i} s={s} />
    ))}
  </>
);

/* ---- Scene shell: 960x940 hero stage under the captions ---- */
const Shell: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const f = useCurrentFrame();
  const push = 1 + 0.03 * (f / dur);
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: 60, top: 470, width: 960, height: 940, transform: `scale(${push})`, transformOrigin: "50% 40%", fontFamily: SANS}}>
        {children}
        {DEBUG_SAFE && <div style={{position: "absolute", inset: 0, border: "3px dashed #ff00aa"}} />}
      </div>
    </AbsoluteFill>
  );
};

/** Blur-through transition wrapper (outer sequence = lead + dur). */
const Fader: React.FC<{lead: number; dur: number; fadeOut: boolean; children: React.ReactNode}> = ({lead, dur, fadeOut, children}) => {
  const f = useCurrentFrame();
  const inn = lead ? lin(f, 0, lead) : 1;
  const out = fadeOut ? lin(f, lead + dur - 6, lead + dur) : 0;
  const blur = (1 - inn) * 12 + out * 12;
  return (
    <AbsoluteFill style={{opacity: inn * (1 - out), filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>{children}</AbsoluteFill>
  );
};

/* ================================================================== */
/*  All scene-local frames below are relative to that scene's start.   */
/*  (audio second -> local frame = sec*30 - sceneStartFrame)           */
/* ================================================================== */

/* ------------------------------------------------------------------ */
/*  SCENE 1 — HOOK (global 0–178)                                      */
/*  "...over $2,000 a year" 1.1–3.3s · "I pay zero" 3.6–4.7s ·         */
/*  "Here's how" 4.96–5.54s                                            */
/* ------------------------------------------------------------------ */
const ROAD: {icon: IconName; color: string}[] = [
  {icon: "server", color: C.blue},
  {icon: "bolt", color: C.green},
  {icon: "database", color: C.teal},
  {icon: "box", color: C.violet},
  {icon: "key", color: C.amber},
  {icon: "phone", color: C.blue},
];
const CONFETTI = Array.from({length: 34}).map((_, i) => {
  const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1;
  const r2 = (Math.sin(i * 78.233) * 12345.6789) % 1;
  return {
    ang: i * 2.399 + Math.abs(r1),
    dist: 260 + Math.abs(r2) * 360,
    size: 12 + (i % 4) * 5,
    rot: (i % 2 ? 1 : -1) * (200 + Math.abs(r1) * 400),
    color: [C.green, C.amber, C.blue, C.violet, C.teal, C.rust][i % 6],
    round: i % 3 === 0,
  };
});

const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const kick = usePop(0, 12, 200);
  const t = prog(f, 14, 80); // counter climbs while "two thousand dollars a year"
  const val = 2000 * t;
  const shake = f < 104 ? Math.sin(f * 2.3) * 5 * t : 0;
  const strike = prog(f, 100, 112); // slash lands at the pause before "I pay"
  const out = lin(f, 104, 120);
  const zero = usePop(120, 7, 260); // "zero" — slams in
  const glow = prog(f, 120, 140);
  const hit = bump(f, 120, 14); // impact
  const quake = f >= 120 && f < 136 ? Math.sin(f * 3.1) * 9 * (1 - lin(f, 120, 136)) : 0;
  const cf = lin(f, 122, 166);
  const cfE = 1 - Math.pow(1 - cf, 3);
  const how = usePop(146, 10, 220); // "here's how"
  const road = prog(f, 150, 172);
  return (
    <Shell dur={178}>
      <div style={{position: "absolute", inset: 0, transform: `translate(${quake}px, ${quake * 0.6}px)`}}>
        {/* kicker */}
        <div style={{position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "center", transform: `scale(${kick})`, opacity: Math.min(1, kick * 2) * (1 - out)}}>
          <Chip color={C.ink} size={24}>
            <Icon name="receipt" size={26} color={C.ink} /> What hosting one app can cost
          </Chip>
        </div>
        {/* big number: ticks up, then slashed */}
        <div style={{position: "absolute", left: 0, right: 0, top: 60, height: 190, textAlign: "center", opacity: (1 - out) * lin(f, 14, 22), transform: `translateX(${shake}px) scale(${1 + t * 0.05 + out * 0.25}) rotate(${out * -4}deg)`}}>
          <span style={{fontSize: 170, fontWeight: 900, color: C.ink, letterSpacing: -7}}>{fmt(val)}{t >= 1 ? "+" : ""}</span>
          <span style={{fontFamily: MONO, fontSize: 40, color: C.mute, marginLeft: 8}}>/yr</span>
        </div>
        <div style={{position: "absolute", left: 130, top: 150, width: 700, height: 14, borderRadius: 7, background: C.ink, transformOrigin: "0% 50%", transform: `rotate(-3deg) scaleX(${strike})`, opacity: 1 - out}} />
        {/* the bill rows: each gets slashed, then thrown off-screen */}
        {BILLS.map((b, i) => {
          const p = prog(f, 18 + i * 9, 30 + i * 9);
          const sl = prog(f, 102 + i * 3, 110 + i * 3);
          const ex = prog(f, 110 + i * 3, 124 + i * 3);
          const dir = i % 2 ? 1 : -1;
          return (
            <div
              key={b.id}
              style={{
                position: "absolute", left: 60, top: 290 + i * 96, width: 840, height: 84, ...card({borderRadius: 26}),
                display: "flex", alignItems: "center", gap: 18, padding: "0 24px", boxSizing: "border-box",
                transform: `translateX(${(1 - p) * -700 + ex * dir * 1000}px) rotate(${ex * dir * 14}deg)`,
                opacity: p * (1 - ex),
              }}
            >
              <Tile name={b.icon} color={b.color} size={56} />
              <div style={{flex: 1, fontSize: 34, fontWeight: 900, color: C.ink, letterSpacing: -0.5}}>{b.label}</div>
              <div style={{fontSize: 38, fontWeight: 900, color: C.ink}}>
                ${b.price}
                <span style={{fontFamily: MONO, fontSize: 20, color: C.mute}}>/mo</span>
              </div>
              <div style={{position: "absolute", left: 16, top: 40, width: 808, height: 6, borderRadius: 3, background: C.rust, transformOrigin: "0% 50%", transform: `scaleX(${sl})`}} />
            </div>
          );
        })}

        {/* ---- the answer: $0 slams in, glow + shockwaves + confetti ---- */}
        <div style={{position: "absolute", left: 80, top: 20, width: 800, height: 560, borderRadius: "50%", background: `radial-gradient(${C.green}55, transparent 68%)`, opacity: glow * (0.7 + hit * 0.3), transform: `scale(${0.6 + glow * 0.5})`}} />
        <Ring cx={480} cy={300} start={120} color={C.green} w={420} h={420} max={2.4} />
        <Ring cx={480} cy={300} start={127} color={C.amber} w={420} h={420} max={2.0} />
        <Ring cx={480} cy={300} start={134} color={C.blue} w={420} h={420} max={1.6} />
        <div style={{position: "absolute", left: 0, right: 0, top: 120, height: 320, textAlign: "center", lineHeight: 1, transform: `scale(${0.25 + 0.75 * Math.min(zero, 1.15)}) rotate(${(1 - Math.min(zero, 1)) * -8}deg)`, opacity: Math.min(1, zero * 3)}}>
          <span style={{fontSize: 330, fontWeight: 900, color: C.green, letterSpacing: -14, textShadow: `0 24px 50px ${C.green}55`}}>$0</span>
        </div>
        <div style={{position: "absolute", left: 0, right: 0, top: 410, textAlign: "center", transform: `translateY(${(1 - Math.min(prog(f, 128, 142), 1)) * 30}px)`, opacity: prog(f, 128, 142)}}>
          <span style={{fontFamily: SERIF, fontStyle: "italic", fontSize: 110, color: C.rust}}>per year</span>
        </div>
        {f >= 122 && f < 168 &&
          CONFETTI.map((c, i) => (
            <div
              key={i}
              style={{
                position: "absolute", left: 480 + Math.cos(c.ang) * c.dist * cfE - c.size / 2,
                top: 280 + Math.sin(c.ang) * c.dist * 0.8 * cfE + 380 * cf * cf - c.size / 2,
                width: c.size, height: c.round ? c.size : c.size * 0.5, borderRadius: c.round ? c.size : 3,
                background: c.color, transform: `rotate(${c.rot * cf}deg)`, opacity: 1 - cf * cf,
              }}
            />
          ))}

        {/* "Here's how" + roadmap of the six steps */}
        <div style={{position: "absolute", left: 0, right: 0, top: 560, display: "flex", justifyContent: "center", transform: `scale(${how})`, opacity: Math.min(1, how * 2)}}>
          <Chip dark size={40} style={{padding: "18px 44px"}}>
            Here's how <Icon name="arrow" size={40} color="#fff" stroke={2.8} />
          </Chip>
        </div>
        <div style={{position: "absolute", left: 60, right: 60, top: 735, height: 6, borderRadius: 3, background: C.line, opacity: road}} />
        <div style={{position: "absolute", left: 60, top: 735, width: 840 * road, height: 6, borderRadius: 3, background: `linear-gradient(90deg, ${C.blue}, ${C.violet})`}} />
        {ROAD.map((r, i) => {
          const p = usePop(150 + i * 4, 10, 240);
          return (
            <div key={i} style={{position: "absolute", left: 60 + i * 144, top: 690, transform: `scale(${p}) translateY(${(1 - Math.min(p, 1)) * 30}px)`, opacity: Math.min(1, p * 2)}}>
              <div style={{...card({borderRadius: 30}), width: 100, height: 100, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box"}}>
                <Tile name={r.icon} color={r.color} size={72} />
              </div>
            </div>
          );
        })}
      </div>
      <Sparkle x={90} y={70} d={0} color={C.green} at={122} />
      <Sparkle x={850} y={40} d={9} color={C.amber} s={32} at={126} />
      <Sparkle x={60} y={600} d={5} color={C.blue} at={140} />
      <Sparkle x={880} y={560} d={12} color={C.violet} s={30} at={146} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 2 — Free server (global 178–388, dur 210)                    */
/*  "Step one" 0–25 · "one free server" 29–45 · "from Oracle" 59–75    */
/*  "2 CPUs" 88–106 · "12 GB of RAM" 122–164 · "$0" 169–200            */
/*                                                                     */
/*  Fixes: nothing is on screen before it's spoken (sparkles + FREE    */
/*  sticker used to sit there early); dashed links now draw properly;  */
/*  CPU / RAM cards land on their words instead of ~3 s early.         */
/* ------------------------------------------------------------------ */
const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const drop = usePop(26, 9, 120); // "one free server"
  const landed = 40;
  const shadow = lin(f, 26, landed);
  const free = usePop(38, 8, 230); // "free"
  const oracle = usePop(62, 12, 200); // "from Oracle"
  const b1 = usePop(86, 12, 190); // "2 CPUs"
  const b2 = usePop(120, 12, 190); // "12 GB of RAM"
  const zero = usePop(168, 11, 190); // "$0"
  const links = prog(f, 84, 98);
  const links2 = prog(f, 118, 132);
  return (
    <Shell dur={210}>
      <div style={{position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "center", transform: `scale(${oracle})`, opacity: Math.min(1, oracle * 2)}}>
        <div style={{...card({borderRadius: 999}), display: "flex", alignItems: "center", gap: 14, padding: "12px 28px 12px 18px"}}>
          <div style={{width: 44, height: 44, borderRadius: 22, background: "#FFF1E0", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <div style={{width: 28, height: 18, borderRadius: 10, border: `5px solid ${C.amber}`}} />
          </div>
          <Mono size={22} color={C.ink}>Oracle Cloud</Mono>
          <Chip color={C.green} size={20}>Always Free</Chip>
        </div>
      </div>
      <div style={{position: "absolute", left: 250, top: 488, width: 460, height: 36, borderRadius: "50%", background: "rgba(28,26,31,.22)", filter: "blur(18px)", opacity: shadow, transform: `scaleX(${0.6 + 0.4 * shadow})`}} />
      {drop > 0.001 && (
        <div style={{position: "absolute", left: 220, top: 110, transform: `translateY(${(1 - Math.min(drop, 1.1)) * -760}px)`}}>
          <ServerUnit w={520} h={380} />
        </div>
      )}
      <Ring cx={480} cy={500} start={landed} color={C.blue} w={560} h={110} max={1.5} />
      <div
        style={{
          position: "absolute", left: 640, top: 96, background: C.green, color: "#fff", fontWeight: 900, fontSize: 46,
          letterSpacing: 2, padding: "10px 30px", borderRadius: 18, border: "4px solid #fff", boxShadow: "0 20px 40px -10px rgba(47,163,107,.6)",
          transform: `rotate(${10 + (1 - Math.min(free, 1)) * 30}deg) scale(${0.4 + 0.6 * Math.min(free, 1.1)})`, opacity: Math.min(1, free * 3), zIndex: 5,
        }}
      >
        FREE
      </div>
      {/* connector lines: draw on from the server to each spec card */}
      <svg width={960} height={940} style={{position: "absolute", left: 0, top: 0}}>
        {links > 0 && (
          <path d="M 300 490 C 300 540, 240 540, 230 575" stroke={C.blue} strokeWidth={4} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - links} />
        )}
        {links2 > 0 && (
          <path d="M 660 490 C 660 540, 720 540, 730 575" stroke={C.violet} strokeWidth={4} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - links2} />
        )}
      </svg>
      <div style={{position: "absolute", left: 40, top: 570, width: 400, height: 150, ...card(), display: "flex", alignItems: "center", gap: 20, padding: "0 26px", transform: `translateX(${(1 - Math.min(b1, 1)) * -500}px)`, opacity: Math.min(1, b1 * 2)}}>
        <Tile name="cpu" color={C.blue} size={84} />
        <div>
          <div style={{fontSize: 64, fontWeight: 900, color: C.ink, lineHeight: 1, letterSpacing: -2}}>2</div>
          <Mono size={20} color={C.blue}>CPUs</Mono>
          <div style={{display: "flex", gap: 8, marginTop: 10}}>
            {[0, 1].map((k) => (
              <div key={k} style={{width: 34, height: 12, borderRadius: 6, background: C.blue, opacity: lin(f, 94 + k * 8, 102 + k * 8)}} />
            ))}
          </div>
        </div>
      </div>
      <div style={{position: "absolute", left: 520, top: 570, width: 400, height: 150, ...card(), display: "flex", alignItems: "center", gap: 20, padding: "0 26px", transform: `translateX(${(1 - Math.min(b2, 1)) * 500}px)`, opacity: Math.min(1, b2 * 2)}}>
        <Tile name="memory" color={C.violet} size={84} />
        <div>
          <div style={{fontSize: 56, fontWeight: 900, color: C.ink, lineHeight: 1, letterSpacing: -2}}>
            12<span style={{fontSize: 30, letterSpacing: 0}}> GB</span>
          </div>
          <Mono size={20} color={C.violet}>RAM</Mono>
          <div style={{display: "flex", gap: 3, marginTop: 10}}>
            {/* 12 blocks fill one by one across "twelve gigabytes of RAM" */}
            {Array.from({length: 12}).map((_, k) => (
              <div key={k} style={{width: 11, height: 12, borderRadius: 3, background: C.violet, opacity: lin(f, 130 + k * 3, 134 + k * 3)}} />
            ))}
          </div>
        </div>
      </div>
      <div style={{position: "absolute", left: 0, right: 0, top: 750, textAlign: "center", transform: `scale(${0.6 + 0.4 * Math.min(zero, 1.05)})`, opacity: Math.min(1, zero * 2)}}>
        <span style={{fontSize: 170, fontWeight: 900, color: C.ink, letterSpacing: -8}}>$0</span>
        <span style={{fontFamily: SERIF, fontStyle: "italic", fontSize: 76, color: C.rust, marginLeft: 16}}>/month</span>
      </div>
      <Sparkle x={70} y={130} d={0} at={44} />
      <Sparkle x={860} y={330} d={10} color={C.blue} s={30} at={90} />
      <Sparkle x={110} y={470} d={20} color={C.violet} s={22} at={124} />
      <Sparkle x={820} y={760} d={5} at={172} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 3 — FastAPI (global 388–562, dur 174)                        */
/*  "Step two" 0–30 · "FastAPI" 38–66 · "brain of my app" 68–102       */
/*  "It runs all my backend services" 107–163                          */
/* ------------------------------------------------------------------ */
const SERVICES = [
  {name: "Auth service", ep: "POST /auth/login", ms: "42 ms", c: C.blue},
  {name: "Orders service", ep: "POST /orders", ms: "37 ms", c: C.violet},
  {name: "Market data service", ep: "GET /market/quotes", ms: "29 ms", c: C.amber},
];

const S3Card: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame();
  const p = usePop(54 + i * 9, 12, 180);
  const at = 140 + i * 9; // checks land on "backend services"
  const b = bump(f, at, 12);
  const ok = usePop(at + 2, 10, 240);
  const s = SERVICES[i];
  return (
    <div
      style={{
        position: "absolute", left: 40, top: 70 + i * 170, width: 620, height: 148, ...card({borderRadius: 28}),
        border: `2px solid ${b > 0.05 ? C.green : C.line}`,
        boxShadow: b > 0.05 ? `0 0 ${20 + b * 50}px ${C.green}55, ${SHADOW}` : SHADOW,
        transform: `translateY(${(1 - p) * -520}px) scale(${1 + b * 0.04})`, opacity: Math.min(1, p * 2),
        display: "flex", alignItems: "center", gap: 22, padding: "0 26px",
      }}
    >
      <Tile name="bolt" color={C.green} size={88} />
      <div style={{flex: 1}}>
        <div style={{fontSize: 42, fontWeight: 900, color: C.ink, letterSpacing: -1}}>FastAPI</div>
        <div style={{fontSize: 24, color: C.mute, fontWeight: 700}}>{s.name}</div>
        <Mono size={17} color={s.c} style={{letterSpacing: 1, marginTop: 4}}>{s.ep}</Mono>
      </div>
      <div style={{transform: `scale(${ok})`, opacity: Math.min(1, ok * 2)}}>
        <Chip color={C.green} size={22}>
          <Icon name="check" size={22} color={C.green} stroke={3.5} /> 200 · {s.ms}
        </Chip>
      </div>
    </div>
  );
};

const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const open = prog(f, 36, 62);
  const phone = usePop(96, 13, 190);
  const mv = prog(f, 106, 128);
  const cx = mix(760, 492, mv);
  const cy = mix(900, 835, mv);
  const click = lin(f, 128, 144);
  const pk = lin(f, 132, 148);
  return (
    <Shell dur={174}>
      <div style={{position: "absolute", left: 130, top: 20, width: 700, height: 630, perspective: 1800}}>
        <div style={{position: "absolute", inset: 0, ...card({borderRadius: 40}), background: "linear-gradient(180deg, #F6F4F7, #EEECF1)", boxShadow: `${SHADOW}, inset 0 0 40px rgba(28,26,31,.06)`}}>
          <div style={{position: "absolute", left: 40, top: 24, display: "flex", gap: 12, alignItems: "center"}}>
            <Icon name="terminal" size={24} color={C.mute} />
            <Mono size={18}>Oracle server · uvicorn</Mono>
          </div>
          {SERVICES.map((_, i) => (
            <S3Card key={i} i={i} />
          ))}
          <div style={{position: "absolute", left: 40, bottom: 20, display: "flex", alignItems: "center", gap: 10, opacity: lin(f, 142, 154)}}>
            <div style={{width: 12, height: 12, borderRadius: 6, background: C.green, boxShadow: `0 0 10px ${C.green}`}} />
            <Mono size={17} color={C.ink}>3 services running</Mono>
          </div>
        </div>
        <div style={{position: "absolute", inset: 0, transformOrigin: "50% 0%", transform: `rotateX(${-105 * open}deg)`, opacity: 1 - lin(f, 48, 60)}}>
          <ServerUnit w={700} h={630} />
        </div>
      </div>
      <svg width={960} height={940} style={{position: "absolute", left: 0, top: 0}}>
        <line x1={480} y1={705} x2={480} y2={652} stroke={C.blue} strokeWidth={5} strokeDasharray="4 10" strokeLinecap="round" strokeDashoffset={-f * 2} opacity={phone} />
        {pk > 0 && pk < 1 && <circle cx={480} cy={705 - pk * 53} r={13} fill={C.blue} />}
      </svg>
      <div style={{position: "absolute", left: 350, top: 705, width: 260, height: 235, borderRadius: "46px 46px 0 0", background: C.ink, padding: "9px 9px 0", boxSizing: "border-box", transform: `translateY(${(1 - phone) * 260}px)`, opacity: phone, boxShadow: SHADOW}}>
        <div style={{width: "100%", height: "100%", borderRadius: "38px 38px 0 0", background: "#fff", padding: 22, boxSizing: "border-box"}}>
          <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
            <div style={{fontWeight: 900, fontSize: 22, color: C.ink}}>OptionXI</div>
            <Icon name="activity" size={24} color={C.blue} />
          </div>
          <div
            style={{
              marginTop: 26, padding: "16px 0", textAlign: "center", borderRadius: 18, color: "#fff", fontWeight: 800, fontSize: 26,
              background: `linear-gradient(90deg, ${C.blue}, ${C.violet})`, transform: `scale(${1 - bump(f, 134, 10) * 0.08})`,
            }}
          >
            Place order
          </div>
        </div>
      </div>
      <Cursor x={cx} y={cy} click={click} opacity={lin(f, 104, 112)} />
      <Sparkle x={60} y={760} d={3} color={C.blue} at={100} />
      <Sparkle x={860} y={140} d={12} at={66} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 4 — DATABASE = SUPABASE (global 562–822, dur 260)           */
/*  "Step three" 0–29 · "a database" 31–45 · "where data lives" 55–92  */
/*  "Users" 97 · "orders" 118 · "prices" 135 · "in Supabase" 159–181  */
/*  "tables" 182–198 · "Self-hosted" 204–229 · "Free" 235–249          */
/* ------------------------------------------------------------------ */
const TABLE = [
  {u: "Asha", o: "BUY TCS", p: "3,420"},
  {u: "Ravi", o: "SELL INFY", p: "1,512"},
  {u: "Meera", o: "BUY RELIANCE", p: "2,890"},
  {u: "Kabir", o: "BUY HDFC", p: "1,640"},
  {u: "Neha", o: "BUY SBIN", p: "920"},
];
const COLS = [
  {h: "user", w: 240},
  {h: "order", w: 360},
  {h: "price", w: 244},
];
const MINI: {icon: IconName; label: string; sub: string; color: string; at: number}[] = [
  {icon: "user", label: "Users", sub: "table", color: C.blue, at: 97},
  {icon: "receipt", label: "Orders", sub: "table", color: C.violet, at: 117},
  {icon: "trend", label: "Prices", sub: "table", color: C.green, at: 135},
];

const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const tab = usePop(4, 14, 180);
  const chip = usePop(62, 11, 220);
  const banner = usePop(162, 11, 190);
  const dollar = usePop(235, 9, 240);
  const m0 = usePop(MINI[0].at, 11, 220);
  const m1 = usePop(MINI[1].at, 11, 220);
  const m2 = usePop(MINI[2].at, 11, 220);
  const minis = [m0, m1, m2];
  return (
    <Shell dur={260}>
      {/* table card */}
      <div style={{position: "absolute", left: 30, top: 0, width: 900, height: 500, ...card({borderRadius: 40}), transform: `scale(${0.88 + 0.12 * tab})`, opacity: tab}}>
        <div style={{position: "absolute", left: 28, top: 22, display: "flex", alignItems: "center", gap: 18}}>
          <Tile name="database" color={C.green} size={72} />
          <div>
            <div style={{fontSize: 44, fontWeight: 900, color: C.ink, letterSpacing: -1.5, lineHeight: 1}}>Supabase</div>
            <Mono size={15} color={C.green}>Postgres database</Mono>
          </div>
        </div>
        <div style={{position: "absolute", right: 28, top: 36}}>
          <Chip color={C.blue} size={20}>
            <Icon name="database" size={22} color={C.blue} /> orders
          </Chip>
        </div>
        {/* column heads */}
        <div style={{position: "absolute", left: 28, top: 130, width: 844, display: "flex", opacity: lin(f, 34, 42)}}>
          {COLS.map((c) => (
            <div key={c.h} style={{width: c.w, paddingLeft: 18}}>
              <Mono size={17} color={C.mute}>{c.h}</Mono>
            </div>
          ))}
        </div>
        {TABLE.map((r, i) => {
          const isNew = i === 4;
          const st = isNew ? 150 : 40 + i * 10; // rows fill during "database / where data lives"; new row = live write
          const p = prog(f, st, st + 12);
          const hot = isNew && f >= st;
          const g = isNew ? bump(f, st + 6, 20) : 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: 28, top: 176 + i * 60, width: 844, height: 52, borderRadius: 14,
                background: hot ? C.green + "18" : i % 2 ? "#fff" : "#F6F4F8",
                border: `1.5px solid ${hot ? C.green : "transparent"}`,
                display: "flex", alignItems: "center", opacity: p, transform: `translateX(${(1 - p) * -60}px) scale(${1 + g * 0.03})`,
                fontFamily: MONO, fontSize: 24, fontWeight: 700, color: C.ink,
              }}
            >
              <div style={{width: 240, paddingLeft: 18}}>{r.u}</div>
              <div style={{width: 360, paddingLeft: 18, color: r.o.startsWith("SELL") ? C.amber : C.green}}>{r.o}</div>
              <div style={{width: 244, paddingLeft: 18}}>{r.p}</div>
            </div>
          );
        })}
      </div>
      {/* analogy chip */}
      <div style={{position: "absolute", left: 0, right: 0, top: 522, display: "flex", justifyContent: "center", transform: `scale(${chip})`, opacity: Math.min(1, chip * 2)}}>
        <Chip color={C.ink} size={24}>
          <Icon name="layers" size={26} color={C.ink} /> a smart spreadsheet your app can read + write
        </Chip>
      </div>
      {/* mini tables: Users / Orders / Prices on their words */}
      {MINI.map((m, i) => (
        <div
          key={m.label}
          style={{
            position: "absolute", left: 30 + i * 305, top: 596, width: 290, height: 110, ...card({borderRadius: 28}),
            display: "flex", alignItems: "center", gap: 16, padding: "0 20px", boxSizing: "border-box",
            transform: `translateY(${(1 - minis[i]) * 80}px) scale(${0.7 + 0.3 * minis[i]})`, opacity: Math.min(1, minis[i] * 2),
          }}
        >
          <Tile name={m.icon} color={m.color} size={64} />
          <div>
            <div style={{fontSize: 34, fontWeight: 900, color: C.ink, letterSpacing: -1}}>{m.label}</div>
            <Mono size={15} color={m.color}>{m.sub}</Mono>
          </div>
        </div>
      ))}
      {/* supabase banner */}
      <div
        style={{
          position: "absolute", left: 30, top: 740, width: 900, height: 180, borderRadius: 40, background: C.ink,
          boxShadow: "0 30px 50px -20px rgba(28,26,31,.5)", display: "flex", alignItems: "center", gap: 24, padding: "0 34px", boxSizing: "border-box",
          transform: `scale(${0.8 + 0.2 * Math.min(banner, 1.05)})`, opacity: Math.min(1, banner * 2),
        }}
      >
        <div style={{width: 92, height: 92, borderRadius: 28, background: C.green, display: "flex", alignItems: "center", justifyContent: "center"}}>
          <Icon name="database" size={52} color="#fff" />
        </div>
        <div style={{flex: 1}}>
          <div style={{fontSize: 56, fontWeight: 900, color: "#fff", letterSpacing: -2, lineHeight: 1}}>Supabase</div>
          <div style={{fontSize: 24, fontWeight: 700, color: "rgba(255,255,255,.65)", marginTop: 8}}>
            {f >= 204 ? "self-hosted · runs on my server" : "open-source database"}
          </div>
        </div>
        <div style={{transform: `scale(${dollar}) rotate(${(1 - dollar) * 14}deg)`, opacity: Math.min(1, dollar * 3)}}>
          <Chip color={C.green} size={36} style={{background: C.green, color: "#fff", border: "none"}}>$0</Chip>
        </div>
      </div>
      <Sparkle x={880} y={520} d={4} color={C.green} at={165} />
      <Sparkle x={20} y={700} d={14} color={C.blue} s={22} at={140} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 5 — FILES = MinIO (global 822–1062, dur 240)                 */
/*  "photos" 29 · "PDFs" 50 · "need a file store" 70–102 · "MinIO" 108 */
/*  "does that" 125 · "Amazon" 158 · "S3" 178 · "On my own server" 195 */
/* ------------------------------------------------------------------ */
const FILES: {n: string; ext: string; c: string}[] = [
  {n: "photo.jpg", ext: "JPG", c: C.blue},
  {n: "invoice.pdf", ext: "PDF", c: C.violet},
  {n: "video.mp4", ext: "MP4", c: C.amber},
];
const FILE_AT = [28, 50, 66]; // photos, PDFs, (videos)

const FileCard: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame();
  const p = usePop(FILE_AT[i], 12, 200);
  const fly = prog(f, 112 + i * 14, 138 + i * 14); // fly into bucket on "MinIO does that"
  const land = bump(f, 136 + i * 14, 12);
  const wob = Math.sin((f + i * 11) / 9) * 6 * (1 - fly);
  const x = mix(30 + i * 320, 120 + i * 245, fly);
  const y = mix(20, 520, fly) + wob;
  const fl = FILES[i];
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: 230, height: 130, ...card({borderRadius: 26}),
        display: "flex", alignItems: "center", gap: 14, padding: "0 18px", boxSizing: "border-box",
        transform: `scale(${(0.6 + 0.4 * p) * (1 + land * 0.06)}) rotate(${(1 - fly) * (i - 1) * 4}deg)`, opacity: Math.min(1, p * 2), zIndex: 5,
      }}
    >
      <Tile name="file" color={fl.c} size={62} />
      <div>
        <div style={{fontSize: 24, fontWeight: 900, color: C.ink, letterSpacing: -0.5}}>{fl.n}</div>
        <Mono size={15} color={fl.c}>{fl.ext}</Mono>
      </div>
    </div>
  );
};

const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const bucket = usePop(80, 13, 180); // "file store"
  const s3 = usePop(158, 10, 240); // "Amazon S3"
  const own = usePop(196, 10, 240); // "on my own server"
  const hint = lin(f, 12, 24) * (1 - lin(f, 76, 86));
  return (
    <Shell dur={240}>
      {/* hint */}
      <div style={{position: "absolute", left: 0, right: 0, top: 200, display: "flex", justifyContent: "center", opacity: hint}}>
        <Mono size={20} color={C.mute}>photos · PDFs · videos can't live in a table</Mono>
      </div>
      {/* bucket */}
      <div style={{position: "absolute", left: 100, top: 300, width: 760, height: 400, ...card({borderRadius: 44}), background: "linear-gradient(180deg,#F6F4F7,#EEECF1)", transform: `scale(${0.85 + 0.15 * bucket})`, opacity: Math.min(1, bucket * 2)}}>
        <div style={{position: "absolute", left: 30, top: 26, display: "flex", alignItems: "center", gap: 18}}>
          <Tile name="box" color={C.violet} size={78} />
          <div>
            <div style={{fontSize: 50, fontWeight: 900, color: C.ink, letterSpacing: -2, lineHeight: 1}}>MinIO</div>
            <Mono size={16} color={C.violet}>bucket: app-files</Mono>
          </div>
        </div>
        <div style={{position: "absolute", right: 30, top: 40, transform: `scale(${s3})`, opacity: Math.min(1, s3 * 2)}}>
          <Chip color={C.violet} size={24}>S3 compatible</Chip>
        </div>
        {FILES.map((_, i) => (
          <div key={i} style={{position: "absolute", left: 20 + i * 245, top: 220, width: 230, height: 130, borderRadius: 26, border: `2.5px dashed ${C.mute}66`}} />
        ))}
      </div>
      {FILES.map((_, i) => (
        <FileCard key={i} i={i} />
      ))}
      {/* explainer chips */}
      <div style={{position: "absolute", left: 0, right: 0, top: 760, display: "flex", justifyContent: "center", gap: 18, flexWrap: "wrap", transform: `scale(${s3})`, opacity: Math.min(1, s3 * 2)}}>
        <Chip dark size={30}>
          <Icon name="cloud" size={32} color="#fff" /> Like Amazon S3
        </Chip>
      </div>
      <div style={{position: "absolute", left: 0, right: 0, top: 850, display: "flex", justifyContent: "center", transform: `scale(${own})`, opacity: Math.min(1, own * 2)}}>
        <Chip color={C.green} size={30}>
          <Icon name="server" size={32} color={C.green} /> on my own server · $0
        </Chip>
      </div>
      <Sparkle x={30} y={290} d={2} color={C.violet} at={84} />
      <Sparkle x={890} y={250} d={11} color={C.blue} s={30} at={160} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 6 — LOGIN = FIREBASE (global 1062–1225, dur 163)             */
/*  "Step five" 0–24 · "Firebase" 31–52 · "handles login" 53–79       */
/*  "Sign in once" 84–109 · "the server" 113–131 · "it's you" 141–162  */
/* ------------------------------------------------------------------ */
const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  const av = usePop(4, 12, 200);
  const fb = usePop(30, 12, 190);
  const typed = Math.floor(lin(f, 54, 78) * 13);
  const email = "you@email.com".slice(0, typed);
  const mv = prog(f, 66, 82);
  const cx = mix(120, 470, mv);
  const cy = mix(560, 395, mv);
  const click = lin(f, 84, 100);
  const ok = usePop(96, 10, 240);
  const srv = usePop(108, 12, 190);
  const token = lin(f, 112, 134);
  const verified = usePop(140, 10, 240);
  return (
    <Shell dur={163}>
      <svg width={960} height={940} style={{position: "absolute", left: 0, top: 0}}>
        <line x1={190} y1={305} x2={260} y2={305} stroke={C.amber} strokeWidth={5} strokeDasharray="4 10" strokeLinecap="round" strokeDashoffset={-f * 2} opacity={Math.min(1, fb)} />
        <line x1={480} y1={500} x2={480} y2={620} stroke={C.green} strokeWidth={5} strokeDasharray="4 10" strokeLinecap="round" strokeDashoffset={-f * 2} opacity={Math.min(1, srv)} />
      </svg>
      {/* user */}
      <div style={{position: "absolute", left: 30, top: 230, width: 150, height: 150, borderRadius: "50%", background: "#fff", border: `4px solid ${C.blue}`, boxShadow: SHADOW, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${av})`, opacity: Math.min(1, av * 2)}}>
        <Icon name="user" size={80} color={C.blue} />
      </div>
      {/* firebase card */}
      <div style={{position: "absolute", left: 260, top: 110, width: 460, height: 380, ...card({borderRadius: 36}), padding: 26, boxSizing: "border-box", transform: `translateX(${(1 - Math.min(fb, 1)) * 400}px)`, opacity: Math.min(1, fb * 2)}}>
        <div style={{display: "flex", alignItems: "center", gap: 16}}>
          <Tile name="flame" color={C.amber} size={72} />
          <div>
            <div style={{fontSize: 44, fontWeight: 900, color: C.ink, lineHeight: 1}}>Firebase</div>
            <Mono size={16} color={C.amber}>Login only</Mono>
          </div>
        </div>
        <div style={{marginTop: 26, height: 56, borderRadius: 16, background: "#F3F1F4", border: `1.5px solid ${C.line}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 12, fontFamily: MONO, fontSize: 23, color: C.ink}}>
          <Icon name="user" size={24} color={C.mute} /> {email}
          <span style={{opacity: Math.floor(f / 8) % 2, width: 2, height: 26, background: C.ink}} />
        </div>
        <div style={{marginTop: 18, height: 64, borderRadius: 18, background: ok > 0.5 ? C.green : C.ink, color: "#fff", fontWeight: 800, fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center", gap: 10}}>
          {ok > 0.5 ? (
            <>
              <Icon name="check" size={30} color="#fff" stroke={3.5} /> Signed in
            </>
          ) : (
            "Sign in"
          )}
        </div>
        <div style={{marginTop: 16, display: "flex", justifyContent: "center", opacity: Math.min(1, ok)}}>
          <Chip color={C.amber} size={18}>
            <Icon name="key" size={20} color={C.amber} /> token issued
          </Chip>
        </div>
      </div>
      {/* travelling token */}
      {token > 0 && token < 1 && (
        <div style={{position: "absolute", left: 480 - 24, top: 500 + token * 120 - 24, width: 48, height: 48, borderRadius: 24, background: C.amber, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 20px ${C.amber}`, zIndex: 20}}>
          <Icon name="key" size={26} color="#fff" />
        </div>
      )}
      {/* server */}
      <div style={{position: "absolute", left: 260, top: 620, transform: `scale(${0.7 + 0.3 * Math.min(srv, 1)})`, opacity: Math.min(1, srv * 2)}}>
        <ServerUnit w={440} h={250} />
      </div>
      <div style={{position: "absolute", left: 260, top: 890, width: 440, textAlign: "center", opacity: Math.min(1, srv)}}>
        <Mono size={16}>my server</Mono>
      </div>
      <div style={{position: "absolute", left: 710, top: 700, transform: `scale(${verified})`, opacity: Math.min(1, verified * 2)}}>
        <Chip color={C.green} size={22}>
          <Icon name="shield" size={24} color={C.green} /> it's you
        </Chip>
      </div>
      <Ring cx={480} cy={745} start={140} color={C.green} w={440} h={250} max={1.2} />
      <Cursor x={cx} y={cy} click={click} opacity={lin(f, 60, 68)} />
      <Sparkle x={880} y={120} d={4} color={C.amber} at={34} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 7 — App + website, one setup (global 1225–1417, dur 192)     */
/*  "Step six" 0–25 · "my app" 30–49 · "website" 49–66 · "share it    */
/*  all" 67–95 · "Same data" 96–118 · "Same server" 122–147 ·          */
/*  "Live prices" 152–191                                              */
/* ------------------------------------------------------------------ */
const PA: [P, P, P, P] = [[190, 540], [190, 640], [480, 570], [480, 660]];
const PB: [P, P, P, P] = [[670, 470], [670, 590], [480, 570], [480, 660]];
const STOCKS = [
  {t: "RELIANCE", v: "+0.8%"},
  {t: "TCS", v: "+2.4%"},
  {t: "INFY", v: "-0.3%"},
];

const Scene7: React.FC = () => {
  const f = useCurrentFrame();
  const a = usePop(26, 13, 190);
  const b = usePop(48, 13, 190);
  const srv = usePop(68, 13, 190);
  const line = prog(f, 72, 96);
  const mv = prog(f, 98, 112);
  const cx = mix(330, 205, mv);
  const cy = mix(420, 262, mv);
  const click = lin(f, 114, 128);
  const req = lin(f, 118, 138);
  const resp = lin(f, 148, 166);
  const pulse = bump(f, 138, 12);
  const live = usePop(158, 10, 240);
  const pReq = bez(req, ...PA);
  const pResp = bez(1 - resp, ...PA);
  const got = f > 164;
  return (
    <Shell dur={192}>
      <svg width={960} height={940} style={{position: "absolute", left: 0, top: 0}}>
        <path d={pathD(PA)} stroke={C.blue} strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - line} style={{filter: `drop-shadow(0 0 8px ${C.blue}88)`, opacity: line > 0 ? 1 : 0}} />
        <path d={pathD(PB)} stroke={C.violet} strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - line} style={{filter: `drop-shadow(0 0 8px ${C.violet}88)`, opacity: line > 0 ? 1 : 0}} />
        {req > 0 && req < 1 && <circle cx={pReq[0]} cy={pReq[1]} r={14} fill={C.ink} />}
        {resp > 0 && resp < 1 && <circle cx={pResp[0]} cy={pResp[1]} r={14} fill={C.green} style={{filter: `drop-shadow(0 0 10px ${C.green})`}} />}
      </svg>
      <div style={{position: "absolute", left: 20, top: -10, opacity: Math.min(1, a)}}>
        <Chip color={C.blue} size={20}>
          <Icon name="phone" size={22} color={C.blue} /> App
        </Chip>
      </div>
      <div style={{position: "absolute", left: 410, top: -10, opacity: Math.min(1, b)}}>
        <Chip color={C.violet} size={20}>
          <Icon name="globe" size={22} color={C.violet} /> Website
        </Chip>
      </div>
      <div style={{position: "absolute", left: 20, top: 30, width: 340, height: 500, borderRadius: 56, background: C.ink, padding: 10, boxSizing: "border-box", boxShadow: SHADOW, transform: `translateY(${(1 - Math.min(a, 1)) * -200}px)`, opacity: Math.min(1, a * 2)}}>
        <div style={{width: "100%", height: "100%", borderRadius: 46, background: "#fff", padding: 24, boxSizing: "border-box"}}>
          <div style={{fontWeight: 900, fontSize: 30, color: C.ink}}>OptionXI</div>
          {STOCKS.map((s, i) => {
            const hit = i === 1;
            const on = hit && f >= 116;
            return (
              <div key={s.t} style={{position: "relative", marginTop: 16, height: 86, borderRadius: 20, background: on ? C.green + "16" : "#F5F3F7", border: `2px solid ${on ? C.green : "transparent"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18px"}}>
                <div>
                  <div style={{fontSize: 25, fontWeight: 900, color: C.ink}}>{s.t}</div>
                  <svg width={80} height={22} viewBox="0 0 80 22">
                    <polyline points="0,18 14,12 28,15 42,7 56,10 80,2" fill="none" stroke={s.v.startsWith("-") ? C.amber : C.green} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 24, color: hit && !got ? C.mute : s.v.startsWith("-") ? C.amber : C.green}}>{hit && !got ? "…" : s.v}</div>
              </div>
            );
          })}
          <div style={{position: "absolute", left: 24, right: 24, bottom: 22, transform: `scale(${live})`, opacity: Math.min(1, live * 2)}}>
            <Chip color={C.green} size={22} style={{width: "100%", justifyContent: "center", boxSizing: "border-box"}}>
              <Icon name="check" size={24} color={C.green} stroke={3.5} /> Live prices
            </Chip>
          </div>
        </div>
      </div>
      <div style={{position: "absolute", left: 410, top: 40, width: 530, height: 430, ...card({borderRadius: 30}), overflow: "hidden", transform: `translateY(${(1 - Math.min(b, 1)) * -200}px)`, opacity: Math.min(1, b * 2)}}>
        <div style={{height: 56, background: "#F3F1F4", display: "flex", alignItems: "center", gap: 10, padding: "0 20px", borderBottom: `1px solid ${C.line}`}}>
          {["#D9D7DD", "#D9D7DD", "#D9D7DD"].map((c, i) => (
            <div key={i} style={{width: 14, height: 14, borderRadius: 7, background: c}} />
          ))}
          <div style={{marginLeft: 14, flex: 1, height: 30, borderRadius: 15, background: "#fff", fontSize: 19, color: C.mute, display: "flex", alignItems: "center", padding: "0 16px", fontFamily: MONO}}>
            <Icon name="lock" size={16} color={C.mute} />&nbsp;yourwebsite.com
          </div>
        </div>
        <div style={{padding: 24}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between"}}>
            <div style={{fontWeight: 900, fontSize: 30, color: C.ink}}>Market</div>
            <Chip color={C.green} size={18}>● Live</Chip>
          </div>
          <svg width={480} height={200} viewBox="0 0 480 200" style={{marginTop: 14}}>
            <defs>
              <linearGradient id="g7" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={C.violet} stopOpacity=".25" />
                <stop offset="1" stopColor={C.violet} stopOpacity="0" />
              </linearGradient>
            </defs>
            <polyline points="0,160 60,130 120,145 180,90 240,105 300,60 360,75 480,22" fill="none" stroke={C.violet} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog(f, 64, 140)} />
            <polygon points="0,160 60,130 120,145 180,90 240,105 300,60 360,75 480,22 480,200 0,200" fill="url(#g7)" opacity={prog(f, 100, 150)} />
          </svg>
        </div>
      </div>
      <div style={{position: "absolute", left: 270, top: 660, transform: `scale(${0.7 + 0.3 * Math.min(srv, 1) + pulse * 0.05})`, opacity: Math.min(1, srv * 2)}}>
        <ServerUnit w={420} h={260} />
      </div>
      <div style={{position: "absolute", left: 700, top: 760, transform: `scale(${live})`, opacity: Math.min(1, live * 2)}}>
        <Chip dark size={24}>
          <Icon name="bolt" size={24} color="#fff" /> 38 ms
        </Chip>
      </div>
      <Cursor x={cx} y={cy} click={click} opacity={lin(f, 96, 104)} />
      <Sparkle x={880} y={560} d={2} color={C.blue} at={160} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 8 — The bill (global 1417–1654, dur 237)                     */
/*  "Paid separately, this costs" 0–43 · "$170" 48–91 · "a month"      */
/*  92–106 · "That's over" 107–118 · "two thousand" 119–145 ·          */
/*  "a year" –168 · "My server?" 176–197 · "$0" 197–226                */
/* ------------------------------------------------------------------ */
const LAND = (i: number) => 4 + i * 10;

const BillRow: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame();
  const b = BILLS[i];
  const p = usePop(LAND(i), 12, 170);
  const snap = prog(f, 48, 64);
  const dir = i % 2 ? 1 : -1;
  const y = mix(30 + i * 150, 100 + i * 108, snap);
  return (
    <div
      style={{
        position: "absolute", left: 120, top: y, width: 720, height: 96, ...card({borderRadius: 26}),
        transform: `translateX(${(1 - Math.min(p, 1)) * dir * 900 + dir * 36 * (1 - snap)}px) rotate(${(1 - snap) * dir * 3.5 + (1 - Math.min(p, 1)) * dir * 10}deg) scale(${1 + bump(f, LAND(i) + 8, 10) * 0.04})`,
        opacity: Math.min(1, p * 2), display: "flex", alignItems: "center", gap: 20, padding: "0 22px",
      }}
    >
      <Mono size={18} color={C.mute} style={{letterSpacing: 2}}>0{i + 1}</Mono>
      <Tile name={b.icon} color={b.color} size={64} />
      <div style={{flex: 1}}>
        <div style={{fontSize: 33, fontWeight: 900, color: C.ink, letterSpacing: -0.5}}>{b.label}</div>
        <div style={{fontSize: 22, color: C.mute, fontWeight: 700}}>{b.sub}</div>
      </div>
      <div style={{fontSize: 42, fontWeight: 900, color: C.ink, letterSpacing: -1}}>
        ${b.price}
        <span style={{fontFamily: MONO, fontSize: 20, color: C.mute, letterSpacing: 0}}>/mo</span>
      </div>
    </div>
  );
};

const Scene8: React.FC = () => {
  const f = useCurrentFrame();
  const snap = prog(f, 48, 64);
  const flip = prog(f, 112, 132); // monthly -> yearly on "That's over two thousand"
  const fold = prog(f, 170, 192); // bill folds away on "My server?"
  const server = usePop(184, 12, 170);
  const zero = usePop(196, 9, 230); // "$0"
  const foot = lin(f, 20, 36);
  const running = BILLS.reduce((s, b, i) => s + b.price * prog(f, LAND(i) + 6, LAND(i) + 16), 0);
  const angle = flip * 180;
  const yr = angle > 90;
  const zig = Array.from({length: 27}).map((_, i) => `${i * 30},${i % 2 ? 0 : 18}`).join(" ");
  return (
    <Shell dur={237}>
      <div style={{position: "absolute", inset: 0, perspective: 1600, transformOrigin: "50% 0%", transform: `rotateX(${fold * -80}deg) translateY(${fold * -240}px) scale(${1 - fold * 0.4})`, opacity: 1 - fold}}>
        <div style={{position: "absolute", left: 80, top: 0, width: 800, height: 862, background: C.paper, borderRadius: "28px 28px 0 0", boxShadow: SHADOW, border: `1px solid ${C.line}`, opacity: snap, transform: `scaleY(${0.92 + 0.08 * snap})`, transformOrigin: "50% 0%"}} />
        <svg width={800} height={18} viewBox="0 0 810 18" preserveAspectRatio="none" style={{position: "absolute", left: 80, top: 860, opacity: snap}}>
          <polygon points={`0,0 ${zig} 810,0`} fill={C.paper} />
        </svg>
        <div style={{position: "absolute", left: 120, top: 36, opacity: snap}}>
          <Mono size={18} color={C.ink}>Monthly bill</Mono>
        </div>
        <div style={{position: "absolute", right: 120, top: 36, opacity: snap}}>
          <Mono size={18}>5 services</Mono>
        </div>
        {BILLS.map((_, i) => (
          <BillRow key={i} i={i} />
        ))}
        <div style={{position: "absolute", left: 120, width: 720, top: 668, height: 170, borderTop: `2px dashed ${C.mute}66`, opacity: lin(f, 14, 24), display: "flex", alignItems: "center", justifyContent: "space-between"}}>
          <Mono size={22} color={C.ink}>Total</Mono>
          <div style={{transform: `rotateX(${yr ? angle - 180 : angle}deg)`, lineHeight: 1}}>
            <span style={{fontSize: yr ? 112 : 130, fontWeight: 900, color: C.ink, letterSpacing: -5}}>{yr ? "$2,000+" : fmt(running)}</span>
            {yr ? (
              <span style={{fontFamily: SERIF, fontStyle: "italic", fontSize: 54, color: C.rust, marginLeft: 8}}>/year</span>
            ) : (
              <span style={{fontFamily: MONO, fontSize: 32, color: C.mute, marginLeft: 8}}>/mo</span>
            )}
          </div>
        </div>
      </div>
      <div style={{position: "absolute", left: 0, right: 0, top: 40, textAlign: "center", opacity: Math.min(1, server * 2), transform: `scale(${0.6 + 0.4 * Math.min(server, 1.05)})`}}>
        <div style={{display: "flex", justifyContent: "center", position: "relative"}}>
          <ServerUnit w={520} h={380} />
          <div style={{position: "absolute", right: 120, top: -22, background: C.green, color: "#fff", fontWeight: 900, fontSize: 40, letterSpacing: 2, padding: "8px 26px", borderRadius: 16, border: "4px solid #fff", transform: "rotate(9deg)", boxShadow: "0 18px 34px -8px rgba(47,163,107,.6)"}}>
            FREE
          </div>
        </div>
        <div style={{marginTop: 34, fontWeight: 900, fontSize: 84, color: C.ink, letterSpacing: -3}}>
          1 server ·{" "}
          <span style={{display: "inline-block", fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, color: C.rust, transform: `scale(${0.3 + 0.7 * Math.min(zero, 1.1)})`, opacity: Math.min(1, zero * 2)}}>$0</span>
        </div>
      </div>
      <Ring cx={480} cy={230} start={186} color={C.green} w={560} h={420} max={1.2} />
      <Sparkle x={90} y={120} d={0} color={C.green} at={186} />
      <Sparkle x={850} y={300} d={9} color={C.blue} s={30} at={192} />
      <Sparkle x={140} y={560} d={14} color={C.amber} at={198} />
      <div style={{position: "absolute", left: 40, right: 40, top: 896, textAlign: "center", fontFamily: SANS, fontSize: 23, lineHeight: 1.3, color: C.mute, fontWeight: 600, opacity: foot * (1 - fold)}}>
        Illustrative managed-service pricing. Actual costs vary by provider, usage and configuration.
      </div>
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 9 — Open source, less overhead (global 1654–1756, dur 102)   */
/*  "Search" 0–10 · "support" 13–28 · "Open source too" 33–66 ·        */
/*  "Less" 66–75 · "overhead" 75–91                                    */
/* ------------------------------------------------------------------ */
const TOOLS: {label: string; sub: string; icon: IconName; color: string; x: number; y: number; at: number}[] = [
  {label: "Meilisearch", sub: "search", icon: "search", color: C.amber, x: 0, y: 30, at: 2},
  {label: "Chatwoot", sub: "support", icon: "chat", color: C.teal, x: 690, y: 30, at: 14},
  {label: "FastAPI", sub: "backends", icon: "bolt", color: C.green, x: 0, y: 200, at: 32},
  {label: "+ more", sub: "self-hosted", icon: "layers", color: C.violet, x: 690, y: 200, at: 42},
];
const ToolCard: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame();
  const t = TOOLS[i];
  const p = usePop(t.at, 12, 200);
  return (
    <div style={{position: "absolute", left: t.x, top: t.y + Math.sin((f + i * 9) / 10) * 5, width: 270, height: 128, ...card({borderRadius: 28}), display: "flex", alignItems: "center", gap: 14, padding: "0 16px", transform: `scale(${0.5 + 0.5 * p})`, opacity: Math.min(1, p * 2)}}>
      <Tile name={t.icon} color={t.color} size={62} />
      <div>
        <div style={{fontSize: 29, fontWeight: 900, color: C.ink, letterSpacing: -0.5}}>{t.label}</div>
        <Mono size={15} color={t.color} style={{letterSpacing: 1.5}}>{t.sub}</Mono>
      </div>
    </div>
  );
};

const Scene9: React.FC = () => {
  const f = useCurrentFrame();
  const srv = usePop(0, 13, 190);
  const links = prog(f, 6, 30);
  const barCard = usePop(36, 12, 190);
  const swap = prog(f, 64, 74);
  return (
    <Shell dur={102}>
      <svg width={960} height={940} style={{position: "absolute", left: 0, top: 0}}>
        {TOOLS.map((t, i) => (
          <line key={i} x1={t.x < 400 ? 270 : 690} y1={t.y + 64} x2={t.x < 400 ? 330 : 630} y2={190} stroke={t.color} strokeWidth={3} strokeDasharray="4 10" strokeLinecap="round" strokeDashoffset={-f * 1.6} opacity={links} />
        ))}
      </svg>
      <div style={{position: "absolute", left: 300, top: 50, transform: `scale(${0.6 + 0.4 * Math.min(srv, 1)})`, opacity: Math.min(1, srv * 2)}}>
        <ServerUnit w={360} h={280} />
      </div>
      {TOOLS.map((_, i) => (
        <ToolCard key={i} i={i} />
      ))}
      <div style={{position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", opacity: lin(f, 33, 45)}}>
        <Chip color={C.green} size={22}>
          <Icon name="shield" size={24} color={C.green} /> Open source · Self-hosted
        </Chip>
      </div>
      {/* overhead bar: five paid services drop away, then "Less overhead" */}
      <div style={{position: "absolute", left: 40, top: 480, width: 880, height: 330, ...card({borderRadius: 40}), padding: "30px 40px", boxSizing: "border-box", transform: `scale(${0.85 + 0.15 * Math.min(barCard, 1.05)})`, opacity: Math.min(1, barCard * 2)}}>
        <div style={{position: "relative", height: 34}}>
          <div style={{position: "absolute", left: 0, opacity: 1 - swap}}>
            <Mono size={20} color={C.ink}>5 paid services</Mono>
          </div>
          <div style={{position: "absolute", left: 0, opacity: swap}}>
            <Mono size={20} color={C.green}>Self-hosted instead</Mono>
          </div>
        </div>
        <div style={{display: "flex", gap: 8, marginTop: 24, height: 96}}>
          {BILLS.map((b, i) => {
            const gone = prog(f, 40 + i * 5, 52 + i * 5);
            return (
              <div
                key={b.id}
                style={{
                  flex: b.price, borderRadius: 18, background: b.color + "26", border: `2px solid ${b.color}66`,
                  display: "flex", alignItems: "center", justifyContent: "center", transform: `scaleY(${1 - gone}) scaleX(${1 - gone * 0.4})`,
                  opacity: 1 - gone, transformOrigin: "50% 100%",
                }}
              >
                <Icon name={b.icon} size={34} color={b.color} />
              </div>
            );
          })}
        </div>
        <div style={{marginTop: 36, textAlign: "center", opacity: swap, transform: `translateY(${(1 - swap) * 20}px)`}}>
          <span style={{fontSize: 84, fontWeight: 900, color: C.ink, letterSpacing: -3}}>Less </span>
          <span style={{fontFamily: SERIF, fontStyle: "italic", fontSize: 96, color: C.rust}}>overhead</span>
        </div>
      </div>
      <Sparkle x={70} y={440} d={0} color={C.blue} at={36} />
      <Sparkle x={850} y={860} d={8} color={C.amber} s={30} at={66} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  SCENE 10 — RECAP + Part 2 (global 1756–2040, dur 284)              */
/*  "Quick recap" 0–27 · "Free server" 28 · "FastAPI" 56 ·             */
/*  "Supabase" 87 · "MinIO" 113 · "Firebase" 139–168 ·                 */
/*  "One setup" 175–198 · "$0" 202–233 · "Part two is next" 239–278    */
/* ------------------------------------------------------------------ */
const RECAP: {icon: IconName; label: string; sub: string; color: string}[] = [
  {icon: "server", label: "Free server", sub: "the home", color: C.blue},
  {icon: "bolt", label: "FastAPI", sub: "the brain", color: C.green},
  {icon: "database", label: "Supabase", sub: "the data", color: C.teal},
  {icon: "box", label: "MinIO", sub: "the files", color: C.violet},
  {icon: "key", label: "Firebase", sub: "the login", color: C.amber},
  {icon: "phone", label: "App + website", sub: "one setup", color: C.blue},
];
const RECAP_AT = [26, 54, 85, 111, 137, 174];

const RecapRow: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame();
  const r = RECAP[i];
  const st = RECAP_AT[i];
  const p = usePop(st, 12, 190);
  const hot = bump(f, st + 4, 16);
  const chk = usePop(st + 8, 10, 240);
  return (
    <div
      style={{
        position: "absolute", left: 20, top: i * 104, width: 920, height: 92, ...card({borderRadius: 28}),
        border: `2px solid ${hot > 0.05 ? r.color : C.line}`,
        display: "flex", alignItems: "center", gap: 20, padding: "0 26px", boxSizing: "border-box",
        transform: `translateX(${(1 - Math.min(p, 1)) * (i % 2 ? 300 : -300)}px) scale(${1 + hot * 0.03})`, opacity: Math.min(1, p * 2),
      }}
    >
      <Mono size={18} color={C.mute} style={{letterSpacing: 2}}>0{i + 1}</Mono>
      <Tile name={r.icon} color={r.color} size={62} />
      <div style={{fontSize: 38, fontWeight: 900, color: C.ink, letterSpacing: -1, flex: 1}}>{r.label}</div>
      <div style={{fontFamily: SERIF, fontStyle: "italic", fontSize: 44, color: C.rust}}>{r.sub}</div>
      <div style={{width: 40, height: 40, borderRadius: 20, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${chk})`}}>
        <Icon name="check" size={24} color="#fff" stroke={3.5} />
      </div>
    </div>
  );
};

const Scene10: React.FC = () => {
  const f = useCurrentFrame();
  const res = usePop(200, 12, 190); // "$0"
  const foot = usePop(216, 11, 200);
  const cta = usePop(238, 10, 230); // "Part two is next"
  const pulse = f > 250 ? 1 + Math.sin(f / 4) * 0.03 : 1;
  return (
    <Shell dur={284}>
      {RECAP.map((_, i) => (
        <RecapRow key={i} i={i} />
      ))}
      {/* result */}
      <div
        style={{
          position: "absolute", left: 20, top: 650, width: 920, height: 130, ...card({borderRadius: 36}),
          display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 44px", boxSizing: "border-box",
          transform: `scale(${0.85 + 0.15 * Math.min(res, 1.05)})`, opacity: Math.min(1, res * 2),
        }}
      >
        <div>
          <Mono size={16}>Paid separately</Mono>
          <div style={{fontSize: 58, fontWeight: 900, color: C.mute, letterSpacing: -2, textDecoration: "line-through", lineHeight: 1.1}}>$170/mo</div>
        </div>
        <Icon name="arrow" size={48} color={C.ink} stroke={2.6} />
        <div style={{textAlign: "right"}}>
          <Mono size={16} color={C.green}>This setup</Mono>
          <div style={{fontSize: 84, fontWeight: 900, color: C.green, letterSpacing: -3, lineHeight: 1}}>$0</div>
        </div>
      </div>
      {/* footer: app + Part 2 */}
      <div style={{position: "absolute", left: 20, top: 810, width: 920, display: "flex", alignItems: "center", justifyContent: "space-between"}}>
        <div style={{display: "flex", alignItems: "center", gap: 20, transform: `scale(${foot})`, opacity: Math.min(1, foot * 2), transformOrigin: "0% 50%"}}>
          <div style={{
            width: 100,
            height: 100,
            borderRadius: 30,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            boxShadow: `0 24px 40px -14px ${C.blue}99`,
            overflow: "hidden",
          }}>
            <img
              src="https://optionxi.com/assets/images/logo_xi.png"
              alt="logo"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                background: "transparent",
                display: "block",
              }}
            />
          </div>
          <div>
            <div style={{fontSize: 50, fontWeight: 900, letterSpacing: -2, color: C.ink, lineHeight: 1}}>OptionXI</div>
            {APP_STATS && (
              <div style={{marginTop: 8}}>
                <Chip color={C.amber} size={20}>{APP_STATS}</Chip>
              </div>
            )}
          </div>
        </div>
        <div style={{transform: `scale(${cta * pulse})`, opacity: Math.min(1, cta * 2), transformOrigin: "100% 50%"}}>
          <Chip dark size={38} style={{padding: "16px 36px"}}>
            Part 2 <Icon name="arrow" size={38} color="#fff" stroke={2.6} />
          </Chip>
        </div>
      </div>
      <Sparkle x={880} y={620} d={2} color={C.green} at={204} />
      <Sparkle x={0} y={780} d={9} color={C.blue} s={24} at={220} />
    </Shell>
  );
};

/* ------------------------------------------------------------------ */
/*  ROOT                                                               */
/*  `from` = audio start of each step's first word (see header).       */
/* ------------------------------------------------------------------ */
const SCENES: {from: number; dur: number; C: React.FC}[] = [
  {from: 0, dur: 178, C: Scene1},
  {from: 178, dur: 210, C: Scene2},
  {from: 388, dur: 174, C: Scene3},
  {from: 562, dur: 260, C: Scene4},
  {from: 822, dur: 240, C: Scene5},
  {from: 1062, dur: 163, C: Scene6},
  {from: 1225, dur: 192, C: Scene7},
  {from: 1417, dur: 237, C: Scene8},
  {from: 1654, dur: 102, C: Scene9},
  {from: 1756, dur: 284, C: Scene10},
];

const ReelPart1: React.FC = () => (
  <AbsoluteFill style={{fontFamily: SANS}}>
    <Audio src={staticFile("audio/free-oracle-part1.mp3")} />
    <Background />
    {SCENES.map(({from, dur, C: SceneC}, i) => {
      const lead = i === 0 ? 0 : 6;
      return (
        <Sequence key={i} from={from - lead} durationInFrames={dur + lead}>
          <Fader lead={lead} dur={dur} fadeOut={i < SCENES.length - 1}>
            <Sequence from={lead} durationInFrames={dur}>
              <SceneC />
            </Sequence>
          </Fader>
        </Sequence>
      );
    })}
    <Hud />
    <ScriptCaptions />
    {/* <SafeGuide /> */}
  </AbsoluteFill>
);

export default ReelPart1;