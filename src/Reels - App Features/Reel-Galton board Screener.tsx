import React, {useMemo} from "react";
import {AbsoluteFill, Audio, Easing, Img, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {getSafe, SafeGuide} from "../shared/safe-area";

/**
 * GALTON BOARD x SCANNERS, v4 "one idea per cut"   (IG 1080x1920, 30fps, 2400 frames = 80s)
 *
 * TIMED TO galton-voice.mp3 (78.5s, forced-aligned word by word). Cuts sit ~3 frames before each scene's first word.
 *
 *   0     HOOK    question, then the lone ball falls in slow motion ("Watch this ball" 3.5s)
 *   297   BELL    "But drop a hundred balls..." hill builds
 *   484   RUNS    "Do it again..."  SMALL VERSIONS: 6 mini boards
 *   679   STOCKS  "The stock market works in a similar way..."  balls become tickers
 *   911   RIG     "That's where a stock scanner helps..."  volume, breakout, rest light up  [ink whip]
 *   1267  SCALE   "One scanner is a small nudge. Three... Five..."  SMALL VERSIONS: 1 / 3 / 5
 *   1595  WHY     "This works best on short timeframes..."  [blue whip]
 *   1863  PROOF   "In my test, seventy out of a hundred..."
 *   2120  CTA     "Want to try it? ... Download it now from the Play Store..."  [ink whip]
 *
 * Fonts (recommended): npm i @remotion/google-fonts, then in this file
 *   import {loadFont as loadSans} from "@remotion/google-fonts/InterTight"; loadSans();
 *   import {loadFont as loadSerif} from "@remotion/google-fonts/InstrumentSerif"; loadSerif();
 *   import {loadFont as loadMono} from "@remotion/google-fonts/JetBrainsMono"; loadMono();
 *
 * Root.tsx:
 *   import ReelGalton, {config as configGalton} from "./Reels - App Features/galton-board-scanner-v4";
 *   <Composition id="GaltonBoard" component={ReelGalton} {...configGalton} />
 *
 * Captions (top, 1-3 words): edit CAPS.  Syntax:  [boxed]   [_boxed serif_]   *bold*   _serif italic_
 */

export const config = {
  durationInFrames: 2400,
  fps: 30,
  width: 1080,
  height: 1920,
};

// ---------------------------------------------------------------- edit me
const TESTED_RIGHT = 70; // "70 out of 100" from your backtest
const TERM = "scanner"; // change to "screener" if that is the word the app uses
const TERMS = `${TERM}s`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const ROW_LABELS = ["Volume", "Breakout", "Momentum", "Support", "Trend", "Range", "Price", "Gap"];
const LOGO_URL = "https://optionxi.com/assets/images/logo_xi.png";
const VO_FILE = "audio/galtonboard-audio.mp3"; // put your single ElevenLabs mp3 in /public
const VO_ON = true; // set false to render silent
const TICKERS = ["TCS", "INFY", "HDFC", "RELIANCE"];

// ---------------------------------------------------------------- design tokens
const C = {
  bg: "#FDFDFD",
  grid: "#EFEFEF",
  ink: "#111111",
  muted: "#A3A3A8",
  grey: "#9A9A9E",
  peg: "#B9B6BD",
  slateD: "#6B6870",
  edge: "#E8E8EA",
  line: "#E4E0E2",
  blue: "#2F6FE4",
  bluePale: "#DDE7FB",
  blueL: "#8EB4F4",
  coral: "#E0805A",
  rust: "#B2563B",
  green: "#2FA36B",
  red: "#E5484D",
  white: "#FFFFFF",
};
const FONT = `"Inter Tight", "Inter", "SF Pro Display", "Segoe UI", system-ui, -apple-system, sans-serif`;
const SERIF = `"Instrument Serif", "Playfair Display", "Newsreader", Georgia, serif`;
const MONO = `"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace`;
const SH_CARD = "0 28px 60px rgba(17,17,17,0.10), 0 6px 14px rgba(17,17,17,0.06)";

// ---------------------------------------------------------------- timeline (frames)
const T = {hook: 0, bell: 297, runs: 484, coin: 679, rig: 911, scale: 1267, why: 1595, proof: 1863, cta: 2120, end: 2400};
const WIPES: [number, string][] = [
  [T.rig, C.ink],
  [T.why, C.blue],
  [T.cta, C.ink],
];

// ---------------------------------------------------------------- helpers
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const win = (f: number, a: number, b: number, i = 10, o = 10) => Math.max(0, Math.min(1, (f - a + 1) / i, (b - f) / o));
const CL = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const popE = Easing.out(Easing.back(1.8));
const pop = (f: number, s: number, len = 10) => interpolate(f, [s, s + len], [0, 1], {...CL, easing: popE});

const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const smoothPath = (pts: {x: number; y: number}[]) => {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6}, ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
  }
  return d;
};

// fair-board bin probabilities for 8 rows
const PMF = (() => {
  const r = 8;
  const a: number[] = [];
  let c = 1;
  for (let k = 0; k <= r; k++) {
    a.push(c / 256);
    c = (c * (r - k)) / (k + 1);
  }
  return a;
})();

// ---------------------------------------------------------------- small drawing pieces
const Chip: React.FC<{
  x: number;
  y: number;
  label: string;
  size?: number;
  fill?: string;
  color?: string;
  opacity?: number;
  scale?: number;
  rot?: number;
  mono?: boolean;
}> = ({x, y, label, size = 26, fill = C.white, color = C.ink, opacity = 1, scale = 1, rot = 0, mono}) => {
  const w = label.length * size * (mono ? 0.66 : 0.56) + 44;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <rect x={-w / 2} y={-size * 0.95} width={w} height={size * 1.9} rx={size} fill={fill} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
      <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={mono ? MONO : FONT} fontWeight={700} fontSize={size} fill={color}>
        {label}
      </text>
    </g>
  );
};

const Card: React.FC = () => <rect x={40} y={520} width={1000} height={830} rx={52} fill={C.white} opacity={0.97} filter="url(#cardShadow)" />;

// ---------------------------------------------------------------- cuts: punch-in entry, quick exit, optional whip
const Fx: React.FC<{f: number; a: number; b: number; children: React.ReactNode}> = ({f, a, b, children}) => {
  if (f < a || f >= b) return null;
  const e = Easing.out(Easing.cubic)(clamp01((f - a) / 9));
  const x = Easing.in(Easing.quad)(clamp01((f - (b - 4)) / 4));
  const s = (1.07 - 0.07 * e) * (1 - 0.03 * x);
  const op = clamp01((f - a + 1) / 3) * (1 - x);
  return (
    <g opacity={op} transform={`translate(540 1000) scale(${s}) translate(-540 -1000)`}>
      {children}
    </g>
  );
};

const Wipe: React.FC<{f: number; c: number; color: string}> = ({f, c, color}) => {
  const u = (f - (c - 7)) / 14;
  if (u < 0 || u > 1) return null;
  const x = -1900 + 3000 * Easing.inOut(Easing.cubic)(u);
  return <polygon points={`${x},-50 ${x + 1700},-50 ${x + 1500},1970 ${x - 200},1970`} fill={color} />;
};

// ---------------------------------------------------------------- GALTON: one engine, used big and small
type Cfg = {rows: number; dx: number; rowH: number; pegR: number; ballR: number; rf: number; entry: number; floor: number; bs: number};
const BIG: Cfg = {rows: 8, dx: 48, rowH: 62, pegR: 7, ballR: 11, rf: 9, entry: 10, floor: 688, bs: 6};
const FASTER: Cfg = {...BIG, rf: 5, entry: 6};
const RUNS: Cfg = {...BIG, rf: 6, entry: 7, bs: 11};
const SCALE: Cfg = {...BIG, rf: 5, entry: 6, bs: 9};

type Hero = {bits: number[]; d: number; sp: number};
type Ball = {i: number; d: number; sp: number; bits: number[]; bin: number; slot: number; total: number; hero: boolean; label?: string};

const binX = (b: number, c: Cfg) => (2 * b - c.rows) * c.dx;
const normTotal = (c: Cfg) => c.entry + (c.rows - 1) * c.rf + c.rf * 1.6;

// P(k ones) for a list of per-peg probabilities
const pbDist = (ps: number[]) => {
  let d = [1];
  for (const p of ps) {
    const n: number[] = Array(d.length + 1).fill(0);
    d.forEach((q, i) => {
      n[i] += q * (1 - p);
      n[i + 1] += q * p;
    });
    d = n;
  }
  return d;
};

const simulate = (c: Cfg, n: number, every: number, start: number, seed: number, pFn: (k: number, t: number) => number, hero: Hero | undefined, labels: string[], jitter = 1): Ball[] => {
  const rng = mulberry32(seed);
  const fill: number[] = Array(c.rows + 1).fill(0);
  const out: Ball[] = [];
  if (hero) {
    const bin = hero.bits.reduce((a, b) => a + b, 0);
    out.push({i: -1, d: hero.d, sp: hero.sp, bits: hero.bits, bin, slot: 0, total: normTotal(c) * hero.sp, hero: true});
  }

  // evenly spaced quantiles, shuffled so the drop order still looks random
  const order = Array.from({length: n}, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  for (let i = 0; i < n; i++) {
    const d = start + i * every;
    const ps = Array.from({length: c.rows}, (_, k) => pFn(k, d + c.entry + k * c.rf));

    // suf[k][j] = P(exactly j rights in pegs k..end)
    const suf: number[][] = Array(c.rows + 1);
    suf[c.rows] = [1];
    for (let k = c.rows - 1; k >= 0; k--) {
      const nx = suf[k + 1];
      const cur: number[] = Array(nx.length + 1).fill(0);
      nx.forEach((q, j) => {
        cur[j] += q * (1 - ps[k]);
        cur[j + 1] += q * ps[k];
      });
      suf[k] = cur;
    }

    // pick this ball's bin from its own distribution using its quantile
    const u = (order[i] + 0.5 + (rng() - 0.5) * jitter) / n;
    let acc = 0;
    let bin = c.rows;
    for (let b = 0; b <= c.rows; b++) {
      acc += suf[0][b];
      if (u < acc) {
        bin = b;
        break;
      }
    }

    // random path that ends in that bin
    const bits: number[] = [];
    let r = bin;
    for (let k = 0; k < c.rows; k++) {
      const denom = suf[k][r] ?? 0;
      const p1 = r > 0 && denom > 0 ? (ps[k] * (suf[k + 1][r - 1] ?? 0)) / denom : 0;
      const bit = rng() < p1 ? 1 : 0;
      bits.push(bit);
      r -= bit;
    }

    const slot = fill[bin]++;
    out.push({i, d, sp: 1, bits, bin, slot, total: normTotal(c), hero: false, label: labels[i]});
  }
  return out;
};

const ballPos = (b: Ball, t: number, c: Cfg) => {
  const u = (t - b.d) / b.sp;
  if (u < 0) return null;
  const ny = (k: number) => (k + 1) * c.rowH - (c.pegR + c.ballR);
  const landY = c.floor - b.slot * c.bs - c.ballR * 0.55;
  if (u < c.entry) {
    const q = u / c.entry;
    const y0 = -c.rowH * 0.55;
    return {x: 0, y: y0 + (ny(0) - y0) * q * q, landed: false};
  }
  let v = u - c.entry;
  let r = 0;
  for (let k = 0; k < c.rows; k++) {
    const last = k === c.rows - 1;
    const dur = last ? c.rf * 1.6 : c.rf;
    const r2 = r + b.bits[k];
    if (v <= dur) {
      const q = v / dur;
      const x0 = (2 * r - k) * c.dx;
      const x1 = (2 * r2 - (k + 1)) * c.dx;
      const y0 = ny(k);
      const y1 = last ? landY : ny(k + 1);
      const e = last ? q * q : q;
      return {x: x0 + (x1 - x0) * q, y: y0 + (y1 - y0) * e - c.rowH * 0.65 * q * (1 - q) * (last ? 0.25 : 1), landed: false};
    }
    v -= dur;
    r = r2;
  }
  return {x: (2 * r - c.rows) * c.dx, y: landY, landed: true};
};

type GProps = {
  t: number;
  cfg?: Cfg;
  n: number;
  every: number;
  start?: number;
  seed: number;
  pFn?: (k: number, t: number) => number;
  pKey?: string;
  tone?: "A" | "B";
  hero?: Hero;
  heroDot?: number;
  ghostN?: number;
  ghostOp?: number;
  labels?: string[];
  litRows?: number[];
  arrows?: boolean;
  showShift?: boolean;
  counter?: boolean;
  sideLabels?: number;
  dividers?: boolean;
  trail?: number;
  pegFlash?: boolean;
};
const FAIR = () => 0.5;

// local origin = ball spawn point, centered. Peg row k sits at y = (k+1)*rowH.
const Galton: React.FC<GProps> = ({t, cfg = BIG, n, every, start = 0, seed, pFn = FAIR, pKey = "fair", tone = "A", hero, heroDot, ghostN = 0, ghostOp = 1, labels = [], litRows = [], arrows = false, showShift = false, counter = false, sideLabels = 0, dividers = true, trail = 0, pegFlash = false}) => {
  const c = cfg;
  const balls = useMemo(() => simulate(c, n, every, start, seed, pFn, hero, labels), [c, n, every, start, seed, pKey, hero?.d, hero?.sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const cnt: number[] = Array(c.rows + 1).fill(0);
  let landed = 0;
  for (const b of balls) {
    if (b.hero) continue;
    const a = clamp01((t - (b.d + b.total)) / 6);
    cnt[b.bin] += a;
    landed += a;
  }
  const mean = landed > 0 ? cnt.reduce((a, q, b) => a + b * q, 0) / landed : c.rows / 2;
  const shift = landed >= 8 ? mean - c.rows / 2 : 0;
  const shiftOp = clamp01((shift - 0.2) / 0.4);
  const mx = binX(mean, c);

  const flash: number[][] = Array.from({length: c.rows}, (_, k) => Array(k + 1).fill(0));
  if (pegFlash) {
    for (const b of balls) {
      if (b.hero || t < b.d) continue;
      let r = 0;
      for (let k = 0; k < c.rows; k++) {
        const dt = t - (b.d + c.entry + k * c.rf);
        if (dt >= 0 && dt < 9) flash[k][r] = Math.max(flash[k][r], 1 - dt / 9);
        r += b.bits[k];
      }
    }
  }
  const flashCol = tone === "A" ? C.coral : C.blue;

  const heroBall = balls.find((b) => b.hero);
  const hp = heroBall ? ballPos(heroBall, t, c) : null;
  const heroEnd = heroBall ? heroBall.d + heroBall.total : 0;

  const bw = c.dx * 2 * 0.84;
  const ghostPts = [{x: binX(0, c) - c.dx, y: c.floor}, ...PMF.map((q, b) => ({x: binX(b, c), y: c.floor - q * ghostN * c.bs})), {x: binX(c.rows, c) + c.dx, y: c.floor}];

  return (
    <g>
      {dividers &&
        Array.from({length: c.rows + 2}).map((_, i) => (
          <line key={i} x1={binX(0, c) - c.dx + i * c.dx * 2} x2={binX(0, c) - c.dx + i * c.dx * 2} y1={c.floor - 126} y2={c.floor} stroke={C.line} strokeWidth={3} strokeLinecap="round" />
        ))}

      {/* fair outline */}
      {ghostN > 0 && <path d={smoothPath(ghostPts)} fill="none" stroke={C.slateD} strokeWidth={4} strokeDasharray="4 12" strokeLinecap="round" opacity={0.75 * ghostOp} />}

      {/* bars */}
      {cnt.map((q, b) => {
        const h = q * c.bs;
        if (h <= 0.5) return null;
        return <rect key={b} x={binX(b, c) - bw / 2} y={c.floor - h} width={bw} height={h} rx={10} fill={tone === "A" ? "url(#barA)" : "url(#barB)"} />;
      })}
      <line x1={binX(0, c) - c.dx - 6} x2={binX(c.rows, c) + c.dx + 6} y1={c.floor} y2={c.floor} stroke={C.ink} strokeWidth={6} strokeLinecap="round" opacity={0.85} />

      {sideLabels > 0 && (
        <g opacity={sideLabels}>
          <text x={-448} y={c.floor + 48} fontFamily={FONT} fontWeight={600} fontSize={28} fill={C.slateD}>
            ← stock falls
          </text>
          <text x={448} y={c.floor + 48} textAnchor="end" fontFamily={FONT} fontWeight={700} fontSize={28} fill={C.blue}>
            stock rises →
          </text>
        </g>
      )}

      {/* pegs */}
      {Array.from({length: c.rows}).map((_, k) => {
        const lit = litRows[k] ?? 0;
        return (
          <g key={k}>
            {Array.from({length: k + 1}).map((__, r) => {
              const x = (2 * r - k) * c.dx;
              const y = (k + 1) * c.rowH;
              const fl = flash[k][r];
              const base = interpolateColors(lit, [0, 1], [C.peg, C.blue]);
              return (
                <g key={r}>
                  {fl > 0 && <circle cx={x} cy={y} r={c.pegR + 4 + fl * 12} fill={flashCol} opacity={0.22 * fl} />}
                  <circle cx={x} cy={y} r={c.pegR * (1 + 0.5 * fl)} fill={fl > 0 ? interpolateColors(fl, [0, 1], [base, flashCol]) : base} />
                  <circle cx={x - 2} cy={y - 2} r={2.2} fill={C.white} opacity={0.6} />
                  {arrows && lit > 0 && <polygon points={`${x + 15},${y - 6} ${x + 26},${y} ${x + 15},${y + 6}`} fill={C.blue} opacity={lit * 0.9} />}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* shift marker */}
      {showShift && shiftOp > 0 && (
        <g opacity={shiftOp}>
          <line x1={0} x2={0} y1={c.floor - 130} y2={c.floor + 40} stroke={C.ink} strokeWidth={3} strokeDasharray="4 10" strokeLinecap="round" opacity={0.25} />
          <line x1={0} x2={mx - 14} y1={c.floor + 30} y2={c.floor + 30} stroke={C.blue} strokeWidth={6} strokeLinecap="round" />
          <polygon points={`${mx},${c.floor + 30} ${mx - 18},${c.floor + 19} ${mx - 18},${c.floor + 41}`} fill={C.blue} />
          <Chip x={mx / 2} y={c.floor + 82} label="pile slides right" size={24} color={C.blue} opacity={clamp01((shift - 0.5) / 0.4)} />
        </g>
      )}

      {/* balls */}
      {balls.map((b) => {
        const p = ballPos(b, t, c);
        if (!p) return null;
        let r = c.ballR * (b.hero ? 1.35 : 1);
        if (p.landed && !b.hero) {
          const a = clamp01((t - (b.d + b.total)) / 6);
          if (a >= 1) return null;
          r *= 1 - a;
        }
        const g = b.hero ? "url(#ballH)" : tone === "A" ? "url(#ballA)" : "url(#ballB)";
        return (
          <g key={b.i}>
            {trail > 0 && !p.landed && !b.hero &&
              Array.from({length: trail}).map((_, j) => {
                const q = ballPos(b, t - (j + 1) * 1.6, c);
                if (!q || q.landed) return null;
                return <circle key={j} cx={q.x} cy={q.y} r={r * (1 - 0.16 * (j + 1))} fill={tone === "A" ? C.coral : C.blue} opacity={0.26 / (j + 1)} />;
              })}
            {b.hero && !p.landed && <circle cx={p.x} cy={p.y} r={r + 10 + Math.sin(t / 4) * 3} fill="none" stroke={C.ink} strokeWidth={4} opacity={0.35} />}
            {b.hero && <ellipse cx={p.x} cy={p.y + r * 0.92} rx={r * 0.9} ry={r * 0.3} fill={C.ink} opacity={0.12} />}
            <circle cx={p.x} cy={p.y} r={r} fill={g} />
            <circle cx={p.x - r * 0.3} cy={p.y - r * 0.36} r={r * 0.28} fill={C.white} opacity={0.65} />
            {b.label && !p.landed && (
              <Chip x={p.x} y={p.y - 40} label={b.label} size={18} mono opacity={clamp01((p.y + 20) / 60) * clamp01((c.floor - 80 - p.y) / 60)} />
            )}
          </g>
        );
      })}

      {/* hook overlays riding the lone ball */}
      {hp && heroBall && (
        <g>
          <g opacity={win(t, 0, heroEnd - 18, 6, 12)}>
            <circle cx={hp.x} cy={hp.y - 56} r={24} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
            <text x={hp.x} y={hp.y - 45} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={32} fill={C.ink}>
              ?
            </text>
          </g>
          <g opacity={win(t, heroBall.d + 8, heroEnd - 26, 6, 10)}>
            <Chip x={hp.x - 96} y={hp.y} label="← 50%" size={20} color={C.slateD} />
            <Chip x={hp.x + 96} y={hp.y} label="50% →" size={20} color={C.slateD} />
          </g>
          <g opacity={clamp01((t - heroEnd) / 6)}>
            <Chip x={hp.x} y={c.floor - 90} label="this ball = luck" size={24} scale={pop(t, heroEnd)} />
          </g>
        </g>
      )}

      {/* match cut: the lone ball rides on top of its bar */}
      {heroDot !== undefined && (
        <g opacity={clamp01((t - 12) / 8)}>
          {(() => {
            const x = binX(heroDot, c);
            const y = c.floor - cnt[heroDot] * c.bs - c.ballR * 1.5;
            return (
              <g>
                <circle cx={x} cy={y} r={c.ballR * 1.35} fill="url(#ballH)" />
                <circle cx={x - 4} cy={y - 5} r={4} fill={C.white} opacity={0.65} />
                <g opacity={win(t, 18, 84, 8, 12)}>
                  <Chip x={x} y={y - 50} label="that one ball" size={22} scale={pop(t, 18)} />
                </g>
              </g>
            );
          })()}
        </g>
      )}

      {counter && (
        <g>
          <text x={470} y={-6} textAnchor="end" fontFamily={MONO} fontWeight={600} fontSize={18} letterSpacing={3} fill={C.grey}>
            BALLS
          </text>
          <text x={470} y={58} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={64} letterSpacing={-2} fill={C.ink}>
            {Math.round(landed)}
          </text>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- scene 1: hook
// coin: three flips (UP / DOWN) while the voice asks "isn't as random as you think?", then the board takes over
const COIN_FLIPS = [4, 36, 68]; // unchanged timing
const COIN_DUR = 28;
const COIN_BASE = 940;
const COIN_HOP = 210;
const COIN_R = 92;

const coinAt = (t: number) => {
  let k = -1;
  COIN_FLIPS.forEach((st, i) => {
    if (t >= st) k = i;
  });
  if (k < 0) return {y: COIN_BASE + Math.sin(t / 5) * 5, a: 0, up: true, u: 0, k};
  const startUp = k % 2 === 0;
  const u = clamp01((t - COIN_FLIPS[k]) / COIN_DUR);
  const e = Easing.inOut(Easing.quad)(u);
  const y = COIN_BASE - COIN_HOP * 4 * u * (1 - u);
  const a = e * Math.PI * 5;
  let up = Math.cos(a) > 0 ? startUp : !startUp;
  if (u >= 1) up = !startUp;
  return {y, a, up, u, k};
};

const HookCoin: React.FC<{t: number}> = ({t}) => {
  const fade = 1 - clamp01((t - 102) / 8);
  if (fade <= 0) return null;

  const s = coinAt(t);
  const col = s.up ? C.blue : C.ink;
  const rim = s.up ? "#1B3F8F" : "#0C0C0E";
  const enter = pop(t, 0, 12);
  const ex = Easing.in(Easing.cubic)(clamp01((t - 98) / 10)); // handoff: coin shrinks up into the hero ball
  const scale = enter * (1 - 0.84 * ex);
  const cy = s.y + (520 - s.y) * ex;
  const cos = Math.abs(Math.cos(s.a));
  const sy = Math.max(0.05, cos);
  const air = clamp01((COIN_BASE - s.y) / COIN_HOP);
  const groundY = COIN_BASE + 112;

  // landing squash and stretch
  let squash = 0;
  COIN_FLIPS.forEach((st) => {
    const lt = t - (st + COIN_DUR);
    if (lt >= 0 && lt < 9) squash = Math.sin((Math.PI * lt) / 9) * (1 - lt / 12);
  });
  const sx = 1 + 0.14 * squash;
  const syy = sy * (1 - 0.1 * squash);

  const flips = Math.max(0, s.k + 1);
  const pulse = 0.5 + 0.5 * Math.sin(t / 6);

  return (
    <g opacity={fade}>
      {/* card veil (hides the board during the coin beat) */}
      <rect x={40} y={520} width={1000} height={830} rx={52} fill={C.white} opacity={0.9} />

      {/* backdrop: pulsing rings + slow rotating rays, tinted by the current face */}
      {[0, 1, 2].map((i) => {
        const q = ((t * 1.1 + i * 40) % 120) / 120;
        return <circle key={i} cx={540} cy={900} r={150 + q * 170} fill="none" stroke={col} strokeWidth={3} opacity={0.14 * (1 - q) * enter} />;
      })}
      {Array.from({length: 14}).map((_, i) => {
        const ang = ((i * 360) / 14 + t * 0.6) * (Math.PI / 180);
        return (
          <line
            key={i}
            x1={540 + Math.cos(ang) * 160}
            y1={900 + Math.sin(ang) * 160}
            x2={540 + Math.cos(ang) * (300 + (i % 2) * 40)}
            y2={900 + Math.sin(ang) * (300 + (i % 2) * 40)}
            stroke={col}
            strokeWidth={4}
            strokeLinecap="round"
            opacity={(0.06 + 0.05 * pulse) * enter}
          />
        );
      })}

      {/* header + flip counter */}
      <text x={84} y={592} fontFamily={MONO} fontWeight={600} fontSize={20} letterSpacing={3} fill={C.grey} opacity={clamp01(enter)}>
        COIN TEST · 3 FLIPS
      </text>
      <g opacity={clamp01(enter)}>
        <rect x={846} y={560} width={154} height={50} rx={25} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
        <text x={923} y={594} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} letterSpacing={2} fill={col}>
          {flips === 0 ? "READY" : `FLIP ${flips}/3`}
        </text>
      </g>

      {/* side odds chips: the face that is up lights up */}
      <Chip x={250} y={940} label="↑ 50%" size={26} fill={s.up ? C.blue : C.white} color={s.up ? C.white : C.slateD} scale={pop(t, 14) * (s.up ? 1.06 : 1)} opacity={t >= 14 ? 1 : 0} />
      <Chip x={830} y={940} label="↓ 50%" size={26} fill={!s.up ? C.ink : C.white} color={!s.up ? C.white : C.slateD} scale={pop(t, 20) * (!s.up ? 1.06 : 1)} opacity={t >= 20 ? 1 : 0} />

      {/* ground shadow that reacts to height */}
      <ellipse cx={540} cy={groundY} rx={(96 - 36 * air) * scale} ry={(15 - 5 * air) * scale} fill={C.ink} opacity={(0.18 - 0.1 * air) * (1 - ex)} />

      {/* landing shockwave + sparks */}
      {COIN_FLIPS.map((st, i) => {
        const lt = t - (st + COIN_DUR);
        if (lt < 0 || lt > 18) return null;
        const r = 100 + lt * 10;
        const faceUp = i % 2 !== 0; // face after flip i
        const c2 = faceUp ? C.blue : C.ink;
        return (
          <g key={i}>
            <ellipse cx={540} cy={groundY} rx={r} ry={r * 0.16} fill="none" stroke={c2} strokeWidth={4} opacity={0.5 * (1 - lt / 18)} />
            {Array.from({length: 10}).map((_, j) => {
              const ang = (j / 9) * Math.PI;
              const px = 540 + Math.cos(ang) * (40 + lt * 11);
              const py = groundY - Math.sin(ang) * lt * 9 + lt * lt * 0.45;
              return <circle key={j} cx={px} cy={py} r={Math.max(0, 6 * (1 - lt / 16))} fill={j % 2 ? C.coral : c2} opacity={1 - lt / 18} />;
            })}
          </g>
        );
      })}

      {/* motion-blur ghosts while airborne */}
      {[1, 2, 3].map((g) => {
        const gs = coinAt(t - g * 2);
        if (gs.u <= 0 || gs.u >= 1) return null;
        return <ellipse key={g} cx={540} cy={gs.y + (cy - s.y) * 0} rx={COIN_R * scale} ry={COIN_R * Math.max(0.05, Math.abs(Math.cos(gs.a))) * scale} fill={gs.up ? C.blue : C.ink} opacity={0.11 / g} />;
      })}

      {/* coin thickness: stacked rim layers in screen space, so the edge stays visible when edge-on */}
      {Array.from({length: 8}).map((_, i) => (
        <ellipse key={i} cx={540} cy={cy + (7 - i) * 2 * scale} rx={COIN_R * sx * scale} ry={COIN_R * syy * scale} fill={rim} />
      ))}

      {/* coin face */}
      <g transform={`translate(540 ${cy}) scale(${sx * scale} ${syy * scale})`}>
        <defs>
          <clipPath id="coinFace">
            <circle r={COIN_R} />
          </clipPath>
        </defs>
        <circle r={COIN_R} fill={s.up ? "url(#ballB)" : "url(#ballH)"} />
        <circle r={COIN_R - 14} fill="none" stroke={C.white} strokeWidth={4} opacity={0.35} />
        <circle r={COIN_R - 28} fill="none" stroke={C.white} strokeWidth={2.5} strokeDasharray="3 9" strokeLinecap="round" opacity={0.28} />
        <g opacity={clamp01((sy - 0.15) / 0.3)}>
          <g transform={s.up ? "translate(0 -18)" : "translate(0 -18) rotate(180)"}>
            <polygon points="0,-30 26,-2 9,-2 9,24 -9,24 -9,-2 -26,-2" fill={C.white} />
          </g>
          <text x={0} y={58} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} letterSpacing={3} fill={C.white}>
            {s.up ? "UP" : "DOWN"}
          </text>
        </g>
        {/* shine sweep across the face while flipping */}
        <g clipPath="url(#coinFace)">
          <rect x={-260 + s.u * 520} y={-140} width={46} height={280} fill={C.white} opacity={s.u > 0 && s.u < 1 ? 0.32 : 0} transform="rotate(22)" />
        </g>
        <circle cx={-30} cy={-34} r={14} fill={C.white} opacity={0.35 * clamp01(sy)} />
      </g>

      {/* "random?" chip, moved off the coin's flight path */}
      <Chip x={830} y={720} label="random?" size={36} rot={6} scale={pop(t, 55)} opacity={win(t, 55, 100, 6, 8)} />

      {/* result tally: one slot per flip, fills on landing */}
      {COIN_FLIPS.map((st, i) => {
        const lt = st + COIN_DUR;
        const p = pop(t, lt, 10);
        const done = t >= lt;
        const faceUp = i % 2 !== 0;
        const x = 540 + (i - 1) * 130;
        return (
          <g key={i} opacity={clamp01(enter)}>
            <circle cx={x} cy={1230} r={38} fill="none" stroke={C.line} strokeWidth={3} strokeDasharray="4 9" strokeLinecap="round" />
            {done && (
              <g transform={`translate(${x} 1230) scale(${p})`}>
                <circle r={38} fill={faceUp ? "url(#ballB)" : "url(#ballH)"} />
                <g transform={faceUp ? "" : "rotate(180)"}>
                  <polygon points="0,-17 15,0 5,0 5,15 -5,15 -5,0 -15,0" fill={C.white} />
                </g>
              </g>
            )}
          </g>
        );
      })}
      <text x={540} y={1304} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={19} letterSpacing={3} fill={C.grey} opacity={clamp01((t - 40) / 12) * (1 - clamp01((t - 96) / 6))}>
        NEXT ONE? NO IDEA.
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- scene 1b: the lone ball (same timing as before: spawn 106, lands ~279)
const HERO_BITS = [1, 0, 1, 1, 0, 1, 0, 1];
const HERO_D = 106;
const HERO_SP = 1.98;

const HeroBoard: React.FC<{t: number}> = ({t}) => {
  const c = BIG;
  const bits = HERO_BITS;
  const bin = bits.reduce((a, b) => a + b, 0);
  const total = normTotal(c) * HERO_SP;
  const end = HERO_D + total;
  const ball: Ball = {i: -1, d: HERO_D, sp: HERO_SP, bits, bin, slot: 0, total, hero: true};
  const hit = (k: number) => HERO_D + HERO_SP * (c.entry + k * c.rf); // moment the ball touches peg row k
  const rAt = (k: number) => bits.slice(0, k).reduce((a, b) => a + b, 0);
  const p = ballPos(ball, t, c);
  const hits = bits.reduce((n, _, k) => n + (t >= hit(k) ? 1 : 0), 0);
  const landX = binX(bin, c);
  const landY = c.floor - c.ballR * 0.55;
  const bw = c.dx * 2 * 0.84;
  const lt = t - end; // time since landing

  // glowing path the ball has already travelled
  let trailD = "";
  if (p) {
    const last = Math.min(t, end);
    for (let s = HERO_D; s < last; s += 2) {
      const q = ballPos(ball, s, c);
      if (q) trailD += `${trailD ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)} `;
    }
    trailD += `${trailD ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }

  const divOp = clamp01((t - 205) / 14);
  const r = c.ballR * 1.35;

  return (
    <g>
      {/* header + live peg counter */}
      <text x={-456} y={44} fontFamily={MONO} fontWeight={600} fontSize={20} letterSpacing={3} fill={C.grey} opacity={clamp01((t - 108) / 8)}>
        ONE BALL · 8 COIN FLIPS
      </text>
      <g opacity={clamp01((t - 108) / 8)}>
        <rect x={306} y={12} width={154} height={50} rx={25} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
        <text x={383} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} letterSpacing={2} fill={hits > 0 ? C.blue : C.grey}>
          {hits === 0 ? "DROP" : `PEG ${hits}/8`}
        </text>
      </g>

      {/* bin dividers, appear on "nobody knows" */}
      {Array.from({length: c.rows + 2}).map((_, i) => (
        <line key={i} x1={binX(0, c) - c.dx + i * c.dx * 2} x2={binX(0, c) - c.dx + i * c.dx * 2} y1={c.floor - 126} y2={c.floor} stroke={C.line} strokeWidth={3} strokeLinecap="round" opacity={divOp} />
      ))}

      {/* landing column */}
      {lt > 0 && (
        <g opacity={clamp01(lt / 6)}>
          <rect x={landX - bw / 2} y={c.floor - 126} width={bw} height={126} rx={12} fill={C.blue} opacity={0.12} />
          <rect x={landX - bw / 2} y={c.floor - 126} width={bw} height={126} rx={12} fill="none" stroke={C.blue} strokeWidth={3} strokeDasharray="4 10" strokeLinecap="round" opacity={0.7} />
        </g>
      )}
      <line x1={binX(0, c) - c.dx - 6} x2={binX(c.rows, c) + c.dx + 6} y1={c.floor} y2={c.floor} stroke={C.ink} strokeWidth={6} strokeLinecap="round" opacity={0.85} />

      {/* "?" over every bin on "nobody knows where one ball will land" */}
      {Array.from({length: c.rows + 1}).map((_, b) => {
        const s = 222 + Math.abs(b - 4) * 2;
        const a = pop(t, s, 10);
        if (a <= 0) return null;
        const chosen = b === bin;
        const fade = chosen ? 1 - clamp01((t - (end - 14)) / 6) : 1 - clamp01((t - (end - 6)) / 10);
        if (fade <= 0) return null;
        const bob = Math.sin(t / 4 + b) * 4;
        return (
          <g key={b} opacity={fade} transform={`translate(${binX(b, c)} ${c.floor - 34 + bob}) scale(${a})`}>
            <circle r={19} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
            <text y={9} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.slateD}>
              ?
            </text>
          </g>
        );
      })}

      {/* the two "what if" ghosts at the next peg */}
      {bits.map((bit, k) => {
        const h = hit(k);
        const appear = pop(t, h - 16, 8);
        const gone = clamp01((t - h) / 10);
        if (appear <= 0 || gone >= 1) return null;
        const pegX = (2 * rAt(k) - k) * c.dx;
        const gy = k < c.rows - 1 ? (k + 2) * c.rowH - (c.pegR + c.ballR) : c.floor - c.ballR - 2;
        return (
          <g key={k} opacity={1 - gone}>
            {[0, 1].map((s) => {
              const gx = pegX + (s ? c.dx : -c.dx);
              const chosen = s === bit;
              return (
                <g key={s} transform={`translate(${gx} ${gy}) scale(${appear * (chosen && t > h ? 1.25 : 1)})`}>
                  <circle r={c.ballR + 5} fill={C.white} opacity={0.7} stroke={chosen && t > h ? C.blue : C.slateD} strokeWidth={3} strokeDasharray="4 7" strokeLinecap="round" />
                  <text y={7} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={20} fill={C.slateD}>
                    ?
                  </text>
                  <text y={-c.ballR - 14} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={C.slateD}>
                    50%
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {/* pegs: the ones the ball touches ripple and turn ink */}
      {Array.from({length: c.rows}).map((_, k) => (
        <g key={k}>
          {Array.from({length: k + 1}).map((__, rr) => {
            const x = (2 * rr - k) * c.dx;
            const y = (k + 1) * c.rowH;
            const on = rr === rAt(k);
            const dt = t - hit(k);
            const pp = pop(t, 92 + k * 2, 10);
            const kick = on && dt >= 0 ? Math.max(0, 1 - dt / 8) : 0;
            const visited = on && dt >= 0 ? clamp01(dt / 4) : 0;
            return (
              <g key={rr}>
                {on && dt >= 0 && dt < 16 && <circle cx={x} cy={y} r={c.pegR + dt * 2.4} fill="none" stroke={C.ink} strokeWidth={3} opacity={0.55 * (1 - dt / 16)} />}
                <circle cx={x} cy={y} r={c.pegR * pp * (1 + 0.6 * kick)} fill={interpolateColors(visited, [0, 1], [C.peg, C.ink])} />
                <circle cx={x - 2} cy={y - 2} r={2.2 * pp} fill={C.white} opacity={0.6} />
              </g>
            );
          })}
        </g>
      ))}

      {/* path trail */}
      {trailD && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={trailD} stroke={C.blueL} strokeWidth={9} opacity={0.3} />
          <path d={trailD} stroke={C.ink} strokeWidth={3} strokeDasharray="2 9" opacity={0.7} />
        </g>
      )}

      {/* LEFT / RIGHT call-outs at each peg */}
      {bits.map((bit, k) => {
        const dt = t - hit(k);
        if (dt < 0 || dt > 30) return null;
        const pegX = (2 * rAt(k) - k) * c.dx;
        const pegY = (k + 1) * c.rowH;
        const a = pop(t, hit(k), 7);
        const op = clamp01(dt / 3) * (1 - clamp01((dt - 18) / 12));
        return <Chip key={k} x={pegX + (bit ? 92 : -92)} y={pegY - 34} label={bit ? "RIGHT →" : "← LEFT"} size={18} fill={bit ? C.blue : C.ink} color={C.white} scale={a} opacity={op} />;
      })}

      {/* spotlight + ball */}
      {p && (
        <g>
          {!p.landed && (
            <>
              <circle cx={p.x} cy={p.y} r={r * 4.2} fill={C.blue} opacity={0.04} />
              <circle cx={p.x} cy={p.y} r={r * 2.8} fill={C.blue} opacity={0.06} />
              <circle cx={p.x} cy={p.y} r={r + 10 + Math.sin(t / 4) * 3} fill="none" stroke={C.ink} strokeWidth={4} opacity={0.35} />
            </>
          )}
          <ellipse cx={p.x} cy={p.y + r * 0.92} rx={r * 0.9} ry={r * 0.3} fill={C.ink} opacity={0.12} />
          <circle cx={p.x} cy={p.y} r={r} fill="url(#ballH)" />
          <circle cx={p.x - r * 0.3} cy={p.y - r * 0.36} r={r * 0.28} fill={C.white} opacity={0.65} />
          {/* "?" riding the ball until it lands */}
          <g opacity={win(t, HERO_D, end - 18, 6, 12)}>
            <circle cx={p.x} cy={p.y - 56} r={24} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
            <text x={p.x} y={p.y - 45} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={32} fill={C.ink}>
              ?
            </text>
          </g>
        </g>
      )}

      {/* landing: shockwave + sparks + verdict */}
      {lt >= 0 && lt < 18 && (
        <g>
          <ellipse cx={landX} cy={c.floor} rx={30 + lt * 6} ry={(30 + lt * 6) * 0.2} fill="none" stroke={C.blue} strokeWidth={4} opacity={0.6 * (1 - lt / 18)} />
          {Array.from({length: 10}).map((_, j) => {
            const ang = (j / 9) * Math.PI;
            return <circle key={j} cx={landX + Math.cos(ang) * (16 + lt * 5)} cy={landY - Math.sin(ang) * lt * 6 + lt * lt * 0.3} r={Math.max(0, 5 * (1 - lt / 16))} fill={j % 2 ? C.coral : C.blue} opacity={1 - lt / 18} />;
          })}
        </g>
      )}
      <g opacity={clamp01(lt / 6)}>
        <Chip x={landX} y={c.floor - 150} label="this ball = luck" size={24} scale={pop(t, end)} />
      </g>

      {/* the path as a code: one L/R slot per peg, fills as each decision is made */}
      <g opacity={clamp01((t - 100) / 10)}>
        {bits.map((bit, i) => {
          const x = (i - 3.5) * 64;
          const done = t >= hit(i);
          const a = pop(t, hit(i) + 1, 9);
          return (
            <g key={i}>
              <circle cx={x} cy={738} r={24} fill="none" stroke={C.line} strokeWidth={3} strokeDasharray="4 9" strokeLinecap="round" />
              {done && (
                <g transform={`translate(${x} 738) scale(${a})`}>
                  <circle r={24} fill={bit ? "url(#ballB)" : "url(#ballH)"} />
                  <text y={8} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={C.white}>
                    {bit ? "R" : "L"}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
};

const HookScene: React.FC<{t: number}> = ({t}) => (
  <g transform={`translate(540 1000) scale(${1 + 0.05 * clamp01(t / 297)}) translate(-540 -1000)`}>
    <Card />
    <g transform="translate(540 548)">
      <HeroBoard t={t} />
    </g>
    <HookCoin t={t} />
  </g>
);

// ---------------------------------------------------------------- scene 2: a hundred balls, the bell appears
const BellScene: React.FC<{t: number}> = ({t}) => {
  // same seed/config as the Galton below, so the live stats match what the viewer sees
  const sim = useMemo(() => simulate(FASTER, 100, 1.0, 0, 7, FAIR, undefined, []), []);
  const cnt: number[] = Array(FASTER.rows + 1).fill(0);
  let landed = 0;
  for (const b of sim) {
    const a = clamp01((t - (b.d + b.total)) / 6);
    cnt[b.bin] += a;
    landed += a;
  }
  const mid = landed > 0 ? (cnt[3] + cnt[4] + cnt[5]) / landed : 0;
  const pctMid = Math.round(100 * mid);

  const bandOp = clamp01((t - 84) / 12);
  const GY = 548; // board origin (global)
  const floorY = GY + FASTER.floor;
  const bandX = 540 + binX(3, FASTER) - FASTER.dx;
  const bandW = FASTER.dx * 6;

  // hopper: fills with balls, drains as they drop
  const fill = clamp01(1 - t / 100);
  const yl = -30 - 50 * fill;
  const wl = 14 + 56 * ((-30 - yl) / 50);
  const hop = win(t, 0, 112, 1, 10);

  return (
    <g>
      <Card />

      <text x={84} y={592} fontFamily={MONO} fontWeight={600} fontSize={20} letterSpacing={3} fill={C.grey} opacity={clamp01(pop(t, 2, 10))}>
        100 BALLS · 8 PEGS EACH
      </text>

      {/* "most land here" band, behind the board */}
      <g opacity={bandOp}>
        <rect x={bandX} y={floorY - 250} width={bandW} height={262} rx={28} fill={C.coral} opacity={0.1} />
        <rect x={bandX} y={floorY - 250} width={bandW} height={262} rx={28} fill="none" stroke={C.coral} strokeWidth={3} strokeDasharray="4 12" strokeLinecap="round" opacity={0.55} />
      </g>

      <g transform={`translate(540 ${GY})`}>
        {/* hopper */}
        <g opacity={hop}>
          <polygon points="-70,-80 70,-80 14,-30 -14,-30" fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
          {fill > 0.01 && <polygon points={`${-wl},${yl} ${wl},${yl} 14,-30 -14,-30`} fill="url(#barA)" />}
          <rect x={-18} y={-34} width={36} height={8} rx={4} fill={C.ink} opacity={0.8} />
        </g>

        <Galton
          t={t}
          cfg={FASTER}
          n={100}
          every={1.0}
          seed={7}
          heroDot={5}
          counter
          trail={3}
          pegFlash
          sideLabels={clamp01((t - 20) / 14)}
          ghostN={100}
          ghostOp={clamp01((t - 56) / 18)}
        />
      </g>

      {/* "pattern appears" */}
      <Chip x={900} y={800} label="bell curve" size={26} fill={C.coral} color={C.white} rot={5} scale={pop(t, 62)} opacity={t >= 62 ? 1 : 0} />

      {/* "most land in the middle": live percentage */}
      <g opacity={bandOp}>
        <Chip x={540} y={floorY + 76} label={`MIDDLE · ${pctMid}%`} size={26} fill={C.ink} color={C.white} mono scale={pop(t, 86)} />
      </g>

      {/* "only a few reach the edges" */}
      <Chip x={160} y={floorY - 72} label="only a few" size={22} color={C.slateD} scale={pop(t, 150)} opacity={t >= 150 ? 1 : 0} />
      <Chip x={920} y={floorY - 72} label="only a few" size={22} color={C.slateD} scale={pop(t, 154)} opacity={t >= 154 ? 1 : 0} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 3: SMALL VERSIONS, six runs one bell
const RunsScene: React.FC<{t: number}> = ({t}) => {
  const S = 0.35;
  return (
    <g>
      <Card />
      {Array.from({length: 6}).map((_, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const x = 540 + (col - 1) * 328;
        const y0 = 650 + row * 320;
        const lt = t - i * 4;
        const p = Math.max(0.001, pop(t, i * 3, 10));
        return (
          <g key={i}>
            <text x={x} y={y0 - 34} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={18} letterSpacing={3} fill={C.grey} opacity={clamp01(p)}>
              RUN {i + 1}
            </text>
            <g transform={`translate(${x} ${y0}) scale(${S * p})`}>
              <Galton t={lt} cfg={RUNS} n={60} every={1.0} seed={100 + i * 17} dividers={false} ghostN={60} ghostOp={clamp01(lt / 14)} />
            </g>
          </g>
        );
      })}
      <Chip x={540} y={1290} label="same pattern · every run" size={26} fill={C.coral} color={C.white} scale={pop(t, 48)} opacity={t >= 48 ? 1 : 0} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 4: balls are stocks, pegs are coin flips
const CoinScene: React.FC<{t: number}> = ({t}) => {
  const ring = ((t - 100) % 36) / 36;
  return (
    <g>
      <Card />
      <g transform="translate(540 548)">
        <Galton t={t} n={36} every={6} start={8} seed={21} labels={TICKERS} sideLabels={clamp01((t - 20) / 14)} />
        {t > 100 && <circle cx={0} cy={62} r={7 + 6 + ring * 26} fill="none" stroke={C.coral} strokeWidth={3} opacity={0.6 * (1 - ring)} />}
        <g opacity={clamp01((t - 100) / 6)}>
          <Chip x={-130} y={14} label="← 50%" size={24} scale={pop(t, 102)} />
          <Chip x={130} y={14} label="50% →" size={24} scale={pop(t, 112)} />
        </g>
        <Chip x={-330} y={-8} label="ball = a stock" size={24} scale={pop(t, 6)} opacity={t >= 6 ? 1 : 0} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- scene 5: scanners light the pegs
const LITE = [116, 170, 224, 236, 248, 260, 272, 284];
const BEAM = 16;
const P_LIT = 0.78;
const RigScene: React.FC<{t: number}> = ({t}) => {
  const lit = LITE.map((a) => clamp01((t - a) / 10));
  const sum = lit.reduce((a, b) => a + b, 0);
  const pct = Math.round(50 + (100 * (P_LIT - 0.5) * sum) / 8);
  const oddsOp = clamp01((t - 100) / 12);
  return (
    <g>
      <Card />
      <g transform="translate(540 548)">
        <Galton
          t={t}
          cfg={FASTER}
          n={70}
          every={2.4}
          start={120}
          seed={5}
          tone="B"
          pFn={(k, tt) => (tt >= LITE[k] ? P_LIT : 0.5)}
          pKey="rig"
          litRows={lit}
          arrows
          showShift
          ghostN={70}
          ghostOp={clamp01((t - 100) / 20)}
          sideLabels={clamp01((t - 100) / 14)}
        />
      </g>

      {ROW_LABELS.map((name, k) => {
        const a0 = LITE[k];
        const w = 84 + name.length * 12.4;
        const x0 = 68 + w;
        const bu = clamp01((t - a0) / BEAM);
        const bx = x0 + (1010 - x0) * bu;
        const on = t >= a0 && t <= a0 + BEAM + 8;
        const appear = clamp01(pop(t, 60 + k * 6, 12));
        const y = 610 + k * 62;
        const rl = lit[k];
        return (
          <g key={name}>
            <rect x={64} y={y - 26} width={950} height={52} rx={26} fill={C.blue} opacity={0.07 * rl} />
            {on && <rect x={bx - 3} y={y - 22} width={6} height={44} rx={3} fill={C.blue} opacity={0.55} />}
            <g opacity={appear} transform={`translate(${(1 - appear) * -30} 0)`}>
              <rect x={68} y={y - 22} width={w} height={44} rx={22} fill={interpolateColors(rl, [0, 1], [C.white, C.blue])} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
              <circle cx={90} cy={y} r={7} fill={interpolateColors(rl, [0, 1], [C.peg, C.white])} />
              <text x={108} y={y + 8} fontFamily={FONT} fontWeight={700} fontSize={22} fill={interpolateColors(rl, [0, 1], [C.ink, C.white])}>
                {name}
              </text>
              {rl > 0 && (
                <g transform={`translate(${68 + w - 24} ${y}) scale(${rl})`}>
                  <circle r={11} fill={C.white} />
                  <path d="M-5 0 L-1.5 4 L5.5 -4" fill="none" stroke={C.blue} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              )}
            </g>
          </g>
        );
      })}

      <Chip x={250} y={1190} label="fair pile" size={24} color={C.slateD} opacity={clamp01((t - 150) / 14)} />
      <Chip x={840} y={1000} label={`${TERMS} agree`} size={24} fill={C.blue} color={C.white} opacity={clamp01((t - (LITE[4] + 10)) / 14)} />

      <g opacity={oddsOp} transform={`translate(0 ${(1 - oddsOp) * 14})`}>
        <rect x={700} y={538} width={320} height={116} rx={30} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
        <text x={724} y={572} fontFamily={MONO} fontWeight={600} fontSize={15} letterSpacing={2} fill={C.grey}>
          CHANCE IT RISES
        </text>
        <text x={724} y={632} fontFamily={FONT} fontWeight={800} fontSize={58} letterSpacing={-2} fill={interpolateColors(sum / 8, [0, 1], [C.ink, C.blue])}>
          {pct}
          <tspan fontSize={30}>%</tspan>
        </text>
        <rect x={858} y={610} width={142} height={12} rx={6} fill={C.line} />
        <rect x={858} y={610} width={142 * (pct / 100)} height={12} rx={6} fill={C.blue} />
        <rect x={858 + 71 - 1.5} y={604} width={3} height={24} rx={1.5} fill={C.ink} opacity={0.5} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- scene 6: SMALL VERSIONS, 1 / 3 / 5 scanners
const ScaleScene: React.FC<{t: number}> = ({t}) => {
  const S = 0.3;
  const rowsDef = [1, 3, 5];
  return (
    <g>
      <Card />
      {rowsDef.map((m, i) => {
        const y0 = 580 + i * 252;
        const ts = [0, 62, 136][i];
        const lt = t - ts;
        const p = Math.max(0.001, pop(t, ts, 12));
        const lit = Array.from({length: 8}).map((_, k) => (k < m ? clamp01((lt - 4) / 10) : 0));
        const target = Math.round(50 + (100 * (P_LIT - 0.5) * m) / 8);
        const shown = Math.round(50 + (target - 50) * clamp01((lt - 20) / 55));
        const col = interpolateColors(clamp01((shown - 50) / 18), [0, 1], [C.ink, C.blue]);
        return (
          <g key={m}>
            <g transform={`translate(215 ${y0 + 22}) scale(${S * p})`}>
              <Galton t={lt} cfg={SCALE} n={70} every={1} seed={40 + m * 9} tone="B" pFn={(k) => (k < m ? P_LIT : 0.5)} pKey={`m${m}`} litRows={lit} arrows ghostN={70} ghostOp={clamp01(lt / 14)} dividers={false} />
            </g>
            <g opacity={clamp01(p)} transform={`translate(${(1 - clamp01(p)) * 30} 0)`}>
              <text x={420} y={y0 + 62} fontFamily={FONT} fontWeight={800} fontSize={52} letterSpacing={-1.5} fill={C.ink}>
                {m} {m > 1 ? TERMS : TERM}
              </text>
              <text x={420} y={y0 + 100} fontFamily={MONO} fontWeight={600} fontSize={16} letterSpacing={2} fill={C.grey}>
                CHANCE IT RISES
              </text>
              <text x={420} y={y0 + 184} fontFamily={FONT} fontWeight={800} fontSize={92} letterSpacing={-3} fill={col}>
                {shown}
                <tspan fontSize={44}>%</tspan>
              </text>
              <rect x={690} y={y0 + 150} width={300} height={14} rx={7} fill={C.line} />
              <rect x={690} y={y0 + 150} width={300 * (shown / 100)} height={14} rx={7} fill={C.blue} />
              <rect x={690 + 150 - 1.5} y={y0 + 142} width={3} height={30} rx={1.5} fill={C.ink} opacity={0.5} />
            </g>
            {i < 2 && <line x1={80} x2={1000} y1={y0 + 236} y2={y0 + 236} stroke={C.line} strokeWidth={2} />}
          </g>
        );
      })}
      <Chip x={540} y={1312} label="no longer 50-50" size={24} fill={C.blue} color={C.white} scale={pop(t, 275)} opacity={t >= 275 ? 1 : 0} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 7: clear now vs fog ahead
const WhyScene: React.FC<{f: number}> = ({f}) => {
  const a = T.why;
  const push = 1 + 0.04 * clamp01((f - a) / (T.proof - a));
  const line = clamp01((f - (a + 6)) / 28);
  const lab = clamp01((f - (a + 66)) / 12);
  const cone = clamp01((f - (a + 130)) / 16);
  const fan = clamp01((f - (a + 138)) / 36);
  const fanEnds = [690, 790, 900, 1010, 1110];
  const livePulse = 1 + 0.25 * Math.sin(f / 5);

  return (
    <g transform={`translate(540 960) scale(${push}) translate(-540 -960)`}>
      <Card />
      <text x={84} y={592} fontFamily={MONO} fontWeight={600} fontSize={20} letterSpacing={3} fill={C.grey}>
        5-MIN CHART
      </text>
      <rect x={846} y={560} width={154} height={50} rx={25} fill="#FCEDEB" />
      <circle cx={876} cy={585} r={8 * livePulse} fill={C.red} opacity={0.3} />
      <circle cx={876} cy={585} r={7} fill={C.red} />
      <text x={896} y={594} fontFamily={MONO} fontWeight={700} fontSize={22} letterSpacing={2} fill={C.red}>
        LIVE
      </text>

      <polygon points="420,900 990,690 990,1110" fill="url(#gradB)" opacity={cone} />
      <line x1={420} y1={900} x2={990} y2={690} stroke={C.grey} strokeWidth={3} strokeDasharray="4 12" strokeLinecap="round" opacity={cone} />
      <line x1={420} y1={900} x2={990} y2={1110} stroke={C.grey} strokeWidth={3} strokeDasharray="4 12" strokeLinecap="round" opacity={cone} />
      {fanEnds.map((ey, i) => (
        <path
          key={ey}
          d={`M420 900 C 520 ${900 + (ey - 900) * 0.1 + (i % 2 ? -40 : 40)}, 760 ${900 + (ey - 900) * 0.8 + (i % 2 ? 50 : -50)}, 990 ${ey}`}
          fill="none"
          stroke={C.slateD}
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.45}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - fan}
        />
      ))}
      <path d="M110 960 C 150 900, 180 1010, 225 950 S 310 870, 345 925 S 395 880, 420 900" fill="none" stroke={C.ink} strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
      <line x1={420} x2={420} y1={690} y2={1110} stroke={C.ink} strokeWidth={3} strokeDasharray="4 10" strokeLinecap="round" opacity={0.2 * line} />
      <circle cx={420} cy={900} r={20 * livePulse} fill={C.blue} opacity={0.18 * line} />
      <circle cx={420} cy={900} r={13} fill={C.blue} opacity={line} />
      <Chip x={420} y={662} label="NOW" size={20} mono color={C.blue} opacity={line} />
      <Chip x={260} y={820} label="clear" size={24} color={C.green} opacity={lab} scale={pop(f, a + 66)} />

      <Chip x={660} y={790} label="news" scale={pop(f, a + 175)} rot={-6} opacity={pop(f, a + 175) > 0 ? 1 : 0} />
      <Chip x={790} y={1030} label="surprise" scale={pop(f, a + 190)} rot={5} opacity={pop(f, a + 190) > 0 ? 1 : 0} />
      <Chip x={850} y={740} label="rumour" scale={pop(f, a + 204)} rot={-4} opacity={pop(f, a + 204) > 0 ? 1 : 0} />
      <text x={950} y={925} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={150} fill={C.grey} opacity={0.35 * fan}>
        ?
      </text>

      <line x1={110} x2={410} y1={1222} y2={1222} stroke={C.ink} strokeWidth={6} strokeLinecap="round" opacity={lab} />
      <text x={260} y={1270} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill={C.ink} opacity={lab}>
        today / 5-min
      </text>
      <line x1={440} x2={990} y1={1222} y2={1222} stroke={C.grey} strokeWidth={6} strokeDasharray="4 12" strokeLinecap="round" opacity={cone} />
      <text x={715} y={1270} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={30} fill={C.slateD} opacity={cone}>
        months ahead
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- scene 8: proof, 70 out of 100
const ProofScene: React.FC<{f: number}> = ({f}) => {
  const a = T.proof;
  let n = 0;
  const dots = Array.from({length: 100}).map((_, i) => {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const dist = Math.hypot(col - 4.5, row - 4.5);
    const s = pop(f, a + 6 + dist * 2, 10);
    const winner = i < TESTED_RIGHT;
    const litStart = a + 26 + i * 0.8;
    const lit = winner ? clamp01((f - litStart) / 6) : 0;
    if (winner && f >= litStart) n++;
    const bump = winner ? 1 + 0.25 * Math.sin(Math.PI * clamp01((f - litStart) / 10)) : 1;
    return <circle key={i} cx={540 + (col - 4.5) * 58} cy={680 + row * 56} r={21 * s * bump} fill={interpolateColors(lit, [0, 1], [C.line, C.blue])} />;
  });
  return (
    <g>
      <Card />
      <text x={84} y={592} fontFamily={MONO} fontWeight={600} fontSize={20} letterSpacing={3} fill={C.grey}>
        MY TESTS · 100 PICKS
      </text>
      <text x={1000} y={596} textAnchor="end">
        <tspan fontFamily={SERIF} fontStyle="italic" fontSize={76} fill={C.blue}>
          {n}
        </tspan>
        <tspan fontFamily={FONT} fontWeight={700} fontSize={30} fill={C.grey}>
          {" "}
          / 100
        </tspan>
      </text>
      {dots}
      <circle cx={300} cy={1266} r={12} fill={C.blue} />
      <text x={322} y={1275} fontFamily={FONT} fontWeight={600} fontSize={28} fill={C.ink}>
        moved the right way
      </text>
      <circle cx={700} cy={1266} r={12} fill={C.line} />
      <text x={722} y={1275} fontFamily={FONT} fontWeight={600} fontSize={28} fill={C.slateD}>
        did not
      </text>
      <text x={540} y={1322} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={19} letterSpacing={3} fill={C.grey} opacity={clamp01((f - (a + 140)) / 14)}>
        FOR EDUCATION ONLY · NOT ADVICE
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- scene 9: CTA
const CtaScene: React.FC<{f: number; left: number; width: number}> = ({f, left, width}) => {
  const t = f - T.cta;
  const op = win(f, T.cta + 2, T.end, 8, 1);
  const bob = Math.sin(f / 14) * 6;
  const ring = (t % 40) / 40;
  const word = "OptionXi";
  const typed = Math.max(0, Math.min(word.length, Math.floor((t - 112) / 3)));
  const caret = Math.floor(f / 10) % 2 === 0;
  const P = (s: number) => pop(f, T.cta + s);
  const pills: [string, boolean][] = [[cap(TERMS), false], ["Free", true], ["Open source", false]];

  return (
    <div style={{position: "absolute", left, top: 560, width, display: "flex", flexDirection: "column", alignItems: "center", opacity: op}}>
      <div style={{position: "relative", width: 280, height: 240, display: "flex", alignItems: "center", justifyContent: "center", transform: `translateY(${bob}px) scale(${0.9 + 0.1 * P(4)})`}}>
        <div style={{position: "absolute", width: 200, height: 200, borderRadius: 60, border: `3px solid ${C.coral}`, opacity: 1 - ring, transform: `scale(${1 + ring * 0.55})`}} />
        <Img src={LOGO_URL} style={{maxWidth: 280, maxHeight: 240, objectFit: "contain", filter: "drop-shadow(0 18px 22px rgba(17,17,17,0.18))"}} />
      </div>
      <div style={{marginTop: 28, fontFamily: FONT, fontWeight: 800, fontSize: 116, lineHeight: 1, letterSpacing: -4, color: C.ink, transform: `scale(${0.92 + 0.08 * P(10)})`}}>
        Option<span style={{fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, color: C.rust, letterSpacing: -1, fontSize: 128}}>Xi</span>
      </div>
      <div style={{display: "flex", gap: 14, marginTop: 24, flexWrap: "wrap", justifyContent: "center"}}>
        {pills.map(([p, hot], i) => (
          <div
            key={p}
            style={{
              fontFamily: FONT,
              fontWeight: 700,
              fontSize: 28,
              color: hot ? C.white : C.ink,
              background: hot ? C.coral : C.white,
              border: `2px solid ${hot ? C.coral : C.edge}`,
              borderRadius: 999,
              padding: "10px 26px",
              boxShadow: SH_CARD,
              transform: `scale(${P([28, 47, 66][i])}) rotate(${hot ? -6 : 0}deg)`,
              opacity: P([28, 47, 66][i]) > 0 ? 1 : 0,
            }}
          >
            {p}
          </div>
        ))}
      </div>
      <div style={{marginTop: 36, width: 800, height: 96, borderRadius: 48, background: C.white, border: `2px solid ${C.edge}`, boxShadow: SH_CARD, display: "flex", alignItems: "center", padding: "0 18px 0 34px", transform: `scale(${P(98)})`, opacity: P(98) > 0 ? 1 : 0}}>
        <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth={2.4} strokeLinecap="round">
          <circle cx={11} cy={11} r={7} />
          <line x1={16.5} y1={16.5} x2={21} y2={21} />
        </svg>
        <div style={{marginLeft: 20, flex: 1, fontFamily: FONT, fontWeight: 600, fontSize: 40, color: typed ? C.ink : C.grey}}>
          {typed ? word.slice(0, typed) : "Search Play Store"}
          {typed > 0 && caret && <span style={{color: C.blue}}>|</span>}
        </div>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 30, color: C.white, background: C.blue, borderRadius: 999, padding: "14px 34px", transform: `scale(${P(138)})`, opacity: P(138) > 0 ? 1 : 0}}>Install</div>
      </div>
      <div style={{marginTop: 26, display: "flex", alignItems: "center", gap: 12, fontFamily: FONT, fontWeight: 700, fontSize: 30, color: C.ink, background: C.white, border: `2px solid ${C.edge}`, borderRadius: 999, padding: "12px 28px", boxShadow: SH_CARD, transform: `scale(${P(186)})`, opacity: P(186) > 0 ? 1 : 0}}>
        <svg width={26} height={26} viewBox="0 0 24 24" fill={C.coral}>
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />
        </svg>
        Save this reel
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- captions (top, 1-3 words, word by word)
// first number = frame the phrase starts (ends where the next starts). Timed to the VOICEOVER block above.
const CAPS: [number, string][] = [
  [0, "What if"],
  [9, "the [stock market]"],
  [41, "isn’t as [random]"],
  [74, "you [think?]"],
  [104, "Watch [this ball]"],
  [139, "at every peg"],
  [164, "it can go"],
  [180, "left or [right]"],
  [225, "nobody [knows]"],
  [249, "where [one ball]"],
  [270, "will land"],
  [298, "But drop"],
  [309, "[a hundred] balls"],
  [342, "and a [pattern]"],
  [362, "[appears]"],
  [386, "most land"],
  [405, "in the [middle]"],
  [427, "and only"],
  [437, "a [few]"],
  [452, "reach the [edges]"],
  [485, "Do it [again]"],
  [514, "and you get"],
  [525, "the same [pattern]"],
  [564, "One ball"],
  [582, "is [luck]"],
  [609, "a hundred balls"],
  [641, "reveal a [pattern]"],
  [680, "The [stock market]"],
  [702, "works in"],
  [717, "a similar way"],
  [752, "Nobody knows"],
  [772, "if one stock"],
  [796, "will go up"],
  [810, "[today]"],
  [829, "But what if"],
  [844, "we look at"],
  [858, "a [hundred stocks]"],
  [886, "together"],
  [912, "That’s where"],
  [929, "a [stock scanner]"],
  [951, "helps"],
  [972, "It checks"],
  [985, "for [clues]"],
  [1009, "like high"],
  [1025, "[trading volume]"],
  [1055, "or a stock"],
  [1075, "[breaking] above"],
  [1097, "its recent [high]"],
  [1133, "Every [clue]"],
  [1151, "a stock matches"],
  [1184, "[nudges] the odds"],
  [1210, "a little"],
  [1226, "toward the [up] side"],
  [1268, "One [scanner]"],
  [1295, "a small [nudge]"],
  [1328, "[Three]"],
  [1348, "and the pile"],
  [1367, "starts to [lean]"],
  [1402, "[Five]"],
  [1423, "and the whole"],
  [1440, "pile [slides]"],
  [1471, "to the [right]"],
  [1499, "It’s not a"],
  [1510, "[guarantee]"],
  [1537, "but it’s"],
  [1546, "no longer"],
  [1564, "a [coin flip]"],
  [1596, "This works [best]"],
  [1620, "on [short]"],
  [1637, "timeframes"],
  [1662, "like [today]"],
  [1685, "or the"],
  [1692, "[five-minute] chart"],
  [1730, "Look"],
  [1736, "[months] ahead"],
  [1765, "and [news]"],
  [1781, "and [surprises]"],
  [1804, "add [pegs]"],
  [1824, "nobody can see"],
  [1864, "In my [test]"],
  [1890, "[seventy] out of"],
  [1916, "a [hundred] stocks"],
  [1945, "moved [up]"],
  [1962, "on the same day"],
  [1999, "That’s just"],
  [2014, "a [test result]"],
  [2043, "not a [promise]"],
  [2069, "and not"],
  [2082, "[financial advice]"],
  [2121, "Want to try it?"],
  [2148, "The [scanners]"],
  [2165, "are [free]"],
  [2180, "and [open source]"],
  [2208, "on [OptionXi]"],
  [2249, "[Download] it now"],
  [2272, "from the"],
  [2280, "[Play Store]"],
  [2304, "and save"],
  [2316, "this [reel]"],
  [2330, "for later"],
];

type Tok = {t: string; k: "p" | "b" | "s" | "x"; ser?: boolean};
const parse = (s: string): Tok[] =>
  (s.match(/\[[^\]]+\]|\S+/g) ?? []).map((raw): Tok => {
    if (raw[0] === "[") {
      let inner = raw.slice(1, -1);
      let ser = false;
      if (inner.length > 2 && inner[0] === "_" && inner.endsWith("_")) {
        inner = inner.slice(1, -1);
        ser = true;
      }
      return {t: inner, k: "x", ser};
    }
    if (raw.length > 2 && raw[0] === "*" && raw.endsWith("*")) return {t: raw.slice(1, -1), k: "b"};
    if (raw.length > 2 && raw[0] === "_" && raw.endsWith("_")) return {t: raw.slice(1, -1), k: "s"};
    return {t: raw, k: "p"};
  });
const PHRASES = CAPS.map(([a, text], i) => ({a, b: CAPS[i + 1]?.[0] ?? T.end, toks: parse(text)}));

const HandleDot: React.FC<{style: React.CSSProperties}> = ({style}) => (
  <span style={{position: "absolute", width: 16, height: 16, boxSizing: "border-box", background: C.white, border: `3px solid ${C.blue}`, borderRadius: 4, ...style}} />
);

const Captions: React.FC<{f: number; left: number; top: number; width: number}> = ({f, left, top, width}) => {
  const p = PHRASES.find((ph) => f >= ph.a && f < ph.b);
  if (!p) return null;
  const exit = clamp01((f - (p.b - 5)) / 5);
  const cur = p.toks.reduce((c, _, i) => (f >= p.a + i * 4 ? i : c), 0);
  return (
    <div style={{position: "absolute", left, top, width, textAlign: "center", whiteSpace: "nowrap", fontFamily: FONT, fontSize: 88, lineHeight: 1.15, letterSpacing: -2.5}}>
      {p.toks.map((tk, i) => {
        const ws = p.a + i * 4;
        const wp = interpolate(f, [ws, ws + 5], [0, 1], {...CL, easing: Easing.out(Easing.cubic)});
        const base: React.CSSProperties = {
          display: "inline-block",
          position: "relative",
          margin: "0 0.12em",
          opacity: wp * (1 - exit),
          transform: `translateY(${(1 - wp) * 18 - exit * 6}px)`,
          filter: `blur(${(1 - wp) * 6 + exit * 8}px)`,
          fontWeight: 600,
          color: i < cur ? C.muted : C.ink,
        };
        if (tk.k === "b") Object.assign(base, {fontWeight: 900});
        if (tk.k === "s") Object.assign(base, {fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: "1.12em", letterSpacing: -1});
        if (tk.k === "x") {
          Object.assign(base, {
            fontWeight: 800,
            color: C.ink,
            background: C.bluePale,
            border: `3px solid ${C.blue}`,
            borderRadius: 18,
            padding: "0 0.24em",
            margin: "0 0.18em",
          });
          if (tk.ser) Object.assign(base, {fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: "1.1em", letterSpacing: -1});
        }
        return (
          <span key={i} style={base}>
            {tk.t}
            {tk.k === "x" && (
              <>
                <HandleDot style={{left: -10, top: -10}} />
                <HandleDot style={{left: "calc(100% - 6px)", top: -10}} />
                <HandleDot style={{left: -10, top: "calc(100% - 6px)"}} />
                <HandleDot style={{left: "calc(100% - 6px)", top: "calc(100% - 6px)"}} />
              </>
            )}
          </span>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- the reel
const GaltonBoardScanner: React.FC = () => {
  const f = useCurrentFrame();
  const vc = useVideoConfig();
  const S = getSafe(vc);

  return (
    <AbsoluteFill
      style={{
        background: C.bg,
        backgroundImage: `linear-gradient(${C.grid} 2px, transparent 2px), linear-gradient(90deg, ${C.grid} 2px, transparent 2px)`,
        backgroundSize: "96px 96px",
        backgroundPosition: `${-f * 0.25}px ${-f * 0.25}px`,
        fontFamily: FONT,
      }}
    >
      <svg width={vc.width} height={vc.height} viewBox="0 0 1080 1920" style={{position: "absolute", left: 0, top: 0}}>
        <defs>
          <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="28" stdDeviation="28" floodColor="#111111" floodOpacity="0.10" />
          </filter>
          <filter id="chipShadow" x="-20%" y="-30%" width="140%" height="170%">
            <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#111111" floodOpacity="0.10" />
          </filter>
          <radialGradient id="ballA" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#FFC8B4" />
            <stop offset="0.55" stopColor={C.coral} />
            <stop offset="1" stopColor={C.rust} />
          </radialGradient>
          <radialGradient id="ballB" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor={C.blueL} />
            <stop offset="0.55" stopColor={C.blue} />
            <stop offset="1" stopColor="#1B3F8F" />
          </radialGradient>
          <radialGradient id="ballH" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#6A6670" />
            <stop offset="0.55" stopColor="#2A2830" />
            <stop offset="1" stopColor="#0C0C0E" />
          </radialGradient>
          <linearGradient id="barA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.coral} stopOpacity={0.95} />
            <stop offset="1" stopColor={C.coral} stopOpacity={0.45} />
          </linearGradient>
          <linearGradient id="barB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.blue} stopOpacity={0.95} />
            <stop offset="1" stopColor={C.blue} stopOpacity={0.45} />
          </linearGradient>
          <linearGradient id="gradB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.blue} stopOpacity={0.24} />
            <stop offset="1" stopColor={C.blue} stopOpacity={0.02} />
          </linearGradient>
        </defs>

        <Fx f={f} a={T.hook} b={T.bell}>
          <HookScene t={f - T.hook} />
        </Fx>
        <Fx f={f} a={T.bell} b={T.runs}>
          <BellScene t={f - T.bell} />
        </Fx>
        <Fx f={f} a={T.runs} b={T.coin}>
          <RunsScene t={f - T.runs} />
        </Fx>
        <Fx f={f} a={T.coin} b={T.rig}>
          <CoinScene t={f - T.coin} />
        </Fx>
        <Fx f={f} a={T.rig} b={T.scale}>
          <RigScene t={f - T.rig} />
        </Fx>
        <Fx f={f} a={T.scale} b={T.why}>
          <ScaleScene t={f - T.scale} />
        </Fx>
        <Fx f={f} a={T.why} b={T.proof}>
          <WhyScene f={f} />
        </Fx>
        <Fx f={f} a={T.proof} b={T.cta}>
          <ProofScene f={f} />
        </Fx>

        {WIPES.map(([c, color]) => (
          <Wipe key={c} f={f} c={c} color={color} />
        ))}
      </svg>
      {f >= T.cta && <CtaScene f={f} left={S.left} width={S.w} />}

      <Captions f={f} left={S.left} top={S.y0} width={S.w} />

      {VO_ON && <Audio src={staticFile(VO_FILE)} />}

      {/* <SafeGuide /> */}
    </AbsoluteFill>
  );
};

export default GaltonBoardScanner;