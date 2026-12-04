import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
} from "remotion";
import { SafeArea, SafeGuide } from "../shared/safe-area";
// NOTE: adjust this path to wherever safe-area.tsx lives in your project.

/* ════════════════════════════════════════════════════════════════════
   OptionXi — "Gold falling? The Gambler's Fallacy" (Instagram Reel)
   1080×1920 · 30fps · single file
   ────────────────────────────────────────────────────────────────────
   • Timing is data-driven: every caption has a duration (in seconds,
     matched to a ~2.6 words/sec voice-over). Scenes are built from their
     captions, so edit the text/seconds in SCENES and everything shifts.
   • PACE scales the whole video (1.1 = 10% slower, 0.9 = 10% faster).
   • Add voice-over with:  <Audio src={staticFile("vo/gold.mp3")} />
   ════════════════════════════════════════════════════════════════════ */

const FPS = 30;
const PACE = 1;

const C = {
  bg: "#070B14",
  gold: "#FFC83D",
  gold2: "#FF9F1C",
  green: "#22E08A",
  red: "#FF4D5E",
  cyan: "#4CC9F0",
  white: "#FFFFFF",
  mute: "#8A94AD",
  card: "rgba(255,255,255,0.06)",
  line: "rgba(255,255,255,0.14)",
};
const FONT =
  '"Inter","SF Pro Display","Segoe UI",system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif';

/* ───────────────────────── Script / timeline ───────────────────────── */

type Cap = [string, number];
const SCENES: {id: string; caps: Cap[]}[] = [
  {
    id: "hook",
    caps: [
      ["Gold prices are falling right now.", 2.6],
      ["But does that mean gold is a bad investment?", 3.0],
      ["And if it keeps falling, is it bound to go up tomorrow?", 3.8],
    ],
  },
  {
    id: "coin",
    caps: [
      ["Let's understand something interesting about probability.", 3.6],
      ["Imagine flipping a coin.", 2.0],
      ["You get tails five times in a row.", 2.6],
      ["What are the chances of getting heads next?", 3.0],
      ["Still fifty-fifty!", 1.8],
      ["The coin doesn't remember what happened before.", 3.2],
      ["Every flip is independent.", 2.0],
    ],
  },
  {
    id: "fallacy",
    caps: [
      ["This is called the gambler's fallacy.", 2.6],
      [
        "Thinking that just because something happened several times, the opposite must happen next.",
        5.4,
      ],
      ["And investors make this mistake too.", 2.6],
    ],
  },
  {
    id: "stocks",
    caps: [
      ["You buy five stocks, and all five go down.", 3.4],
      ["Does that mean the next stock you buy will go up?", 3.4],
      ["Not necessarily.", 1.6],
    ],
  },
  {
    id: "hundred",
    caps: [
      ["But here's where things get interesting.", 2.4],
      [
        "Instead of looking at just five stocks, imagine studying a hundred different stocks.",
        5.0,
      ],
      ["You get a much bigger picture.", 2.2],
      ["Some go up, some go down.", 2.0],
      [
        "And you can start understanding which stocks and strategies perform better over time.",
        4.8,
      ],
    ],
  },
  {
    id: "habits",
    caps: [
      [
        "That's why researching more stocks, spreading your investments, and limiting your losses with stop-losses can be important.",
        7.0,
      ],
    ],
  },
  {
    id: "gold",
    caps: [
      ["Now think about gold.", 1.6],
      ["Its price can fall today, rise tomorrow, and fall again next month.", 4.0],
      [
        "But when you look at decades of history, gold has generally moved upwards in terms of its price.",
        5.4,
      ],
      ["It doesn't mean gold will always go up.", 2.6],
      ["It means the bigger picture can look very different from what you see today.", 4.2],
    ],
  },
  {
    id: "point",
    caps: [
      ["And that's the point.", 1.8],
      ["Don't judge the market by a few days or a handful of stocks.", 3.6],
      ["Look at the bigger picture.", 2.0],
    ],
  },
  {
    id: "cta",
    caps: [
      [
        "OptionXi helps you research stocks in depth, with screeners, scanners and AI-powered analysis.",
        5.4,
      ],
      ["Stop guessing. Start researching.", 2.4],
      ["Download OptionXi for free on the Play Store.", 3.0],
      ["For educational purposes only. Not financial advice.", 3.0],
    ],
  },
];

type TLCap = {text: string; from: number; dur: number};
const buildTimeline = () => {
  let f = 0;
  const caps: TLCap[] = [];
  const scenes = SCENES.map((s) => {
    const from = f;
    s.caps.forEach(([text, d]) => {
      const dur = Math.round(d * PACE * FPS);
      caps.push({text, from: f, dur});
      f += dur;
    });
    return {id: s.id, from, dur: f - from};
  });
  return {scenes, caps, total: f};
};
const TL = buildTimeline();

export const config = {
  durationInFrames: TL.total,
  fps: FPS,
  width: 1080,
  height: 1920,
};

/* ───────────────────────────── Helpers ───────────────────────────── */

const CAP_H = 330;
const clampOpt = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);

const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Local-time animation helper. Times are in "nominal seconds" (PACE-independent). */
const useAnim = () => {
  const f = useCurrentFrame();
  const t = f / (FPS * PACE);
  const pop = (at: number, damping = 12) =>
    spring({
      frame: f - at * FPS * PACE,
      fps: FPS,
      config: {damping, stiffness: 150, mass: 0.8},
    });
  const ramp = (a: number, b: number, eased = true) =>
    interpolate(t, [a, b], [0, 1], {
      ...clampOpt,
      easing: eased ? ease : undefined,
    });
  return {f, t, pop, ramp};
};

const col: React.CSSProperties = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
};
const absAt = (top: number): React.CSSProperties => ({
  position: "absolute",
  left: 0,
  right: 0,
  top,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
});
const card: React.CSSProperties = {
  background: C.card,
  border: `1px solid ${C.line}`,
  borderRadius: 36,
};

type PopFrom = "scale" | "up" | "left" | "right" | "slam";
const Pop: React.FC<{
  at: number;
  until?: number;
  from?: PopFrom;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({at, until, from = "scale", style, children}) => {
  const {t, pop, ramp} = useAnim();
  if (t < at || (until !== undefined && t >= until)) return null;
  const p = pop(at, from === "slam" ? 9 : 12);
  const out = until !== undefined ? 1 - ramp(until - 0.25, until, false) : 1;
  let transform = "";
  if (from === "scale") transform = `scale(${0.6 + 0.4 * p})`;
  if (from === "up") transform = `translateY(${(1 - p) * 70}px)`;
  if (from === "left") transform = `translateX(${(1 - p) * -140}px)`;
  if (from === "right") transform = `translateX(${(1 - p) * 140}px)`;
  if (from === "slam") transform = `scale(${1 + (1 - p) * 1.6}) rotate(-4deg)`;
  return (
    <div style={{opacity: Math.min(1, p * 1.6) * out, transform, ...style}}>
      {children}
    </div>
  );
};

const Chip: React.FC<{
  color: string;
  pulse?: boolean;
  children: React.ReactNode;
  size?: number;
}> = ({color, pulse, children, size = 36}) => {
  const {t} = useAnim();
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 16,
        padding: "12px 28px",
        borderRadius: 999,
        background: `${color}22`,
        border: `2px solid ${color}`,
        color,
        fontSize: size,
        fontWeight: 900,
        letterSpacing: 2,
      }}
    >
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: 99,
          background: color,
          transform: pulse ? `scale(${1 + 0.35 * Math.sin(t * 8)})` : undefined,
        }}
      />
      {children}
    </div>
  );
};

const Arrow: React.FC<{up?: boolean; size?: number; color: string}> = ({
  up,
  size = 44,
  color,
}) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <polygon
      points={up ? "20,6 36,32 4,32" : "20,34 36,8 4,8"}
      fill={color}
      strokeLinejoin="round"
    />
  </svg>
);

const GoldBar: React.FC<{size?: number}> = ({size = 120}) => (
  <svg width={size} height={size * 0.7} viewBox="0 0 120 84">
    <defs>
      <linearGradient id="gbar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFE38A" />
        <stop offset="1" stopColor="#F2A30F" />
      </linearGradient>
    </defs>
    <polygon points="22,10 98,10 118,70 2,70" fill="url(#gbar)" />
    <polygon points="2,70 118,70 118,80 2,80" fill="#B9770E" />
    <polygon points="30,18 90,18 100,34 20,34" fill="#FFF3C4" opacity=".6" />
  </svg>
);

/** A coin. angleDeg: cos>=0 shows "T", cos<0 shows "H". */
const Coin: React.FC<{
  size: number;
  angleDeg?: number;
  label?: string;
  tint?: string;
}> = ({size, angleDeg = 0, label, tint = C.gold}) => {
  const cos = Math.cos((angleDeg * Math.PI) / 180);
  const face = label ?? (cos >= 0 ? "T" : "H");
  const sx = Math.max(0.05, Math.abs(cos));
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        transform: `scaleX(${label ? 1 : sx})`,
        background: `radial-gradient(circle at 35% 30%, #FFF1B0 0%, ${tint} 45%, #C9840A 100%)`,
        border: `${size * 0.05}px solid #FFE38A`,
        boxShadow: `0 ${size * 0.08}px ${size * 0.25}px rgba(255,170,0,.35)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: size * 0.72,
          height: size * 0.72,
          borderRadius: "50%",
          border: `${size * 0.025}px dashed rgba(120,70,0,.55)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: size * 0.42,
          fontWeight: 900,
          color: "#7A4B00",
        }}
      >
        {face}
      </div>
    </div>
  );
};

/* ───────────────────────── Background / HUD ───────────────────────── */

const PARTICLES = (() => {
  const r = mulberry32(5);
  return Array.from({length: 22}, () => ({
    x: r() * 1080,
    y: r() * 1920,
    s: 4 + r() * 10,
    sp: 0.3 + r() * 0.9,
    ph: r() * 6,
  }));
})();

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const d = f / FPS;
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 700px at ${30 + 10 * Math.sin(d * 0.4)}% ${
            18 + 5 * Math.cos(d * 0.3)
          }%, #1B2A5A 0%, transparent 62%), radial-gradient(900px 900px at ${
            75 + 8 * Math.cos(d * 0.35)
          }% 82%, #3A2A08 0%, transparent 62%), ${C.bg}`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)",
          backgroundSize: "90px 90px",
          backgroundPosition: `0 ${(f * 0.6) % 90}px`,
        }}
      />
      {PARTICLES.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: (p.y - d * 40 * p.sp + 3840) % 1920,
            width: p.s,
            height: p.s,
            borderRadius: 99,
            background: i % 3 === 0 ? C.gold : C.cyan,
            opacity: 0.12 + 0.1 * Math.sin(d * 2 + p.ph),
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const Header: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div style={{height: 76}}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          height: 64,
        }}
      >
        <div style={{display: "flex", alignItems: "center", gap: 14}}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              background: `linear-gradient(135deg, ${C.gold}, ${C.gold2})`,
            }}
          />
          <div style={{fontSize: 40, fontWeight: 900, letterSpacing: 0.5}}>
            Option<span style={{color: C.gold}}>Xi</span>
          </div>
        </div>
        <div style={{fontSize: 26, fontWeight: 800, color: C.mute, letterSpacing: 3}}>
          MARKETS × PROBABILITY
        </div>
      </div>
      <div style={{height: 6, borderRadius: 6, background: "rgba(255,255,255,.1)"}}>
        <div
          style={{
            height: 6,
            borderRadius: 6,
            width: `${(f / TL.total) * 100}%`,
            background: `linear-gradient(90deg, ${C.gold}, ${C.gold2})`,
          }}
        />
      </div>
    </div>
  );
};

/* ───────────────────────────── Captions ───────────────────────────── */

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cap = TL.caps.find((c) => f >= c.from && f < c.from + c.dur);
  if (!cap) return <div style={{height: CAP_H}} />;
  const local = f - cap.from;
  const p = local / cap.dur;
  const words = cap.text.split(" ");
  const lens = words.map((w) => w.length + 1);
  const total = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  let active = words.length - 1;
  for (let i = 0; i < words.length; i++) {
    acc += lens[i];
    if (p * 1.05 <= acc / total) {
      active = i;
      break;
    }
  }
  const enter = spring({frame: local, fps: FPS, config: {damping: 14, stiffness: 220}});
  const len = cap.text.length;
  const fs = len > 100 ? 46 : len > 70 ? 54 : len > 45 ? 62 : 72;
  return (
    <div style={{height: CAP_H, display: "flex", alignItems: "center", justifyContent: "center"}}>
      <div
        style={{
          textAlign: "center",
          fontSize: fs,
          fontWeight: 900,
          lineHeight: 1.2,
          transform: `scale(${0.92 + 0.08 * enter})`,
          opacity: Math.min(1, enter * 2),
          background: "rgba(5,8,18,.62)",
          padding: "22px 30px",
          borderRadius: 32,
          border: `1px solid ${C.line}`,
          textShadow: "0 4px 18px rgba(0,0,0,.6)",
        }}
      >
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              margin: "0 0.13em",
              color: i === active ? C.gold : i < active ? C.white : "rgba(255,255,255,.34)",
              transform: i === active ? "scale(1.08)" : "none",
            }}
          >
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};

/* ─────────────────────────── Scene 1 · Hook ─────────────────────────── */

const FALL = [100, 98.5, 99.2, 96.5, 97.3, 93.8, 94.6, 91, 92, 87.5, 88.8, 85, 85.9, 81.5, 83, 78.5, 79.4, 75];

const SceneHook: React.FC = () => {
  const {t, ramp} = useAnim();
  const W = 860;
  const H = 280;
  const mx = Math.max(...FALL);
  const mn = Math.min(...FALL);
  const pts = FALL.map((v, i) => [(i / (FALL.length - 1)) * W, 20 + ((mx - v) / (mx - mn)) * (H - 40)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const prog = ramp(0.8, 3.6, false);
  const last = pts[pts.length - 1];
  const pct = (-3.1 * ramp(0.8, 3.6)).toFixed(1);
  return (
    <div style={{...col, gap: 24}}>
      <Pop at={0} from="up">
        <Chip color={C.red} pulse>
          GOLD IS FALLING
        </Chip>
      </Pop>
      <Pop at={0.3} from="up" style={{width: "100%"}}>
        <div style={{...card, padding: "22px 34px", display: "flex", alignItems: "center", justifyContent: "space-between"}}>
          <div style={{display: "flex", alignItems: "center", gap: 24}}>
            <GoldBar size={130} />
            <div>
              <div style={{fontSize: 64, fontWeight: 900}}>GOLD</div>
              <div style={{fontSize: 30, color: C.mute, fontWeight: 700}}>XAU / USD</div>
            </div>
          </div>
          <div style={{display: "flex", alignItems: "center", gap: 14, fontSize: 84, fontWeight: 900, color: C.red}}>
            <Arrow color={C.red} size={56} />
            {pct}%
          </div>
        </div>
      </Pop>
      <Pop at={0.6} from="scale" style={{width: "100%"}}>
        <div style={{...card, padding: 20}}>
          <svg width="100%" viewBox={`0 0 ${W} ${H}`}>
            <defs>
              <linearGradient id="fallArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={C.red} stopOpacity=".35" />
                <stop offset="1" stopColor={C.red} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((g) => (
              <line key={g} x1={0} x2={W} y1={H * g} y2={H * g} stroke="rgba(255,255,255,.08)" strokeDasharray="8 10" />
            ))}
            <path d={`${d} L${W} ${H} L0 ${H} Z`} fill="url(#fallArea)" opacity={prog} />
            <path d={d} fill="none" stroke={C.red} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog} />
            {prog >= 1 && <circle cx={last[0]} cy={last[1]} r={14 + 5 * Math.sin(t * 8)} fill={C.red} />}
          </svg>
        </div>
      </Pop>
      <Pop at={2.6} from="up" style={{width: "100%"}}>
        <div style={{...card, border: `2px solid ${C.red}`, padding: "24px 36px", fontSize: 58, fontWeight: 900}}>
          <span style={{color: C.red}}>Q1 </span>Bad investment?
        </div>
      </Pop>
      <Pop at={5.6} from="up" style={{width: "100%"}}>
        <div style={{...card, border: `2px solid ${C.gold}`, padding: "24px 36px", fontSize: 58, fontWeight: 900}}>
          <span style={{color: C.gold}}>Q2 </span>Bounce back tomorrow?
        </div>
      </Pop>
    </div>
  );
};

/* ─────────────────────────── Scene 2 · Coin ─────────────────────────── */

const SceneCoin: React.FC = () => {
  const {t, ramp} = useAnim();
  const rowDim = t >= 13 ? 0.45 : 1;
  const slots = [0, 1, 2, 3, 4, 5];
  return (
    <div style={{position: "relative", width: "100%", height: "100%"}}>
      <div style={absAt(0)}>
        <Pop at={0} from="up">
          <Chip color={C.cyan}>PROBABILITY 101</Chip>
        </Pop>
      </div>

      {/* Big spinning coin */}
      <div style={absAt(190)}>
        <Pop at={0.2} until={5.6}>
          <div style={{transform: `translateY(${-Math.abs(Math.sin(t * 3)) * 90}px)`}}>
            <Coin size={320} angleDeg={t * 540} />
          </div>
        </Pop>
      </div>

      {/* Row of 5 tails + ? */}
      <div style={{...absAt(150), flexDirection: "row", justifyContent: "center", gap: 14, opacity: rowDim}}>
        {slots.map((i) => {
          const start = 5.8 + i * 0.5;
          if (i < 5) {
            const p = ramp(start, start + 0.5);
            if (t < start)
              return <div key={i} style={{width: 130, height: 130, borderRadius: 99, border: `3px dashed ${C.line}`}} />;
            return (
              <div key={i} style={{transform: `translateY(${-Math.sin(Math.PI * p) * 70}px)`}}>
                <Coin size={130} angleDeg={(1 - p) * 720} />
              </div>
            );
          }
          if (t < 8.2)
            return <div key={i} style={{width: 130, height: 130, borderRadius: 99, border: `3px dashed ${C.line}`}} />;
          const p = Math.min(1, ramp(8.2, 8.7));
          return (
            <div key={i} style={{transform: `scale(${p * (1 + 0.06 * Math.sin(t * 9))})`}}>
              <Coin size={130} label="?" tint={C.cyan} />
            </div>
          );
        })}
      </div>
      <div style={absAt(310)}>
        <Pop at={7.6} from="up">
          <div style={{fontSize: 46, fontWeight: 900, color: C.gold, letterSpacing: 2}}>TAILS × 5 … AND NEXT?</div>
        </Pop>
      </div>

      {/* Panels */}
      <div style={absAt(420)}>
        <Pop at={8.4} until={11.2}>
          <div style={{textAlign: "center"}}>
            <div style={{fontSize: 52, color: C.mute, fontWeight: 800, letterSpacing: 4}}>NEXT FLIP</div>
            <div style={{fontSize: 190, fontWeight: 900, color: C.cyan, lineHeight: 1}}>HEADS?</div>
          </div>
        </Pop>
        <Pop at={11.2} until={13} style={{width: "100%"}}>
          <div style={{display: "flex", gap: 20, width: "100%"}}>
            {[
              {k: "HEADS", c: C.cyan},
              {k: "TAILS", c: C.gold},
            ].map((b) => (
              <div key={b.k} style={{flex: 1, ...card, padding: 28, textAlign: "center"}}>
                <div style={{fontSize: 42, fontWeight: 900, color: b.c, letterSpacing: 3}}>{b.k}</div>
                <div style={{fontSize: 120, fontWeight: 900}}>{Math.round(50 * ramp(11.3, 12.1))}%</div>
                <div style={{height: 22, borderRadius: 22, background: "rgba(255,255,255,.1)"}}>
                  <div style={{height: 22, borderRadius: 22, width: `${50 * ramp(11.3, 12.1) * 2}%`, background: b.c}} />
                </div>
              </div>
            ))}
          </div>
        </Pop>
        <Pop at={13} until={16.2}>
          <div style={{...card, padding: "36px 40px", textAlign: "center"}}>
            <div style={{fontSize: 90, fontWeight: 900, color: C.red}}>NO MEMORY</div>
            <div style={{fontSize: 44, color: C.mute, fontWeight: 700, marginTop: 8}}>Past flips ≠ future flips</div>
          </div>
        </Pop>
        <Pop at={16.2}>
          <div style={{...card, border: `2px solid ${C.green}`, padding: "34px 40px", textAlign: "center"}}>
            <div style={{fontSize: 76, fontWeight: 900, color: C.green}}>INDEPENDENT</div>
            <div style={{fontSize: 40, color: C.mute, fontWeight: 700, marginTop: 8}}>Flip 6 ignores flips 1 – 5</div>
          </div>
        </Pop>
      </div>
    </div>
  );
};

/* ───────────────────────── Scene 3 · Fallacy ───────────────────────── */

const SceneFallacy: React.FC = () => {
  const {t, ramp} = useAnim();
  return (
    <div style={{position: "relative", width: "100%", height: "100%"}}>
      <div style={absAt(10)}>
        <Pop at={0} from="slam">
          <div
            style={{
              border: `10px solid ${C.gold}`,
              color: C.gold,
              padding: "20px 40px",
              borderRadius: 24,
              fontSize: 88,
              fontWeight: 900,
              textAlign: "center",
              lineHeight: 1.05,
              background: "rgba(255,200,61,.08)",
            }}
          >
            THE GAMBLER'S
            <br />
            FALLACY
          </div>
        </Pop>
      </div>

      <div style={absAt(400)}>
        <Pop at={2.6} until={8.0} style={{width: "100%"}}>
          <div style={{...card, padding: "36px 30px", position: "relative"}}>
            <div style={{display: "flex", alignItems: "center", justifyContent: "center", gap: 18}}>
              <div style={{display: "flex", gap: 6}}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Coin key={i} size={84} angleDeg={0} />
                ))}
              </div>
              <div style={{fontSize: 70, color: C.mute, fontWeight: 900}}>→</div>
              <Coin size={110} angleDeg={180} />
            </div>
            <div style={{textAlign: "center", fontSize: 46, fontWeight: 800, marginTop: 24}}>
              "Heads is <span style={{color: C.gold}}>due</span> now!"
            </div>
            {/* red cross */}
            <svg style={{position: "absolute", inset: 0}} width="100%" height="100%" viewBox="0 0 900 300" preserveAspectRatio="none">
              <line x1="40" y1="30" x2="860" y2="270" stroke={C.red} strokeWidth="14" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(5.0, 5.5)} />
              <line x1="860" y1="30" x2="40" y2="270" stroke={C.red} strokeWidth="14" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(5.4, 5.9)} />
            </svg>
          </div>
        </Pop>
        <Pop at={5.8} until={8.0} from="slam" style={{marginTop: 30}}>
          <div style={{fontSize: 80, fontWeight: 900, color: C.red, border: `8px solid ${C.red}`, padding: "6px 36px", borderRadius: 20}}>WRONG</div>
        </Pop>

        <Pop at={8.0} style={{width: "100%"}}>
          <div style={{...card, padding: "34px 30px", textAlign: "center"}}>
            <div style={{fontSize: 52, fontWeight: 900, color: C.mute, letterSpacing: 3}}>INVESTORS DO IT TOO</div>
            <svg width="100%" viewBox="0 0 860 300" style={{marginTop: 10}}>
              {[0, 1, 2, 3, 4].map((i) => {
                const show = ramp(8.2 + i * 0.25, 8.5 + i * 0.25);
                const top = 40 + i * 26;
                return (
                  <g key={i} opacity={show}>
                    <line x1={80 + i * 130} x2={80 + i * 130} y1={top - 20} y2={top + 150} stroke={C.red} strokeWidth="6" />
                    <rect x={50 + i * 130} y={top} width={60} height={110} rx={8} fill={C.red} />
                  </g>
                );
              })}
              <g opacity={ramp(9.7, 10.1)}>
                <rect x={700} y={40} width={60} height={150} rx={8} fill="none" stroke={C.gold} strokeWidth="6" strokeDasharray="14 10" />
                <text x={730} y={140} textAnchor="middle" fontSize="70" fontWeight="900" fill={C.gold}>?</text>
              </g>
            </svg>
          </div>
        </Pop>
      </div>
    </div>
  );
};

/* ───────────────────────── Scene 4 · Five stocks ───────────────────────── */

const SceneStocks: React.FC = () => {
  const {t} = useAnim();
  const names = ["A", "B", "C", "D", "E"];
  const drops = [-4.2, -2.8, -5.1, -3.4, -1.9];
  return (
    <div style={{position: "relative", width: "100%", height: "100%"}}>
      <div style={absAt(0)}>
        <Pop at={0} from="up">
          <Chip color={C.red}>5 STOCKS · ALL RED</Chip>
        </Pop>
      </div>
      <div style={{...absAt(100), flexDirection: "row", gap: 16, justifyContent: "center"}}>
        {names.map((n, i) => (
          <Pop key={n} at={0.3 + i * 0.55} from="up">
            <div style={{...card, width: 172, height: 270, borderColor: C.red, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12}}>
              <div style={{fontSize: 34, color: C.mute, fontWeight: 800, letterSpacing: 2}}>STOCK {n}</div>
              <Arrow color={C.red} size={80} />
              <div style={{fontSize: 46, fontWeight: 900, color: C.red}}>{drops[i]}%</div>
            </div>
          </Pop>
        ))}
      </div>

      <div style={absAt(450)}>
        <Pop at={3.4} from="up">
          <div style={{...card, width: 640, height: 330, borderColor: C.gold, borderWidth: 3, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"}}>
            <div style={{fontSize: 42, color: C.mute, fontWeight: 800, letterSpacing: 4}}>NEXT STOCK</div>
            <div style={{fontSize: 190, fontWeight: 900, color: C.gold, lineHeight: 1.05, transform: `scale(${1 + 0.06 * Math.sin(t * 8)})`}}>?</div>
            <div style={{display: "flex", gap: 30, opacity: 0.8}}>
              <Arrow up color={C.green} size={50} />
              <Arrow color={C.red} size={50} />
            </div>
          </div>
        </Pop>
      </div>
      <div style={absAt(560)}>
        <Pop at={6.8} from="slam">
          <div style={{fontSize: 80, fontWeight: 900, color: C.red, background: "rgba(7,11,20,.88)", border: `8px solid ${C.red}`, borderRadius: 20, padding: "10px 34px", textAlign: "center", lineHeight: 1.1}}>
            NOT
            <br />
            NECESSARILY
          </div>
        </Pop>
      </div>
    </div>
  );
};

/* ───────────────────────── Scene 5 · 100 stocks ───────────────────────── */

const CELLS = (() => {
  const r = mulberry32(42);
  return Array.from({length: 100}, (_, i) => {
    const v = i < 5 ? -(0.4 + r() * 0.5) : (r() * 2 - 1) * 0.95 + 0.08;
    return Math.max(-1, Math.min(1, v));
  });
})();
const UP = CELLS.filter((v) => v > 0).length;

const SceneHundred: React.FC = () => {
  const {t, ramp} = useAnim();
  const count = t < 2.4 ? 5 : Math.round(5 + 95 * ramp(2.4, 7.2));
  const dimP = ramp(11.6, 12.4);
  const cs = 68;
  const gap = 7;
  const phases: {a: number; b?: number; text: string; color: string}[] = [
    {a: 0, b: 2.4, text: "Just 5 stocks…", color: C.red},
    {a: 2.4, b: 7.4, text: "Now 100 different stocks", color: C.cyan},
    {a: 7.4, b: 9.6, text: "A much bigger picture", color: C.gold},
    {a: 9.6, b: 11.6, text: `${UP} go up · ${100 - UP} go down`, color: C.green},
    {a: 11.6, text: "Patterns start to emerge", color: C.gold},
  ];
  return (
    <div style={{position: "relative", width: "100%", height: "100%"}}>
      <div style={absAt(0)}>
        <div style={{fontSize: 96, fontWeight: 900, lineHeight: 1}}>
          <span style={{color: C.gold}}>{count}</span> stocks
        </div>
      </div>
      <div style={{...absAt(108), height: 60}}>
        {phases.map((p) => (
          <Pop key={p.a} at={p.a} until={p.b} style={{position: "absolute"}}>
            <Chip color={p.color} size={34}>
              {p.text}
            </Chip>
          </Pop>
        ))}
      </div>
      <div style={{...absAt(185), flexDirection: "row", flexWrap: "wrap", width: cs * 10 + gap * 9, left: "50%", right: "auto", transform: "translateX(-50%)", gap}}>
        {CELLS.map((v, i) => {
          const rank = (i * 37) % 100;
          const at = i < 5 ? 0.2 + i * 0.3 : 2.4 + (rank / 100) * 4.8;
          const p = ramp(at, at + 0.3);
          const top = v > 0.72;
          const base = v > 0 ? `rgba(34,224,138,${0.35 + 0.65 * v})` : `rgba(255,77,94,${0.35 + 0.65 * -v})`;
          const bg = top && t >= 11.6 ? C.gold : base;
          return (
            <div
              key={i}
              style={{
                width: cs,
                height: cs,
                borderRadius: 16,
                background: bg,
                transform: `scale(${p})`,
                opacity: t >= 11.6 && !top ? 1 - 0.78 * dimP : p,
                boxShadow: t >= 11.6 && top ? `0 0 ${30 * dimP}px ${C.gold}` : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

/* ───────────────────────── Scene 6 · Habits ───────────────────────── */

const IconSearch: React.FC = () => (
  <svg width="120" height="120" viewBox="0 0 100 100">
    <circle cx="42" cy="42" r="26" fill="none" stroke={C.cyan} strokeWidth="9" />
    <line x1="62" y1="62" x2="88" y2="88" stroke={C.cyan} strokeWidth="11" strokeLinecap="round" />
  </svg>
);
const IconSpread: React.FC = () => {
  const circ = 2 * Math.PI * 30;
  const segs = [
    {len: 90, off: 0, c: C.gold},
    {len: 60, off: 90, c: C.green},
    {len: circ - 150, off: 150, c: C.cyan},
  ];
  return (
    <svg width="120" height="120" viewBox="0 0 100 100">
      <g transform="rotate(-90 50 50)">
        {segs.map((s, i) => (
          <circle key={i} cx="50" cy="50" r="30" fill="none" stroke={s.c} strokeWidth="30" strokeDasharray={`${s.len - 2} ${circ - s.len + 2}`} strokeDashoffset={-s.off} />
        ))}
      </g>
    </svg>
  );
};
const IconStop: React.FC = () => (
  <svg width="120" height="120" viewBox="0 0 100 100">
    <polyline points="8,20 30,34 48,28 70,62 92,70" fill="none" stroke={C.mute} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="6" y1="60" x2="94" y2="60" stroke={C.red} strokeWidth="7" strokeDasharray="12 8" />
    <circle cx="70" cy="62" r="9" fill={C.red} />
  </svg>
);

const SceneHabits: React.FC = () => {
  const items = [
    {at: 0.4, icon: <IconSearch />, title: "Research more stocks", sub: "A bigger sample, a clearer view", c: C.cyan},
    {at: 2.7, icon: <IconSpread />, title: "Spread your investments", sub: "Don't rely on a single bet", c: C.gold},
    {at: 4.7, icon: <IconStop />, title: "Use stop-losses", sub: "Limit the damage of a bad call", c: C.red},
  ];
  return (
    <div style={{...col, gap: 30}}>
      <Pop at={0} from="up">
        <Chip color={C.gold}>WHY IT MATTERS</Chip>
      </Pop>
      {items.map((it) => (
        <Pop key={it.title} at={it.at} from="right" style={{width: "100%"}}>
          <div style={{...card, borderColor: it.c, borderWidth: 3, padding: "30px 34px", display: "flex", alignItems: "center", gap: 34}}>
            {it.icon}
            <div>
              <div style={{fontSize: 56, fontWeight: 900, lineHeight: 1.1}}>{it.title}</div>
              <div style={{fontSize: 34, color: C.mute, fontWeight: 700, marginTop: 8}}>{it.sub}</div>
            </div>
          </div>
        </Pop>
      ))}
    </div>
  );
};

/* ───────────────────────── Scene 7 · Gold chart ───────────────────────── */

const N = 121;
const GOLD = (() => {
  const r = mulberry32(11);
  const a: number[] = [];
  let v = 100;
  for (let i = 0; i < N; i++) {
    v *= 1 + 0.018 + (r() - 0.5) * 0.09;
    if (i >= 105) v *= 0.975;
    a.push(v);
  }
  return a;
})();

const SceneGold: React.FC = () => {
  const {t, ramp} = useAnim();
  const W = 900;
  const H = 520;
  const s = 100 * (1 - ramp(5.6, 9.2));
  const i0 = Math.ceil(s);
  const lo = Math.floor(s);
  const vS = lo === i0 ? GOLD[i0] : GOLD[lo] + (GOLD[i0] - GOLD[lo]) * (s - lo);
  const series: {i: number; v: number}[] = [];
  if (lo !== i0) series.push({i: s, v: vS});
  for (let i = i0; i < N; i++) series.push({i, v: GOLD[i]});
  const vals = series.map((p) => p.v);
  const mx = Math.max(...vals);
  const mn = Math.min(...vals);
  const pad = (mx - mn) * 0.1;
  const X = (i: number) => ((i - s) / (N - 1 - s)) * W;
  const Y = (v: number) => H - 30 - ((v - (mn - pad)) / (mx - mn + pad * 2)) * (H - 60);
  const d = series.map((p, k) => `${k ? "L" : "M"}${X(p.i).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(" ");
  const endX = X(N - 1);
  const endY = Y(GOLD[N - 1]);
  const reveal = ramp(1.0, 2.6);
  const trendP = ramp(9.6, 11.0);
  const trendY0 = Y(GOLD[0]);
  const trendY1 = Y(Math.max(...GOLD.slice(95)));
  return (
    <div style={{position: "relative", width: "100%", height: "100%"}}>
      <div style={{...absAt(0), flexDirection: "row", gap: 24, justifyContent: "center", alignItems: "center"}}>
        <Pop at={0} from="left">
          <GoldBar size={150} />
        </Pop>
        <Pop at={0.1} from="right">
          <div style={{fontSize: 84, fontWeight: 900}}>
            Now, <span style={{color: C.gold}}>gold</span>
          </div>
        </Pop>
      </div>

      <div style={{...absAt(190), height: 70}}>
        <Pop at={1.6} until={5.6} style={{position: "absolute"}}>
          <Chip color={C.red}>THE SHORT TERM</Chip>
        </Pop>
        <Pop at={5.6} until={9.4} style={{position: "absolute"}}>
          <Chip color={C.cyan}>ZOOMING OUT…</Chip>
        </Pop>
        <Pop at={9.4} until={13.6} style={{position: "absolute"}}>
          <Chip color={C.green}>DECADES OF HISTORY</Chip>
        </Pop>
        <Pop at={13.6} style={{position: "absolute"}}>
          <Chip color={C.gold}>THE BIGGER PICTURE</Chip>
        </Pop>
      </div>

      <div style={{...absAt(290), width: "100%"}}>
        <Pop at={0.8} from="up" style={{width: "100%"}}>
          <div style={{...card, padding: 20}}>
            <svg width="100%" viewBox={`0 0 ${W} ${H}`}>
              <defs>
                <linearGradient id="goldArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={C.gold} stopOpacity=".4" />
                  <stop offset="1" stopColor={C.gold} stopOpacity="0" />
                </linearGradient>
                <clipPath id="goldClip">
                  <rect x="0" y="0" width={W * reveal} height={H} />
                </clipPath>
              </defs>
              {[0.25, 0.5, 0.75].map((g) => (
                <line key={g} x1={0} x2={W} y1={H * g} y2={H * g} stroke="rgba(255,255,255,.08)" strokeDasharray="8 10" />
              ))}
              <g clipPath="url(#goldClip)">
                <path d={`${d} L${W} ${H} L0 ${H} Z`} fill="url(#goldArea)" />
                <path d={d} fill="none" stroke={C.gold} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
              </g>
              {trendP > 0 && (
                <line x1={0} y1={trendY0} x2={W * trendP} y2={trendY0 + (trendY1 - trendY0) * trendP} stroke={C.green} strokeWidth={6} strokeDasharray="16 12" strokeLinecap="round" />
              )}
              {reveal >= 1 && (
                <>
                  <circle cx={endX} cy={endY} r={11 + 4 * Math.sin(t * 8)} fill={C.red} />
                  {t >= 9.4 && (
                    <text x={Math.min(endX, W - 130)} y={endY - 34} textAnchor="middle" fontSize="38" fontWeight="900" fill={C.red}>
                      YOU ARE HERE
                    </text>
                  )}
                </>
              )}
            </svg>
          </div>
        </Pop>
      </div>
    </div>
  );
};

/* ───────────────────────── Scene 8 · The point ───────────────────────── */

const ScenePoint: React.FC = () => {
  const {t, ramp} = useAnim();
  const cx = 480;
  const cy = 520;
  const box = (w: number, h: number): React.CSSProperties => ({
    position: "absolute",
    left: cx - w / 2,
    top: cy - h / 2,
    width: w,
    height: h,
    borderRadius: 40,
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    paddingTop: 22,
    fontSize: 36,
    fontWeight: 900,
    letterSpacing: 3,
  });
  const line = "M60 640 L200 560 L260 600 L420 430 L520 480 L700 300 L840 220";
  return (
    <div style={{position: "relative", width: "100%", height: "100%"}}>
      <div style={absAt(0)}>
        <Pop at={0} from="slam">
          <div style={{fontSize: 84, fontWeight: 900, color: C.gold}}>THAT'S THE POINT</div>
        </Pop>
      </div>
      <Pop at={5.4} style={{...box(900, 780), top: cy - 390 + 20, border: `4px solid ${C.green}`, background: "rgba(34,224,138,.07)", color: C.green, boxShadow: `0 0 ${30 + 14 * Math.sin(t * 5)}px rgba(34,224,138,.35)`}}>
        BIGGER PICTURE
      </Pop>
      <svg style={{position: "absolute", left: 0, top: 0, opacity: ramp(5.8, 6.2)}} width="960" height="920" viewBox="0 0 960 920">
        <path d={line} fill="none" stroke={C.gold} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(5.8, 7.4)} transform="translate(30 150)" />
      </svg>
      <Pop at={2.0} style={{...box(580, 500), top: cy - 250 + 20, border: `4px solid ${C.gold}`, background: "rgba(7,11,20,.8)", color: C.gold}}>
        A HANDFUL OF STOCKS
      </Pop>
      <Pop at={0.4} style={{...box(300, 230), top: cy - 115 + 20, border: `4px solid ${C.red}`, background: "rgba(7,11,20,.92)", color: C.red, alignItems: "center", paddingTop: 0, textAlign: "center", lineHeight: 1.15}}>
        A FEW
        <br />
        DAYS
      </Pop>
    </div>
  );
};

/* ───────────────────────── Scene 9 · CTA ───────────────────────── */

const SceneCTA: React.FC = () => {
  const {t, ramp} = useAnim();
  const chips = [
    {at: 1.4, label: "Screeners", c: C.cyan},
    {at: 2.4, label: "Scanners", c: C.green},
    {at: 3.4, label: "AI Analysis", c: C.gold},
  ];
  return (
    <div style={{position: "relative", width: "100%", height: "100%"}}>
      <div style={absAt(10)}>
        <Pop at={0} from="slam">
          <div style={{fontSize: 150, fontWeight: 900, letterSpacing: -2, lineHeight: 1}}>
            Option<span style={{background: `linear-gradient(135deg, ${C.gold}, ${C.gold2})`, WebkitBackgroundClip: "text", color: "transparent"}}>Xi</span>
          </div>
        </Pop>
      </div>
      <div style={{...absAt(200), flexDirection: "row", gap: 16, justifyContent: "center"}}>
        {chips.map((c) => (
          <Pop key={c.label} at={c.at} from="up">
            <Chip color={c.c} size={34}>
              {c.label}
            </Chip>
          </Pop>
        ))}
      </div>

      <div style={absAt(330)}>
        <Pop at={5.4} until={7.8} style={{textAlign: "center"}}>
          <div style={{fontSize: 96, fontWeight: 900, position: "relative", display: "inline-block", color: C.mute}}>
            Stop guessing.
            <div style={{position: "absolute", left: 0, top: "52%", height: 10, background: C.red, borderRadius: 10, width: `${ramp(5.8, 6.4) * 100}%`}} />
          </div>
          <div style={{fontSize: 104, fontWeight: 900, color: C.green, opacity: ramp(6.6, 7.1), marginTop: 10}}>Start researching.</div>
        </Pop>
        <Pop at={7.8} from="up" style={{textAlign: "center"}}>
          <div style={{fontSize: 44, color: C.mute, fontWeight: 800, letterSpacing: 4, marginBottom: 26}}>DOWNLOAD FOR FREE</div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 26,
              padding: "34px 56px",
              borderRadius: 120,
              background: `linear-gradient(90deg, ${C.green}, ${C.cyan})`,
              color: "#04121A",
              fontSize: 62,
              fontWeight: 900,
              transform: `scale(${1 + 0.035 * Math.sin(t * 6)})`,
              boxShadow: `0 0 ${40 + 20 * Math.sin(t * 6)}px rgba(34,224,138,.45)`,
            }}
          >
            <svg width="70" height="70" viewBox="0 0 40 40">
              <polygon points="8,4 34,20 8,36" fill="#04121A" />
            </svg>
            Play Store
          </div>
        </Pop>
        <Pop at={10.8} from="up" style={{marginTop: 50}}>
          <div style={{...card, padding: "22px 34px", fontSize: 34, color: C.mute, fontWeight: 700, textAlign: "center"}}>
            For educational purposes only. Not financial advice.
          </div>
        </Pop>
      </div>
    </div>
  );
};

/* ───────────────────────────── Composition ───────────────────────────── */

const VIEWS: Record<string, React.FC> = {
  hook: SceneHook,
  coin: SceneCoin,
  fallacy: SceneFallacy,
  stocks: SceneStocks,
  hundred: SceneHundred,
  habits: SceneHabits,
  gold: SceneGold,
  point: ScenePoint,
  cta: SceneCTA,
};

const SceneShell: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const f = useCurrentFrame();
  const o = Math.min(
    interpolate(f, [0, 6], [0, 1], clampOpt),
    interpolate(f, [dur - 7, dur], [1, 0], clampOpt)
  );
  return (
    <AbsoluteFill style={{opacity: o, transform: `translateY(${(1 - o) * 18}px)`}}>
      {children}
    </AbsoluteFill>
  );
};

const ReelGoldGamblersFallacy: React.FC = () => {
  return (
    <AbsoluteFill style={{background: C.bg, fontFamily: FONT, color: C.white}}>
      <Background />
      {/* <Audio src={staticFile("vo/gold-gamblers-fallacy.mp3")} /> */}
      <SafeArea>
        <div style={{display: "flex", flexDirection: "column", width: "100%", height: "100%"}}>
          <Header />
          <div style={{flex: 1, position: "relative", marginTop: 14}}>
            {TL.scenes.map((s) => {
              const View = VIEWS[s.id];
              return (
                <Sequence key={s.id} from={s.from} durationInFrames={s.dur}>
                  <SceneShell dur={s.dur}>
                    <View />
                  </SceneShell>
                </Sequence>
              );
            })}
          </div>
          <Captions />
        </div>
      </SafeArea>
      <SafeGuide />
    </AbsoluteFill>
  );
};

export default ReelGoldGamblersFallacy;