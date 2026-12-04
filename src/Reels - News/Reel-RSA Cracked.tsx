import React, {useState} from "react";
import {AbsoluteFill, Audio, Easing, Img, interpolate, interpolateColors, Sequence, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {getSafe} from "../shared/safe-area";
import {loadFont as loadSans} from "@remotion/google-fonts/InterTight";
import {loadFont as loadSerif} from "@remotion/google-fonts/InstrumentSerif";
import {loadFont as loadMono} from "@remotion/google-fonts/JetBrainsMono";

loadSans();
loadSerif();
loadMono();

/**
 * RSA x POST-QUANTUM v3, "is the internet's encryption in danger?"   (IG 1080x1920, 30fps, 3210 frames = 107s)
 * v3: re-timed to the voiceover (rsa-script.mp3, 106.9s). Every scene cut and every pop-in is keyed to the spoken
 * word (see T and the c()/q() cue helpers inside each scene). Real brand logos, rebuilt article cards, native joint
 * statement card (no hot-linked art_card.png), captions timed word by word from the audio (VO table).
 *
 *  HOOK      0.0s   A: signatories (pop on each name)   B: Prince post
 *  RSA      14.4s   A: 1977 + R/S/A   B: two keys (packet animation)   C: primes, 61 x 53, 2048-bit
 *  QUANTUM  36.0s   A: quantum computers   B: Shor's algorithm bars   C: RSA > PQC switch      [blue whip]
 *  PAPERS   48.0s   A: Nov 30 papers   B: lattice problem   C: NOT A BREAK verdict              [ink whip]
 *  DEADLINE 64.5s   A: 2030 timeline   B: NSA advisory + urgency
 *  WARNING  73.6s   A: joint statement   B: Prince + press   C: Cloudflare 2029>2027   D: where things stand   E: dark lock exit [ink whip]
 *
 * Voiceover: put the mp3 at  public/audio/rsa-voice.mp3  (VO_FILE). Set VO_ON = false to render silent.
 * Captions: the VO table below is [word, startSec, endSec] straight from the audio. [boxed] words get the handle-box.
 *           If you re-record the voiceover, only the T cut-points and the VO table need to change.
 *
 * ---------------------------------------------------------------- SOURCES (checked 4 Dec 2026)
 *  Joint statement, Dec 2:  https://www.anthropic.com/news/joint-statement-post-quantum-cryptography
 *                           https://openai.com/index/joint-statement-post-quantum-cryptography/
 *  NSA press release:       https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/
 *  Business Standard:       https://www.business-standard.com/technology/tech-news/what-is-post-quantum-cryptography-nsa-big-tech-encryption-security-anthropic-126120300732_1.html
 *  Prince post (X):         https://x.com/eastdakota/status/2128329678633287903
 *  Reuters (Yahoo):         https://uk.finance.yahoo.com/news/us-tech-companies-tell-organizations-052829924.html
 *  Axios:                   https://www.axios.com/2026/12/03/tech-giants-join-us-in-urgent-encryption-warning
 *  Newsweek:                https://www.newsweek.com/cloudflare-ceo-warning-internet-encryption-12789238
 *  Fortune:                 https://fortune.com/2026/12/03/cloudflare-ceo-matthew-prince-ai-encryption-threat/
 *  Cloudflare 2027 post:    https://blog.cloudflare.com/project-quantum-leap      (old 2029 target: https://blog.cloudflare.com/post-quantum-roadmap/)
 *  Nov 30 papers:           https://techtarget.com/news/anthropics-ai-quantum-findings-put-future-encryption-under-scrutiny/876011
 *                           https://www.fastcompany.com/91650570/chaotic-rollout-anthropic-cryptographic-breakthrough
 *                           https://analyticsindiamag.com/ai-news/anthropic-claude-finds-mathematical-weakness-in-two-post-quantum-encryption-standards
 *
 * IMAGES
 *  - Logos (Google, Anthropic, OpenAI, Amazon, Apple, Cloudflare, Microsoft, Oracle, X) are inline vector paths (BRANDS), no downloads.
 *  - Portraits: Rivest / Shamir / Adleman / Shor / Prince are silhouettes until you fill PHOTOS with files you have the rights to,
 *    e.g. staticFile("rsa/rivest.jpg"). A URL that fails to load just keeps the silhouette (no retries, no render stall).
 *  - Article cards: each has an optional `img` (publisher lead image). Without it a generated thumbnail is drawn, so cards never look empty.
 *  - SHOT_JOINT: optional screenshot override for the joint-statement card. Empty = the native card is drawn (always renders).
 */

export const config = {
  durationInFrames: 3540,
  fps: 30,
  width: 1080,
  height: 1920,
};

// ---------------------------------------------------------------- edit me
const VO_FILE = "audio/rsa-script.mp3";
const VO_FILE_2 = "audio/part2-voice.mp3";  // ← add this

const VO_ON = true;
const SHOT_JOINT = "";
const PHOTOS = {
  prince: "",
  rivest: "",
  shamir: "",
  adleman: "",
  shor: "",
};
const IMGS = {
  techtarget: "",
  fastcompany: "",
  businessstandard: "",
  newsweek: "",
  fortune: "",
  cloudflare: "",
};
const COMPANIES = ["google", "anthropic", "openai", "amazon", "apple", "cloudflare", "microsoft", "oracle"];
const NAMES: Record<string, string> = {google: "Google", anthropic: "Anthropic", openai: "OpenAI", amazon: "Amazon", apple: "Apple", cloudflare: "Cloudflare", microsoft: "Microsoft", oracle: ""};

// ---------------------------------------------------------------- brand logos (inline vectors)
const BRANDS: Record<string, {w: number; h: number; fill: string; body: string}> = {
  google: {w: 256, h: 262, fill: "#4285F4", body: "<path fill=\"#4285f4\" d=\"M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622l38.755 30.023l2.685.268c24.659-22.774 38.875-56.282 38.875-96.027\"/><path fill=\"#34a853\" d=\"M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055c-34.523 0-63.824-22.773-74.269-54.25l-1.531.13l-40.298 31.187l-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1\"/><path fill=\"#fbbc05\" d=\"M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82c0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602z\"/><path fill=\"#eb4335\" d=\"M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0C79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251\"/>"},
  anthropic: {w: 256, h: 176, fill: "#181818", body: "<path fill=\"#181818\" d=\"m147.487 0l70.081 175.78H256L185.919 0zM66.183 106.221l23.98-61.774l23.98 61.774zM70.07 0L0 175.78h39.18l14.33-36.914h73.308l14.328 36.914h39.179L110.255 0z\"/>"},
  openai: {w: 256, h: 260, fill: "#111111", body: "<path d=\"M239.184 106.203a64.72 64.72 0 0 0-5.576-53.103C219.452 28.459 191 15.784 163.213 21.74A65.586 65.586 0 0 0 52.096 45.22a64.72 64.72 0 0 0-43.23 31.36c-14.31 24.602-11.061 55.634 8.033 76.74a64.67 64.67 0 0 0 5.525 53.102c14.174 24.65 42.644 37.324 70.446 31.36a64.72 64.72 0 0 0 48.754 21.744c28.481.025 53.714-18.361 62.414-45.481a64.77 64.77 0 0 0 43.229-31.36c14.137-24.558 10.875-55.423-8.083-76.483m-97.56 136.338a48.4 48.4 0 0 1-31.105-11.255l1.535-.87l51.67-29.825a8.6 8.6 0 0 0 4.247-7.367v-72.85l21.845 12.636c.218.111.37.32.409.563v60.367c-.056 26.818-21.783 48.545-48.601 48.601M37.158 197.93a48.35 48.35 0 0 1-5.781-32.589l1.534.921l51.722 29.826a8.34 8.34 0 0 0 8.441 0l63.181-36.425v25.221a.87.87 0 0 1-.358.665l-52.335 30.184c-23.257 13.398-52.97 5.431-66.404-17.803M23.549 85.38a48.5 48.5 0 0 1 25.58-21.333v61.39a8.29 8.29 0 0 0 4.195 7.316l62.874 36.272l-21.845 12.636a.82.82 0 0 1-.767 0L41.353 151.53c-23.211-13.454-31.171-43.144-17.804-66.405zm179.466 41.695l-63.08-36.63L161.73 77.86a.82.82 0 0 1 .768 0l52.233 30.184a48.6 48.6 0 0 1-7.316 87.635v-61.391a8.54 8.54 0 0 0-4.4-7.213m21.742-32.69l-1.535-.922l-51.619-30.081a8.39 8.39 0 0 0-8.492 0L99.98 99.808V74.587a.72.72 0 0 1 .307-.665l52.233-30.133a48.652 48.652 0 0 1 72.236 50.391zM88.061 139.097l-21.845-12.585a.87.87 0 0 1-.41-.614V65.685a48.652 48.652 0 0 1 79.757-37.346l-1.535.87l-51.67 29.825a8.6 8.6 0 0 0-4.246 7.367zm11.868-25.58L128.067 97.3l28.188 16.218v32.434l-28.086 16.218l-28.188-16.218z\"/>"},
  amazon: {w: 24, h: 24, fill: "#FF9900", body: "<path fill=\"#FF9900\" d=\"M.045 18.02q.107-.174.348-.022q5.455 3.165 11.87 3.166q4.278-.001 8.447-1.595l.315-.14c.138-.06.234-.1.293-.13c.226-.088.39-.046.525.13c.12.174.09.336-.12.48c-.256.19-.6.41-1.006.654q-1.867 1.113-4.185 1.726a17.6 17.6 0 0 1-10.951-.577a17.9 17.9 0 0 1-5.43-3.35q-.15-.113-.151-.22c0-.047.021-.09.051-.13zm6.565-6.218q0-1.507.743-2.577c.495-.71 1.17-1.25 2.04-1.615c.796-.335 1.756-.575 2.912-.72c.39-.046 1.033-.103 1.92-.174v-.37c0-.93-.105-1.558-.3-1.875c-.302-.43-.78-.65-1.44-.65h-.182c-.48.046-.896.196-1.246.46c-.35.27-.575.63-.675 1.096c-.06.3-.206.465-.435.51l-2.52-.315c-.248-.06-.372-.18-.372-.39c0-.046.007-.09.022-.15q.372-1.935 1.82-2.88c.976-.616 2.1-.975 3.39-1.05h.54c1.65 0 2.957.434 3.888 1.29c.135.15.27.3.405.48c.12.165.224.314.283.45c.075.134.15.33.195.57c.06.254.105.42.135.51c.03.104.062.3.076.615c.01.313.02.493.02.553v5.28c0 .376.06.72.165 1.036q.157.471.315.674l.51.674q.136.204.136.36q0 .181-.18.314c-1.2 1.05-1.86 1.62-1.963 1.71q-.247.203-.63.045a6 6 0 0 1-.526-.496l-.31-.347a9 9 0 0 1-.317-.42l-.3-.435c-.81.886-1.603 1.44-2.4 1.665c-.494.15-1.093.227-1.83.227c-1.11 0-2.04-.343-2.76-1.034c-.72-.69-1.08-1.665-1.08-2.94l-.05-.076zm3.753-.438q-.001.848.425 1.364c.285.34.675.512 1.155.512c.045 0 .106-.007.195-.02c.09-.016.134-.023.166-.023c.614-.16 1.08-.553 1.424-1.178c.165-.28.285-.58.36-.91c.09-.32.12-.59.135-.8c.015-.195.015-.54.015-1.005v-.54c-.84 0-1.484.06-1.92.18c-1.275.36-1.92 1.17-1.92 2.43l-.035-.02zm9.162 7.027c.03-.06.075-.11.132-.17q.544-.365 1.05-.5a8 8 0 0 1 1.612-.24c.14-.012.28 0 .41.03c.65.06 1.05.168 1.172.33c.063.09.099.228.099.39v.15c0 .51-.149 1.11-.424 1.8q-.418 1.034-1.156 1.68q-.11.09-.197.09c-.03 0-.06 0-.09-.012c-.09-.044-.107-.12-.064-.24c.54-1.26.806-2.143.806-2.64c0-.15-.03-.27-.087-.344c-.145-.166-.55-.257-1.224-.257q-.364 0-.87.046c-.363.045-.7.09-1 .135q-.134 0-.18-.044c-.03-.03-.036-.047-.02-.077c0-.017.006-.03.02-.063v-.06z\"/>"},
  apple: {w: 256, h: 315, fill: "#111111", body: "<path d=\"M213.803 167.03c.442 47.58 41.74 63.413 42.197 63.615c-.35 1.116-6.599 22.563-21.757 44.716c-13.104 19.153-26.705 38.235-48.13 38.63c-21.05.388-27.82-12.483-51.888-12.483c-24.061 0-31.582 12.088-51.51 12.871c-20.68.783-36.428-20.71-49.64-39.793c-27-39.033-47.633-110.3-19.928-158.406c13.763-23.89 38.36-39.017 65.056-39.405c20.307-.387 39.475 13.662 51.889 13.662c12.406 0 35.699-16.895 60.186-14.414c10.25.427 39.026 4.14 57.503 31.186c-1.49.923-34.335 20.044-33.978 59.822M174.24 50.199c10.98-13.29 18.369-31.79 16.353-50.199c-15.826.636-34.962 10.546-46.314 23.828c-10.173 11.763-19.082 30.589-16.678 48.633c17.64 1.365 35.66-8.964 46.64-22.262\"/>"},
  cloudflare: {w: 256, h: 117, fill: "#F6821F", body: "<path fill=\"#fbad41\" d=\"M205.52 50.813c-.858 0-1.705.03-2.551.058q-.207.012-.398.094a1.42 1.42 0 0 0-.92.994l-3.628 12.672c-1.565 5.449-.983 10.48 1.646 14.174c2.41 3.416 6.42 5.421 11.289 5.655l19.679 1.194c.585.03 1.092.312 1.4.776a1.92 1.92 0 0 1 .2 1.692a2.5 2.5 0 0 1-2.134 1.662l-20.448 1.193c-11.11.515-23.062 9.58-27.255 20.633l-1.474 3.9a1.092 1.092 0 0 0 .967 1.49h70.425a1.87 1.87 0 0 0 1.81-1.365A51.2 51.2 0 0 0 256 101.828c0-28.16-22.582-50.984-50.449-50.984\"/><path fill=\"#f6821f\" d=\"m174.782 115.362l1.303-4.583c1.568-5.449.987-10.48-1.639-14.173c-2.418-3.417-6.424-5.422-11.296-5.656l-92.312-1.193a1.82 1.82 0 0 1-1.459-.776a1.92 1.92 0 0 1-.203-1.693a2.5 2.5 0 0 1 2.154-1.662l93.173-1.193c11.063-.511 23.015-9.58 27.208-20.633l5.313-14.04c.214-.596.27-1.238.156-1.86C191.126 20.51 166.91 0 137.96 0C111.269 0 88.626 17.403 80.5 41.596a27 27 0 0 0-19.156-5.359C48.549 37.524 38.25 47.946 36.979 60.88a27.9 27.9 0 0 0 .702 9.642C16.773 71.145 0 88.454 0 109.726c0 1.923.137 3.818.413 5.667c.115.897.879 1.57 1.783 1.568h170.48a2.22 2.22 0 0 0 2.106-1.63\"/>"},
  microsoft: {w: 256, h: 256, fill: "#111111", body: "<path fill=\"#f1511b\" d=\"M121.666 121.666H0V0h121.666z\"/><path fill=\"#80cc28\" d=\"M256 121.666H134.335V0H256z\"/><path fill=\"#00adef\" d=\"M121.663 256.002H0V134.336h121.663z\"/><path fill=\"#fbbc09\" d=\"M256 256.002H134.335V134.336H256z\"/>"},
  oracle: {w: 512, h: 67, fill: "#EA1B22", body: "<path fill=\"#ea1b22\" d=\"M221.034 43.303h33.832l-17.889-28.781l-32.833 52.037h-14.942l39.935-62.508c1.736-2.525 4.63-4.051 7.84-4.051c3.104 0 5.998 1.473 7.682 3.946l40.093 62.613H269.81l-7.05-11.628h-34.253zM376.251 54.93V.631h-12.68v59.614c0 1.631.631 3.21 1.841 4.42s2.841 1.894 4.63 1.894h57.825l7.472-11.628zm-209.78-9.734c12.313 0 22.31-9.944 22.31-22.256c0-12.313-9.997-22.31-22.31-22.31h-55.473v65.93h12.676v-54.3h41.956c5.893 0 10.628 4.789 10.628 10.682c0 5.892-4.735 10.68-10.628 10.68l-35.747-.052l37.851 32.99h18.416l-25.466-21.362zM32.97 66.559C14.77 66.56 0 51.827 0 33.622C0 15.416 14.77.632 32.97.632h38.32c18.204 0 32.963 14.784 32.963 32.99c0 18.205-14.759 32.937-32.964 32.937zm37.468-11.628c11.791 0 21.341-9.524 21.341-21.31S82.228 12.26 70.437 12.26h-36.62c-11.787 0-21.342 9.576-21.342 21.362S22.03 54.93 33.816 54.93zm240.78 11.628c-18.204 0-32.99-14.732-32.99-32.937c0-18.206 14.786-32.99 32.99-32.99h45.514l-7.42 11.628H312.06c-11.786 0-21.362 9.576-21.362 21.362s9.576 21.309 21.362 21.309h45.723l-7.472 11.628zm155.06-11.628c-9.734 0-17.995-6.524-20.52-15.522h54.194l7.471-11.628h-61.665c2.525-8.945 10.786-15.521 20.52-15.521h37.2L511 .63h-45.565c-18.205 0-32.99 14.785-32.99 32.99s14.785 32.938 32.99 32.938h39.094L512 54.931z\"/>"},
  x: {w: 251, h: 256, fill: "#111111", body: "<path d=\"M149.079 108.399L242.33 0h-22.098l-80.97 94.12L74.59 0H0l97.796 142.328L0 256h22.1l85.507-99.395L175.905 256h74.59L149.073 108.399zM118.81 143.58l-9.909-14.172l-78.84-112.773h33.943l63.625 91.011l9.909 14.173l82.705 118.3H186.3l-67.49-96.533z\"/>"},
};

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
  redPale: "#FCEDEB",
  white: "#FFFFFF",
};
const FONT = `"Inter Tight", "Inter", "SF Pro Display", "Segoe UI", system-ui, -apple-system, sans-serif`;
const SERIF = `"Instrument Serif", "Playfair Display", "Newsreader", Georgia, serif`;
const MONO = `"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace`;

// ---------------------------------------------------------------- timeline (frames), cut on the spoken words
const FPS = 30;
const SEC = (s: number) => Math.round(s * FPS);
const T = {hook: 0, rsa: SEC(14.4), quantum: SEC(36.0), papers: SEC(48.0), deadline: SEC(64.5), warn: SEC(73.55), dark: SEC(102.3), part2: 3210, end: 3540};
const WIPES: [number, string][] = [
  [T.quantum, C.blue],
  [T.papers, C.ink],
  [T.warn, C.ink],
];

// ---------------------------------------------------------------- voiceover words: [token, startSec, endSec]  (aligned to rsa-script.mp3)
const VO: [string, number, number][] = [
  ["[Google]", 0.07, 0.64],
  ["[Anthropic]", 0.86, 1.38],
  ["[OpenAI]", 1.49, 1.78],
  ["and", 2.26, 2.39],
  ["five", 2.39, 2.94],
  ["other", 2.94, 3.02],
  ["tech", 3.03, 3.28],
  ["giants", 3.29, 3.77],
  ["issued", 3.78, 4.09],
  ["a", 4.10, 4.14],
  ["joint", 4.15, 4.56],
  ["[warning]", 4.57, 4.99],
  ["about", 5.00, 5.26],
  ["internet", 5.26, 5.67],
  ["[security.]", 5.67, 6.31],
  ["And", 6.64, 6.77],
  ["Cloudflare’s", 7.08, 7.41],
  ["CEO", 7.42, 8.02],
  ["just", 8.03, 8.26],
  ["posted:", 8.27, 8.78],
  ["Do", 8.78, 9.10],
  ["not", 9.10, 9.40],
  ["[ignore]", 9.40, 9.87],
  ["this.", 9.87, 10.24],
  ["Do", 10.24, 10.45],
  ["not", 10.45, 10.73],
  ["[underestimate]", 10.73, 11.70],
  ["it.", 11.70, 12.00],
  ["What", 12.37, 12.53],
  ["happened?", 12.54, 13.02],
  ["Let’s", 13.32, 13.54],
  ["understand.", 13.73, 14.21],
  ["Back", 14.56, 14.85],
  ["in", 14.86, 14.94],
  ["[1977]", 14.95, 16.21],
  ["three", 16.26, 16.61],
  ["researchers", 16.62, 17.43],
  ["Rivest,", 17.63, 18.17],
  ["Shamir", 18.17, 18.78],
  ["and", 18.78, 18.87],
  ["Adleman", 18.87, 19.48],
  ["created", 19.48, 19.99],
  ["[RSA]", 19.99, 20.78],
  ["encryption.", 20.78, 21.40],
  ["It", 21.67, 21.79],
  ["became", 21.80, 22.13],
  ["one", 22.14, 22.24],
  ["of", 22.25, 22.31],
  ["the", 22.32, 22.38],
  ["foundations", 22.39, 23.25],
  ["of", 23.26, 23.34],
  ["internet", 23.35, 23.70],
  ["security.", 23.71, 24.37],
  ["The", 24.65, 24.81],
  ["idea?", 24.82, 25.34],
  ["Two", 25.54, 25.82],
  ["keys:", 25.83, 26.36],
  ["a", 26.36, 26.67],
  ["[public key]", 26.67, 27.39],
  ["to", 27.40, 27.54],
  ["encrypt", 27.55, 27.98],
  ["information", 27.99, 28.66],
  ["and", 28.66, 28.85],
  ["a", 28.85, 28.95],
  ["[private key]", 28.95, 29.75],
  ["to", 29.76, 29.87],
  ["decrypt", 29.87, 30.07],
  ["it.", 30.07, 30.15],
  ["Its", 30.15, 30.71],
  ["security", 31.02, 31.81],
  ["relies", 31.82, 32.20],
  ["on", 32.21, 32.28],
  ["the", 32.29, 32.35],
  ["difficulty", 32.36, 32.99],
  ["of", 33.00, 33.06],
  ["[factoring]", 33.07, 33.62],
  ["enormous", 33.63, 34.22],
  ["numbers", 34.23, 34.67],
  ["into", 34.68, 34.85],
  ["[prime numbers.]", 34.86, 35.78],
  ["But", 36.00, 36.21],
  ["powerful", 36.56, 36.85],
  ["[quantum computers]", 36.86, 38.04],
  ["could", 38.05, 38.21],
  ["change", 38.22, 38.64],
  ["that.", 38.65, 38.97],
  ["[Shor’s algorithm]", 39.24, 40.27],
  ["could", 40.28, 40.42],
  ["theoretically", 40.43, 41.20],
  ["break", 41.21, 41.70],
  ["RSA’s", 41.70, 42.44],
  ["mathematical", 42.44, 43.13],
  ["foundation.", 43.14, 43.89],
  ["And", 44.11, 44.28],
  ["that’s", 44.29, 44.57],
  ["why", 44.58, 44.76],
  ["the", 44.77, 44.85],
  ["world", 44.86, 45.19],
  ["is", 45.20, 45.30],
  ["moving", 45.31, 45.61],
  ["towards", 45.62, 46.04],
  ["[Post-Quantum]", 46.05, 46.97],
  ["Cryptography.", 46.97, 47.36],
  ["On", 48.11, 48.22],
  ["[November 30]", 48.23, 49.29],
  ["Anthropic", 49.29, 50.00],
  ["released", 50.00, 50.34],
  ["[four]", 50.34, 50.73],
  ["mathematical", 50.73, 51.42],
  ["research", 51.43, 51.89],
  ["papers", 51.90, 52.34],
  ["with", 52.35, 52.49],
  ["discoveries", 52.50, 53.13],
  ["made", 53.14, 53.46],
  ["using", 53.47, 53.80],
  ["[unreleased]", 54.05, 54.52],
  ["Claude", 54.53, 54.89],
  ["models.", 54.90, 55.43],
  ["They", 55.72, 55.86],
  ["explored", 55.87, 56.32],
  ["weaknesses", 56.33, 57.01],
  ["in", 57.02, 57.09],
  ["the", 57.10, 57.16],
  ["mathematical", 57.17, 57.83],
  ["foundations", 57.84, 58.63],
  ["of", 58.64, 58.74],
  ["newer", 58.75, 59.09],
  ["[post-quantum]", 59.10, 59.95],
  ["encryption", 59.96, 60.46],
  ["standards.", 60.47, 61.10],
  ["Not", 61.10, 61.44],
  ["an", 61.44, 61.69],
  ["encryption", 61.69, 62.22],
  ["break", 62.23, 62.73],
  ["but", 62.73, 62.90],
  ["a", 62.90, 62.98],
  ["[serious]", 62.98, 63.63],
  ["development.", 63.64, 64.31],
  ["The", 64.62, 64.73],
  ["US", 64.74, 65.08],
  ["government", 65.09, 65.53],
  ["already", 65.54, 65.97],
  ["has", 65.98, 66.18],
  ["a", 66.19, 66.24],
  ["[2030 deadline]", 66.25, 67.57],
  ["for", 67.58, 67.70],
  ["moving", 67.71, 68.04],
  ["high-priority", 68.05, 68.92],
  ["systems", 68.93, 69.44],
  ["to", 69.45, 69.55],
  ["post-quantum", 69.56, 70.34],
  ["encryption.", 70.35, 70.97],
  ["But", 71.20, 71.34],
  ["the", 71.35, 71.53],
  ["[urgency]", 71.54, 72.15],
  ["just", 72.16, 72.58],
  ["increased.", 72.59, 73.27],
  ["On", 73.57, 73.69],
  ["[December 2]", 73.70, 74.66],
  ["Google,", 74.75, 75.28],
  ["Anthropic,", 75.28, 76.24],
  ["OpenAI", 76.24, 76.91],
  ["and", 76.91, 77.03],
  ["five", 77.03, 77.59],
  ["other", 77.59, 77.67],
  ["tech", 77.68, 77.94],
  ["giants", 77.95, 78.42],
  ["issued", 78.43, 78.73],
  ["a", 78.74, 78.78],
  ["joint", 78.79, 79.19],
  ["statement", 79.20, 79.77],
  ["urging", 79.77, 80.18],
  ["an", 80.18, 80.20],
  ["[accelerated]", 80.20, 81.02],
  ["transition.", 81.02, 81.72],
  ["Then", 82.05, 82.47],
  ["on", 82.48, 82.64],
  ["[December 3]", 82.65, 83.69],
  ["Cloudflare", 83.69, 84.41],
  ["CEO", 84.42, 84.91],
  ["Matthew", 84.92, 85.33],
  ["Prince", 85.34, 85.78],
  ["warned", 85.78, 86.04],
  ["that", 86.04, 86.23],
  ["they’d", 86.23, 86.40],
  ["been", 86.41, 86.61],
  ["[briefed]", 86.62, 87.05],
  ["on", 87.06, 87.17],
  ["something", 87.18, 87.56],
  ["significant.", 87.57, 88.42],
  ["Cloudflare", 88.42, 89.42],
  ["also", 89.42, 89.72],
  ["moved", 89.73, 90.06],
  ["its", 90.07, 90.23],
  ["full", 90.24, 90.60],
  ["post-quantum", 90.61, 91.32],
  ["migration", 91.32, 91.96],
  ["deadline", 91.97, 92.42],
  ["from", 92.43, 92.62],
  ["[2029]", 92.63, 93.61],
  ["to", 93.62, 93.73],
  ["[2027.]", 93.74, 94.89],
  ["RSA", 94.89, 95.85],
  ["hasn’t", 95.85, 96.12],
  ["been", 96.12, 96.46],
  ["[cracked.]", 96.46, 96.97],
  ["But", 97.16, 97.32],
  ["when", 97.33, 97.46],
  ["the", 97.47, 97.54],
  ["companies", 97.55, 98.02],
  ["protecting", 98.03, 98.56],
  ["the", 98.57, 98.69],
  ["internet", 98.70, 99.13],
  ["start", 99.13, 99.46],
  ["moving", 99.46, 99.79],
  ["their", 99.80, 99.92],
  ["deadlines", 99.93, 100.47],
  ["forward", 100.47, 100.94],
  ["by", 100.94, 101.11],
  ["two", 101.11, 101.46],
  ["years,", 101.46, 102.36],
  ["maybe", 102.36, 102.64],
  ["the", 102.65, 102.74],
  ["biggest", 102.75, 103.17],
  ["warning", 103.18, 103.58],
  ["isn’t", 103.58, 103.82],
  ["what", 103.82, 104.02],
  ["has", 104.02, 104.14],
  ["been", 104.15, 104.35],
  ["[broken.]", 104.36, 104.86],
  ["It’s", 105.06, 105.21],
  ["what", 105.21, 105.41],
  ["they", 105.41, 105.62],
  ["know", 105.62, 105.85],
  ["could", 105.98, 106.14],
  ["be", 106.15, 106.26],
  ["[coming.]", 106.27, 106.73],

    // ---- part 2 teaser (ESTIMATED timings, adjust to your recording)
  ["But", 107.20, 107.38],
  ["let’s", 107.39, 107.68],
  ["imagine", 107.69, 108.20],
  ["something", 108.21, 108.65],
  ["even", 108.66, 108.92],
  ["[bigger.]", 108.93, 109.50],
  ["What", 109.95, 110.15],
  ["if", 110.16, 110.30],
  ["[AI]", 110.31, 110.80],
  ["actually", 110.81, 111.25],
  ["found", 111.26, 111.60],
  ["a", 111.61, 111.68],
  ["way", 111.69, 111.95],
  ["to", 111.96, 112.05],
  ["[factor]", 112.06, 112.55],
  ["the", 112.56, 112.65],
  ["enormous", 112.66, 113.25],
  ["numbers", 113.26, 113.70],
  ["protecting", 113.71, 114.30],
  ["[RSA?]", 114.31, 115.00],
  ["Wait", 115.55, 115.85],
  ["for", 115.86, 116.00],
  ["[part 2]", 116.01, 116.80],
];

// ================================================================ PART 2 TEASER (107.0 - 118.0s)
const Part2Scene: React.FC<{t: number}> = ({t}) => {
  const c = (s: number) => SEC(s) - T.part2;
  return (
    <g>
      {/* A: something even bigger */}
      <Beat t={t} a={0} b={c(109.8)}>
        {(lt) => {
          const grow = eio(clamp01((lt - c(107.7)) / 55));
          return (
            <g>
              {[0, 1, 2, 3].map((i) => (
                <circle key={i} cx={540} cy={1080} r={(90 + i * 100) * (0.5 + 0.5 * grow)} fill="none" stroke={C.blue} strokeWidth={4} opacity={0.5 - i * 0.1} />
              ))}
              <text x={540} y={1110} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={90 + 100 * grow} fill={C.white} opacity={clamp01(pop(lt, c(107.7)))}>
                bigger.
              </text>
            </g>
          );
        }}
      </Beat>

      {/* B: what if AI could factor it? */}
      <Beat t={t} a={c(109.8)} b={c(115.3)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(109.8);
          const crack = clamp01((lt - k(112.1)) / 20);
          const open = eio(clamp01((lt - k(114.3)) / 16));
          const kk = Math.floor(lt / 3);
          return (
            <g>
              <Chip x={540} y={600} label="HYPOTHETICAL" size={28} mono fill={C.coral} color={C.white} scale={pop(lt, k(109.9))} />
              <Chip x={540} y={730} label="what if AI…" size={48} fill={C.blue} color={C.white} scale={pop(lt, k(110.3))} />

              <clipPath id="p2Clip">
                <rect x={100} y={830} width={880} height={240} rx={28} />
              </clipPath>
              <rect x={100} y={830} width={880} height={240} rx={28} fill="#17171B" stroke={crack > 0 ? C.red : "#2A2A30"} strokeWidth={3} />
              <g clipPath="url(#p2Clip)">
                {Array.from({length: 7}).map((_, i) => (
                  <text key={i} x={540} y={868 + i * 40 - ((lt * 3) % 40)} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={32} letterSpacing={2} fill={C.muted} opacity={0.65}>
                    {digits(26, kk + i * 91)}
                  </text>
                ))}
              </g>
              <path d="M560 830 L510 900 L580 950 L520 1010 L550 1070" fill="none" stroke={C.red} strokeWidth={9} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - crack} opacity={crack > 0 ? 1 : 0} />

              <Chip x={330} y={1150} label="p = ?" size={48} mono scale={pop(lt, k(112.5))} />
              <Chip x={750} y={1150} label="q = ?" size={48} mono scale={pop(lt, k(112.8))} />

              <g opacity={clamp01(pop(lt, k(113.7)))}>
                <circle cx={540} cy={1360} r={120} fill={C.red} opacity={0.12 + 0.1 * open} />
                <Padlock x={540} y={1360} s={1.7} color="#E9E9EC" hole="#101012" open={open} />
              </g>
              <Chip x={540} y={1530} label="RSA?" size={40} fill={C.red} color={C.white} scale={pop(lt, k(114.35))} />
            </g>
          );
        }}
      </Beat>

      {/* C: wait for part 2 */}
      <Beat t={t} a={c(115.3)} b={c(118.0)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(115.3);
          const p = pop(lt, k(116.0), 14);
          return (
            <g>
              <text x={540} y={860} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={34} letterSpacing={8} fill={C.muted} opacity={clamp01(pop(lt, k(115.55)))}>
                WAIT FOR
              </text>
              <g transform={`translate(540 1060) scale(${0.7 + 0.3 * p})`} opacity={clamp01(p)}>
                <text y={50} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={200} letterSpacing={-8} fill={C.white}>
                  PART <tspan fill={C.blueL}>2</tspan>
                </text>
              </g>
              <Chip x={540} y={1300} label="follow so you don’t miss it →" size={32} fill={C.blue} color={C.white} scale={pop(lt, k(116.5))} />
            </g>
          );
        }}
      </Beat>
    </g>
  );
};

// ---------------------------------------------------------------- helpers
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const win = (f: number, a: number, b: number, i = 10, o = 10) => Math.max(0, Math.min(1, (f - a + 1) / i, (b - f) / o));
const CL = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const popE = Easing.out(Easing.back(1.8));
const pop = (f: number, s: number, len = 10) => interpolate(f, [s, s + len], [0, 1], {...CL, easing: popE});
const eio = Easing.inOut(Easing.cubic);

const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const digits = (n: number, k: number) => Array.from({length: n}, (_, i) => Math.floor(mulberry32(k * 13 + i)() * 10)).join("");

// greedy word-wrap (Inter Tight bold is ~0.5em per glyph)
const wrap = (text: string, size: number, maxW: number, cw = 0.52): string[] => {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(" ")) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && next.length * size * cw > maxW) {
      out.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
};
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// ---------------------------------------------------------------- logos
const logoW = (k: string, h: number) => (BRANDS[k].w * h) / BRANDS[k].h;
/** brand logo centred on (x, y), h px tall */
const Logo: React.FC<{k: string; x: number; y: number; h: number; opacity?: number; fill?: string}> = ({k, x, y, h, opacity = 1, fill}) => {
  const b = BRANDS[k];
  const w = logoW(k, h);
  return (
    <svg x={x - w / 2} y={y - h / 2} width={w} height={h} viewBox={`0 0 ${b.w} ${b.h}`} opacity={opacity} overflow="visible">
      <g fill={fill ?? b.fill} dangerouslySetInnerHTML={{__html: b.body}} />
    </svg>
  );
};

// ---------------------------------------------------------------- drawing pieces
// ---------------------------------------------------------------- drawing pieces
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
  stroke?: string;
  icon?: string;
}> = ({
  x,
  y,
  label,
  size = 26,
  fill = C.white,
  color = C.ink,
  opacity = 1,
  scale = 1,
  rot = 0,
  mono,
  stroke = C.edge,
  icon
}) => {
  if (scale <= 0.001) return null;

  const iconH =
    icon === "oracle" ? size * 0.72 :
    icon === "cloudflare" ? size * 0.9 :
    size * 0.95;

  const iconW = icon
    ? Math.min(logoW(icon, iconH), size * 5.2)
    : 0;

  const tw = label.length * size * (mono ? 0.66 : 0.56);

  const w = tw + 44 + (icon ? iconW + (label ? 12 : 0) : 0);

  // Increased vertical padding
  const chipH = size * 2.3;

  const left = -w / 2 + 22;

  return (
    <g
      opacity={opacity}
      transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}
    >
      <rect
        x={-w / 2}
        y={-chipH / 2}
        width={w}
        height={chipH}
        rx={chipH / 2}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
        filter="url(#chipShadow)"
      />

      {icon && (
        <Logo
          k={icon}
          x={left + iconW / 2}
          y={0}
          h={iconH}
        />
      )}

      {label && (
        <text
          x={icon ? left + iconW + 12 : 0}
          y={size * 0.34}
          textAnchor={icon ? "start" : "middle"}
          fontFamily={mono ? MONO : FONT}
          fontWeight={700}
          fontSize={size}
          fill={color}
        >
          {label}
        </text>
      )}
    </g>
  );
};

const Card: React.FC = () => <rect x={40} y={520} width={1000} height={830} rx={52} fill={C.white} opacity={0.97} filter="url(#cardShadow)" />;

const Label: React.FC<{text: string}> = ({text}) => (
  <text x={84} y={592} fontFamily={MONO} fontWeight={600} fontSize={20} letterSpacing={3} fill={C.grey}>
    {text}
  </text>
);

const TopPill: React.FC<{text: string; fg: string; bg: string; dot?: boolean; t?: number}> = ({text, fg, bg, dot, t = 0}) => {
  const w = text.length * 14 + 56 + (dot ? 24 : 0);
  const x = 1000 - w;
  return (
    <g>
      <rect x={x} y={560} width={w} height={50} rx={25} fill={bg} />
      {dot && <circle cx={x + 28} cy={585} r={7 * (1 + 0.25 * Math.sin(t / 5))} fill={fg} />}
      <text x={x + w / 2 + (dot ? 12 : 0)} y={593} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} letterSpacing={2} fill={fg}>
        {text}
      </text>
    </g>
  );
};

const Src: React.FC<{text: string; y?: number}> = ({text, y = 1326}) => (
  <text x={540} y={y} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={15} letterSpacing={2} fill={C.grey}>
    {text}
  </text>
);

const Beat: React.FC<{t: number; a: number; b: number; children: (lt: number) => React.ReactNode}> = ({t, a, b, children}) => {
  if (t < a - 1 || t > b) return null;
  return <g opacity={win(t, a, b, 6, 8)}>{children(t - a)}</g>;
};

const Lines: React.FC<{x: number; y: number; lines: string[]; size: number; weight?: number; fill?: string; anchor?: "start" | "middle" | "end"; lh?: number; font?: string; italic?: boolean; opacity?: number}> = ({x, y, lines, size, weight = 700, fill = C.ink, anchor = "start", lh = 1.22, font = FONT, italic, opacity = 1}) => (
  <g opacity={opacity}>
    {lines.map((l, i) => (
      <text key={i} x={x} y={y + i * size * lh} textAnchor={anchor} fontFamily={font} fontStyle={italic ? "italic" : "normal"} fontWeight={weight} fontSize={size} letterSpacing={-0.5} fill={fill}>
        {l}
      </text>
    ))}
  </g>
);

// ---------- icons
const Padlock: React.FC<{x: number; y: number; s?: number; color?: string; hole?: string; open?: number; opacity?: number; crack?: number}> = ({x, y, s = 1, color = C.ink, hole = C.white, open = 0, opacity = 1, crack = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
    <path d="M-26 -8 V-34 a26 26 0 0 1 52 0 V-8" fill="none" stroke={color} strokeWidth={11} strokeLinecap="round" transform={`translate(0 ${-open * 16})`} />
    <rect x={-44} y={-12} width={88} height={70} rx={16} fill={color} />
    <circle cx={0} cy={18} r={8} fill={hole} />
    <rect x={-3} y={20} width={6} height={18} rx={3} fill={hole} />
    {crack > 0 && <path d="M6 -12 L-8 8 L10 22 L-6 40 L4 58" fill="none" stroke={C.red} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - crack} />}
  </g>
);

const KeyIcon: React.FC<{x: number; y: number; s?: number; color?: string}> = ({x, y, s = 1, color = C.blue}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={-26} cy={0} r={17} fill="none" stroke={color} strokeWidth={8} />
    <circle cx={-26} cy={0} r={4} fill={color} />
    <rect x={-10} y={-4} width={56} height={8} rx={4} fill={color} />
    <rect x={26} y={2} width={8} height={16} rx={3} fill={color} />
    <rect x={40} y={2} width={8} height={12} rx={3} fill={color} />
  </g>
);

const Shield: React.FC<{x: number; y: number; s?: number; opacity?: number}> = ({x, y, s = 1, opacity = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
    <path d="M0 -62 L50 -42 V10 C50 42 24 60 0 72 C-24 60 -50 42 -50 10 V-42 Z" fill="url(#ballB)" />
    <path d="M-18 6 L-4 20 L22 -12" fill="none" stroke={C.white} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const CheckBadge: React.FC<{x: number; y: number; r?: number; color?: string}> = ({x, y, r = 11, color = C.green}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={color} stroke={C.white} strokeWidth={2.5} />
    <path d={`M${-r * 0.42} ${r * 0.02} L${-r * 0.1} ${r * 0.34} L${r * 0.46} ${-r * 0.32}`} fill="none" stroke={C.white} strokeWidth={r * 0.26} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const XLogo: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 24}) => <Logo k="x" x={x} y={y} h={r * 1.5} />;

const Atom: React.FC<{x: number; y: number; t: number; s?: number}> = ({x, y, t, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 60, 120].map((rot, i) => {
      const th = t * 0.14 + i * 2.1;
      return (
        <g key={i} transform={`rotate(${rot})`}>
          <ellipse rx={92} ry={32} fill="none" stroke={C.blue} strokeWidth={3} opacity={0.7} />
          <circle cx={92 * Math.cos(th)} cy={32 * Math.sin(th)} r={8} fill="url(#ballB)" />
        </g>
      );
    })}
    <circle r={17} fill="url(#ballB)" />
    <circle cx={-5} cy={-6} r={5} fill={C.white} opacity={0.6} />
  </g>
);

/** remote / local image that silently disappears if it cannot load (no retries -> never stalls a render) */
const PhotoImg: React.FC<{src: string; fit?: "cover" | "contain"}> = ({src, fit = "cover"}) => {
  const [bad, setBad] = useState(false);
  if (bad || !src) return null;
  return <Img src={src} maxRetries={0} onError={() => setBad(true)} style={{width: "100%", height: "100%", objectFit: fit, display: "block"}} />;
};

const Avatar: React.FC<{id: string; x: number; y: number; r: number; photo?: string; badge?: string; ring?: string; s?: number; op?: number}> = ({id, x, y, r, photo, badge, ring, s = 1, op = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
    {ring && <circle r={r + 20} fill="none" stroke={ring} strokeWidth={4} opacity={0.45} />}
    <circle r={r + 8} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
    <clipPath id={`av-${id}`}>
      <circle r={r} />
    </clipPath>
    <circle r={r} fill="url(#avGrad)" />
    <g clipPath={`url(#av-${id})`}>
      <circle cy={-r * 0.2} r={r * 0.3} fill={C.blueL} />
      <ellipse cy={r * 0.86} rx={r * 0.64} ry={r * 0.56} fill={C.blueL} />
    </g>
    {photo ? (
      <foreignObject x={-r} y={-r} width={r * 2} height={r * 2}>
        <div style={{width: r * 2, height: r * 2, borderRadius: "50%", overflow: "hidden"}}>
          <PhotoImg src={photo} />
        </div>
      </foreignObject>
    ) : null}
    {badge && (
      <g transform={`translate(${r * 0.74} ${r * 0.74})`}>
        <circle r={r * 0.3} fill={C.blue} stroke={C.white} strokeWidth={4} />
        <text y={r * 0.11} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={r * 0.3} fill={C.white}>
          {badge}
        </text>
      </g>
    )}
  </g>
);

// generated lead-image (used when a card has no `img`, or while the real one cannot load)
const Thumb: React.FC<{id: string; x: number; y: number; w: number; h: number; brand?: string; tint?: string; img?: string}> = ({id, x, y, w, h, brand, tint = C.bluePale, img}) => (
  <g>
    <clipPath id={`th-${id}`}>
      <rect x={x} y={y} width={w} height={h} rx={16} />
    </clipPath>
    <g clipPath={`url(#th-${id})`}>
      <rect x={x} y={y} width={w} height={h} fill={tint} />
      <rect x={x} y={y} width={w} height={h} fill="url(#thumbShade)" />
      {Array.from({length: Math.floor(w / 36)}).map((_, i) =>
        Array.from({length: Math.floor(h / 36)}).map((__, j) => <circle key={`${i}-${j}`} cx={x + 18 + i * 36} cy={y + 18 + j * 36} r={2.2} fill={C.white} opacity={0.65} />)
      )}
      <circle cx={x + w * 0.82} cy={y + h * 0.15} r={h * 0.75} fill={C.white} opacity={0.35} />
      {brand && <Logo k={brand} x={x + w / 2} y={y + h / 2} h={Math.min(h * 0.46, 64)} opacity={0.95} />}
    </g>
    {img ? (
      <foreignObject x={x} y={y} width={w} height={h}>
        <div style={{width: w, height: h, borderRadius: 16, overflow: "hidden"}}>
          <PhotoImg src={img} />
        </div>
      </foreignObject>
    ) : null}
  </g>
);

// browser-style article card: bar, source row, auto-wrapped headline, lead image that fills what is left
const ArticleCard: React.FC<{
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  domain: string;
  source: string;
  brand?: string;
  letter?: string;
  badge?: string;
  date: string;
  title: string;
  size?: number;
  img?: string;
  tint?: string;
  t: number;
  s0: number;
}> = ({id, x, y, w, h, domain, source, brand, letter = "", badge = C.ink, date, title, size = 28, img, tint, t, s0}) => {
  const p = pop(t, s0, 11);
  if (p <= 0) return null;
  const lines = wrap(title, size, w - 56);
  const headTop = 118;
  const headBottom = headTop + (lines.length - 1) * size * 1.2 + size;
  const room = h - headBottom - 18 - 14;
  const thumbH = Math.min(room, 200);
  return (
    <g opacity={clamp01(p)} transform={`translate(${x + w / 2} ${y + h / 2}) scale(${0.88 + 0.12 * p}) translate(${-w / 2} ${-h / 2})`}>
      <rect width={w} height={h} rx={28} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#cardShadow)" />
      <path d={`M0 28 A28 28 0 0 1 28 0 H${w - 28} A28 28 0 0 1 ${w} 28 V52 H0 Z`} fill="#F6F6F8" />
      <circle cx={30} cy={26} r={6} fill="#FF5F57" />
      <circle cx={52} cy={26} r={6} fill="#FEBC2E" />
      <circle cx={74} cy={26} r={6} fill="#28C840" />
      <rect x={96} y={11} width={w - 126} height={30} rx={15} fill={C.white} />
      <text x={114} y={32} fontFamily={MONO} fontWeight={600} fontSize={14} fill={C.grey}>
        {clip(domain, Math.floor((w - 170) / 8.6))}
      </text>
      {brand ? (
        <>
          <circle cx={42} cy={84} r={19} fill={C.white} stroke={C.edge} strokeWidth={2} />
          <Logo k={brand} x={42} y={84} h={brand === "oracle" ? 8 : 22} />
        </>
      ) : (
        <>
          <circle cx={42} cy={84} r={19} fill={badge} />
          <text x={42} y={91} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={20} fill={C.white}>
            {letter}
          </text>
        </>
      )}
      <text x={72} y={91} fontFamily={FONT} fontWeight={800} fontSize={23} fill={C.ink}>
        {source}
      </text>
      <text x={w - 26} y={89} textAnchor="end" fontFamily={MONO} fontWeight={600} fontSize={14} fill={C.grey}>
        {date}
      </text>
      <Lines x={28} y={headTop + size * 0.8} lines={lines} size={size} weight={700} lh={1.2} />
      {thumbH >= 64 ? (
        <Thumb id={id} x={24} y={h - 18 - thumbH} w={w - 48} h={thumbH} brand={brand} tint={tint} img={img} />
      ) : room >= 30 ? (
        <>
          <rect x={28} y={h - 40} width={w - 90} height={9} rx={4.5} fill={C.line} />
          <rect x={28} y={h - 24} width={(w - 90) * 0.6} height={9} rx={4.5} fill={C.line} />
        </>
      ) : null}
    </g>
  );
};

// the joint statement as a native "web card" (replaces the hot-linked art_card.png, which could not be loaded)
const JointCard: React.FC<{t: number; s0: number; x: number; y: number; img?: string}> = ({t, s0, x, y, img}) => {
  const W = 900;
  const H = 330;
  const p = pop(t, s0, 12);
  if (p <= 0) return null;
  const BX = 22;
  const BY = 64;
  const BW = W - 44;
  const BH = 176;
  return (
    <g opacity={clamp01(p)} transform={`translate(${x + W / 2} ${y + H / 2}) scale(${0.9 + 0.1 * p}) translate(${-W / 2} ${-H / 2})`}>
      <rect width={W} height={H} rx={32} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#cardShadow)" />
      <path d={`M0 32 A32 32 0 0 1 32 0 H${W - 32} A32 32 0 0 1 ${W} 32 V52 H0 Z`} fill="#F6F6F8" />
      <circle cx={32} cy={26} r={6} fill="#FF5F57" />
      <circle cx={54} cy={26} r={6} fill="#FEBC2E" />
      <circle cx={76} cy={26} r={6} fill="#28C840" />
      <rect x={100} y={11} width={W - 132} height={30} rx={15} fill={C.white} />
      <text x={118} y={32} fontFamily={MONO} fontWeight={600} fontSize={14} fill={C.grey}>
        anthropic.com/news/joint-statement-post-quantum-cryptography
      </text>
      <clipPath id="jc-banner">
        <rect x={BX} y={BY} width={BW} height={BH} rx={20} />
      </clipPath>
      <g clipPath="url(#jc-banner)">
        <rect x={BX} y={BY} width={BW} height={BH} fill="url(#jointGrad)" />
        {Array.from({length: 26}).map((_, i) => (
          <line key={i} x1={BX + i * 36} x2={BX + i * 36} y1={BY} y2={BY + BH} stroke={C.white} strokeWidth={1} opacity={0.07} />
        ))}
        {Array.from({length: 6}).map((_, i) => (
          <line key={i} y1={BY + i * 36} y2={BY + i * 36} x1={BX} x2={BX + BW} stroke={C.white} strokeWidth={1} opacity={0.07} />
        ))}
        <circle cx={BX + BW - 120} cy={BY + BH / 2} r={118} fill={C.white} opacity={0.08} />
        <circle cx={BX + BW - 120} cy={BY + BH / 2} r={84} fill={C.white} opacity={0.08} />
        <Shield x={BX + BW - 120} y={BY + BH / 2 - 4} s={1.15} />
        <text x={BX + 30} y={BY + 44} fontFamily={MONO} fontWeight={700} fontSize={16} letterSpacing={3} fill={C.blueL}>
          JOINT STATEMENT · DEC 2, 2026
        </text>
        <Lines x={BX + 30} y={BY + 110} lines={["Joint statement on the transition", "to post-quantum cryptography"]} size={42} weight={400} font={SERIF} italic fill={C.white} lh={1.14} />
      </g>
      {img ? (
        <foreignObject x={BX} y={BY} width={BW} height={BH}>
          <div style={{width: BW, height: BH, borderRadius: 20, overflow: "hidden"}}>
            <PhotoImg src={img} />
          </div>
        </foreignObject>
      ) : null}
      <text x={28} y={286} fontFamily={FONT} fontWeight={800} fontSize={24} fill={C.ink}>
        anthropic.com · openai.com
      </text>
      <text x={W - 28} y={284} textAnchor="end" fontFamily={MONO} fontWeight={600} fontSize={15} letterSpacing={2} fill={C.grey}>
        DEC 2, 2026
      </text>
      <rect x={28} y={302} width={W - 56} height={8} rx={4} fill={C.line} />
    </g>
  );
};

// signatory chips (logo + name + check) - each pops on its own cue
const Signatories: React.FC<{lt: number; y0: number; cues: number[]; size?: number}> = ({lt, y0, cues, size = 26}) => (
  <g>
    {COMPANIES.map((k, i) => {
      const c = i % 4;
      const r = Math.floor(i / 4);
      const a = pop(lt, cues[i]);
      const x = 540 + (c - 1.5) * 244;
      const y = y0 + r * 84;
      const iconH = k === "oracle" ? size * 0.72 : k === "cloudflare" ? size * 0.9 : size * 1.15;
      const w = NAMES[k].length * size * 0.56 + 44 + Math.min(logoW(k, iconH), size * 5.2) + (NAMES[k] ? 12 : 0);
      return (
        <g key={k}>
          <Chip x={x} y={y} label={NAMES[k]} size={size} scale={a} icon={k} />
          {a > 0.001 && (
            <g transform={`translate(${x} ${y}) scale(${a})`}>
              <CheckBadge x={w / 2 - 6} y={-size * 0.95 + 2} r={11} />
            </g>
          )}
        </g>
      );
    })}
  </g>
);

// X post card (excerpt of Matthew Prince's post)
const PRINCE: {s: string; size: number; w: number; blue?: boolean}[] = [
  {s: "Do not ignore this.", size: 50, w: 800, blue: true},
  {s: "Do not underestimate it.", size: 50, w: 800, blue: true},
  {s: "Yes, we were briefed on something.", size: 36, w: 600},
  {s: "Yes, it’s a big deal.", size: 36, w: 600},
];
const Tweet: React.FC<{t: number; s0: number; x: number; y: number; rev: number[]}> = ({t, s0, x, y, rev}) => {
  const W = 920;
  const H = 456;
  const p = pop(t, s0, 12);
  if (p <= 0) return null;
  const ys = [182, 246, 318, 372];
  return (
    <g opacity={clamp01(p)} transform={`translate(${x + W / 2} ${y + H / 2}) scale(${0.9 + 0.1 * p}) translate(${-W / 2} ${-H / 2})`}>
      <rect width={W} height={H} rx={36} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#cardShadow)" />
      <Avatar id="tw" x={72} y={72} r={38} photo={PHOTOS.prince} />
      <text x={134} y={68} fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.ink}>
        Matthew Prince
      </text>
      <text x={134} y={100} fontFamily={FONT} fontWeight={500} fontSize={22} fill={C.grey}>
        @eastdakota · CEO, Cloudflare
      </text>
      <XLogo x={W - 64} y={68} r={26} />
      {PRINCE.map((l, i) => {
        const r = clamp01((t - rev[i]) / 8);
        return (
          <text key={i} x={44} y={ys[i] + (1 - r) * 12} opacity={r} fontFamily={FONT} fontWeight={l.w} fontSize={l.size} letterSpacing={-1} fill={l.blue ? C.blue : C.ink}>
            {l.s}
          </text>
        );
      })}
      <Logo k="cloudflare" x={W - 74} y={H - 30} h={22} />
      <text x={44} y={H - 22} fontFamily={MONO} fontWeight={600} fontSize={15} letterSpacing={2} fill={C.grey}>
        DEC 2026 · X · SOURCE · @EASTDAKOTA
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- cuts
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

// ================================================================ HOOK (0 - 14.4s)
const HookScene: React.FC<{t: number}> = ({t}) => {
  const c = (s: number) => SEC(s) - T.hook;
  return (
    <g transform={`translate(540 1000) scale(${1 + 0.03 * clamp01(t / c(14.4))}) translate(-540 -1000)`}>
      <Card />
      {/* A: the signatories, popping as each name is said */}
      <Beat t={t} a={0} b={c(7.0)}>
        {(lt) => (
          <g>
            <Label text="BREAKING · INTERNET SECURITY" />
            <TopPill text="8 SIGNED" fg={C.blue} bg={C.bluePale} />
            <text x={540} y={740} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={84} letterSpacing={-3} fill={C.ink} opacity={clamp01(pop(lt, c(2.3)))}>
              8 tech giants
            </text>
            <text x={540} y={880} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={150} letterSpacing={-3} fill={C.blue} opacity={clamp01(pop(lt, c(4.55)))}>
              one warning
            </text>
            <text x={110} y={990} fontFamily={MONO} fontWeight={600} fontSize={18} letterSpacing={3} fill={C.grey} opacity={clamp01((lt - 2) / 10)}>
              SIGNATORIES
            </text>
            <Signatories lt={lt} y0={1070} size={24} cues={[c(0.05), c(0.84), c(1.47), c(2.45), c(2.75), c(3.05), c(3.35), c(3.65)]} />
           <Chip
  x={500}
  y={1282}
  label="security"
  size={30}
  fill={C.ink}
  color={C.white}
  scale={pop(lt, c(5.3))}
/>
                <g opacity={clamp01(pop(lt, c(5.5)))}>
              <Padlock x={388} y={1282 - 6} s={0.3} color={C.white} hole={C.ink} />
            </g>
          </g>
        )}
      </Beat>
      {/* B: the post */}
      <Beat t={t} a={c(7.0)} b={c(14.4)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(7.0);
          return (
            <g>
              <Label text="THE POST · X" />
              <TopPill text="LIVE" fg={C.red} bg={C.redPale} dot t={t} />
              <Tweet t={lt} s0={k(7.1)} x={80} y={640} rev={[k(8.7), k(10.2), k(12.0), k(12.5)]} />
              <Chip x={300} y={1150} label="Cloudflare CEO" size={26} scale={pop(lt, k(7.4))} icon="cloudflare" />
              <Chip x={760} y={1150} label="“post-AI” standards" size={26} fill={C.coral} color={C.white} rot={-3} scale={pop(lt, k(10.9))} />
              <Chip x={540} y={1262} label="What happened?" size={40} fill={C.ink} color={C.white} scale={pop(lt, k(12.35))} />
              <Src text="SOURCE · X / REUTERS / AXIOS" />
            </g>
          );
        }}
      </Beat>
    </g>
  );
};

// ================================================================ RSA (14.4 - 36.0s)
const RsaScene: React.FC<{t: number}> = ({t}) => {
  const c = (s: number) => SEC(s) - T.rsa;
  return (
    <g transform={`translate(540 1000) scale(${1 + 0.03 * clamp01(t / c(36.0))}) translate(-540 -1000)`}>
      <Card />
      {/* A: 1977 + three researchers */}
      <Beat t={t} a={0} b={c(24.6)}>
        {(lt) => {
          const k = (s: number) => c(s);
          const ppl: [string, string, string, number, number, number][] = [
            ["Rivest", "R", PHOTOS.rivest, 210, 16.3, 17.6],
            ["Shamir", "S", PHOTOS.shamir, 540, 16.75, 18.15],
            ["Adleman", "A", PHOTOS.adleman, 870, 17.2, 18.85],
          ];
          return (
            <g>
              <Label text="MIT · THREE RESEARCHERS" />
              <text x={540} y={760} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={180} letterSpacing={-5} fill={C.ink} opacity={clamp01(pop(lt, k(14.95)))}>
                1977
              </text>
              {ppl.map(([name, b, ph, x, sa, sn], i) => (
                <g key={name}>
                  <Avatar id={`rsa${i}`} x={x} y={920} r={86} badge={b} photo={ph} s={Math.max(0.001, pop(lt, k(sa)))} />
                  <text x={x} y={1066} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={38} fill={C.ink} opacity={clamp01(pop(lt, k(sn)))}>
                    {name}
                  </text>
                </g>
              ))}
              <Chip x={540} y={1148} label="R + S + A = RSA" size={36} fill={C.blue} color={C.white} scale={pop(lt, k(19.95))} />
              <g opacity={clamp01(pop(lt, k(22.3)))}>
                <rect x={160} y={1204} width={760} height={76} rx={38} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
                <Padlock x={226} y={1236} s={0.34} color={C.green} />
                <text x={270} y={1252} fontFamily={FONT} fontWeight={700} fontSize={34} fill={C.ink}>
                  https://<tspan fill={C.grey}>your-bank.com</tspan>
                </text>
              </g>
              <Src text="RIVEST · SHAMIR · ADLEMAN · 1977" />
            </g>
          );
        }}
      </Beat>

      {/* B: two keys */}
      <Beat t={t} a={c(24.6)} b={c(30.1)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(24.6);
          const u = eio(clamp01((lt - k(27.3)) / (k(29.9) - k(27.3))));
          const px = 130 + 820 * u;
          const cipher = px > 360 && px < 720;
          return (
            <g>
              <Label text="HOW RSA WORKS · TWO KEYS" />
              <text x={540} y={760} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={150} letterSpacing={-3} fill={C.ink} opacity={clamp01(pop(lt, k(25.45)))}>
                two keys
              </text>
              <line x1={130} x2={950} y1={960} y2={960} stroke={C.line} strokeWidth={5} strokeDasharray="4 12" strokeLinecap="round" />
              {[
                [130, "YOU"],
                [950, "BANK"],
              ].map(([x, n]) => (
                <g key={n as string} opacity={clamp01(pop(lt, k(25.1)))}>
                  <circle cx={x as number} cy={960} r={46} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
                  <text x={x as number} y={968} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={C.slateD}>
                    {n as string}
                  </text>
                </g>
              ))}
              <g transform={`translate(360 960) scale(${Math.max(0.001, pop(lt, k(26.6)))})`}>
                <circle r={92} fill={C.bluePale} stroke={C.blue} strokeWidth={5} />
                <KeyIcon x={0} y={0} s={1.3} color={C.blue} />
              </g>
              <g transform={`translate(720 960) scale(${Math.max(0.001, pop(lt, k(28.9)))})`}>
                <circle r={92} fill={C.white} stroke={C.ink} strokeWidth={5} />
                <KeyIcon x={0} y={0} s={1.3} color={C.ink} />
              </g>
              <text x={360} y={1118} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill={C.blue} opacity={clamp01(pop(lt, k(26.9)))}>
                PUBLIC KEY
              </text>
              <text x={360} y={1160} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={28} fill={C.grey} opacity={clamp01(pop(lt, k(27.5)))}>
                locks
              </text>
              <text x={720} y={1118} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill={C.ink} opacity={clamp01(pop(lt, k(29.0)))}>
                PRIVATE KEY
              </text>
              <text x={720} y={1160} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={28} fill={C.grey} opacity={clamp01(pop(lt, k(29.8)))}>
                unlocks
              </text>
              {lt >= k(27.3) && <Chip x={px} y={888} label={cipher ? "x9#Qz" : "hello"} size={26} mono fill={cipher ? C.coral : C.white} color={cipher ? C.white : C.ink} />}
              <Chip x={540} y={1262} label="anyone can lock · only you can unlock" size={26} fill={C.ink} color={C.white} scale={pop(lt, k(29.55))} />
            </g>
          );
        }}
      </Beat>

      {/* C: primes */}
      <Beat t={t} a={c(30.1)} b={c(36.0)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(30.1);
          const kk = Math.floor(lt / 3);
          return (
            <g>
              <Label text="WHY IT IS SAFE · PRIME NUMBERS" />
              <text x={540} y={750} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={104} letterSpacing={-4} fill={C.ink} opacity={clamp01(pop(lt, k(30.25)))}>
                61 × 53 = 3233
              </text>
              <Chip x={540} y={826} label="multiplying is easy" size={28} fill={C.green} color={C.white} scale={pop(lt, k(30.9))} />
              <g opacity={clamp01(pop(lt, k(32.0)))}>
                <clipPath id="digClip">
                  <rect x={100} y={880} width={880} height={240} rx={28} />
                </clipPath>
                <rect x={100} y={880} width={880} height={240} rx={28} fill="#F5F5F6" />
                <g clipPath="url(#digClip)">
                  {Array.from({length: 7}).map((_, i) => (
                    <text key={i} x={540} y={918 + i * 40 - ((lt * 2) % 40)} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={32} letterSpacing={2} fill={C.slateD} opacity={0.75}>
                      {digits(26, kk + i * 57)}
                    </text>
                  ))}
                </g>
              </g>
              <Chip x={540} y={1000} label="? × ?" size={64} scale={pop(lt, k(33.0))} />
              <Chip x={540} y={1180} label="a 2048-bit number ≈ 617 digits" size={26} scale={pop(lt, k(33.6))} />
              <Chip x={540} y={1272} label="factoring it: practically impossible today" size={28} fill={C.ink} color={C.white} scale={pop(lt, k(34.85))} />
            </g>
          );
        }}
      </Beat>
    </g>
  );
};

// ================================================================ QUANTUM (36.0 - 48.0s)
const QuantumScene: React.FC<{t: number}> = ({t}) => {
  const c = (s: number) => SEC(s) - T.quantum;
  return (
    <g>
      <Card />
      {/* A: quantum computers */}
      <Beat t={t} a={0} b={c(39.1)}>
        {(lt) => {
          const k = (s: number) => c(s);
          return (
            <g>
              <Label text="QUANTUM COMPUTERS" />
              <g opacity={clamp01(pop(lt, k(36.4)))}>
                <rect x={120} y={640} width={840} height={380} rx={44} fill="#10131C" />
                <rect x={120} y={690} width={840} height={3} fill={C.blue} opacity={0.8} />
                {Array.from({length: 5}).map((_, j) =>
                  Array.from({length: 8}).map((__, i) => {
                    const on = 0.3 + 0.7 * Math.abs(Math.sin(lt / 7 + i * 1.3 + j * 0.8));
                    return <circle key={`${i}-${j}`} cx={170 + i * 100} cy={730 + j * 60} r={9} fill={C.blueL} opacity={on} />;
                  })
                )}
              </g>
              <Chip x={290} y={992} label="quantum computer" size={22} scale={pop(lt, k(36.85))} />
              <Atom x={250} y={1170} t={lt} s={1.15} />
              <line x1={390} x2={560} y1={1170} y2={1170} stroke={C.slateD} strokeWidth={4} strokeDasharray="3 12" strokeLinecap="round" opacity={clamp01((lt - k(37.9)) / 10)} />
              <polygon points="566,1156 590,1170 566,1184" fill={C.slateD} opacity={clamp01((lt - k(38.0)) / 10)} />
              <g opacity={clamp01(pop(lt, k(38.2)))}>
                <circle cx={750} cy={1170} r={112} fill={C.redPale} />
                <Padlock x={750} y={1160} s={1.3} color={C.ink} />
                <text x={850} y={1110} fontFamily={FONT} fontWeight={800} fontSize={72} fill={C.red} transform={`translate(0 ${Math.sin(lt / 5) * 4})`}>
                  ?
                </text>
              </g>
            </g>
          );
        }}
      </Beat>

      {/* B: Shor's algorithm */}
      <Beat t={t} a={c(39.1)} b={c(44.0)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(39.1);
          const q = eio(clamp01((lt - k(40.4)) / (k(41.7) - k(40.4))));
          const cl = 40 + 70 * clamp01(lt / (k(44.0) - k(39.1)));
          return (
            <g>
              <Label text="1994 · A QUANTUM RECIPE" />
              <Avatar id="shor" x={230} y={760} r={96} photo={PHOTOS.shor} s={Math.max(0.001, pop(lt, k(39.2)))} />
              <text x={380} y={730} fontFamily={MONO} fontWeight={600} fontSize={19} letterSpacing={3} fill={C.grey} opacity={clamp01(pop(lt, k(39.3)))}>
                PETER SHOR
              </text>
              <text x={380} y={798} fontFamily={FONT} fontWeight={800} fontSize={66} letterSpacing={-2} fill={C.ink} opacity={clamp01(pop(lt, k(39.25)))}>
                Shor’s algorithm
              </text>
              <text x={380} y={846} fontFamily={FONT} fontWeight={500} fontSize={30} fill={C.slateD} opacity={clamp01(pop(lt, k(40.2)))}>
                factoring on a quantum computer
              </text>
              <g opacity={clamp01(pop(lt, k(40.0)))}>
                <text x={100} y={960} fontFamily={FONT} fontWeight={700} fontSize={32} fill={C.slateD}>
                  Classical computer
                </text>
                <text x={980} y={958} textAnchor="end" fontFamily={FONT} fontWeight={600} fontSize={22} fill={C.grey}>
                  practically forever
                </text>
                <rect x={100} y={980} width={880} height={32} rx={16} fill={C.line} />
                <rect x={100} y={980} width={cl} height={32} rx={16} fill={C.ink} />
              </g>
              <g opacity={clamp01(pop(lt, k(40.4)))}>
                <text x={100} y={1080} fontFamily={FONT} fontWeight={700} fontSize={32} fill={C.blue}>
                  Large quantum computer
                </text>
                <text x={980} y={1078} textAnchor="end" fontFamily={FONT} fontWeight={600} fontSize={22} fill={C.blue}>
                  in theory: far faster
                </text>
                <rect x={100} y={1100} width={880} height={32} rx={16} fill={C.bluePale} />
                <rect x={100} y={1100} width={880 * q} height={32} rx={16} fill={C.blue} />
              </g>
              <Chip x={330} y={1250} label="THEORETICAL" size={28} fill={C.coral} color={C.white} rot={-5} scale={pop(lt, k(40.45))} />
              <Padlock x={820} y={1240} s={1} color={C.ink} crack={clamp01((lt - k(41.2)) / 18)} opacity={clamp01(pop(lt, k(40.9)))} />
            </g>
          );
        }}
      </Beat>

      {/* C: the switch */}
      <Beat t={t} a={c(44.0)} b={c(48.0)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(44.0);
          return (
            <g>
              <Label text="THE SWITCH · POST-QUANTUM" />
              <g opacity={clamp01(pop(lt, k(44.1)))}>
                <circle cx={290} cy={880} r={140} fill="none" stroke={C.peg} strokeWidth={3} strokeDasharray="6 10" />
                <Padlock x={290} y={880} s={1.7} color="#8E8C95" crack={clamp01((lt - k(44.3)) / 14)} />
              </g>
              <line x1={470} x2={600} y1={880} y2={880} stroke={C.ink} strokeWidth={5} strokeDasharray="3 13" strokeLinecap="round" opacity={clamp01((lt - k(45.2)) / 8)} />
              <polygon points="606,862 640,880 606,898" fill={C.ink} opacity={clamp01((lt - k(45.4)) / 8)} />
              <g opacity={clamp01(pop(lt, k(45.6)))} transform={`translate(790 880) scale(${0.85 + 0.15 * pop(lt, k(45.6))})`}>
                <circle r={150} fill={C.bluePale} />
                <Padlock x={0} y={0} s={1.9} color={C.blue} />
                <CheckBadge x={96} y={100} r={34} />
              </g>
              <text x={290} y={1100} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={42} fill={C.slateD} opacity={clamp01(pop(lt, k(44.5)))}>
                RSA
              </text>
              <text x={290} y={1142} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={28} fill={C.grey} opacity={clamp01(pop(lt, k(44.7)))}>
                today’s math
              </text>
              <text x={790} y={1100} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={42} fill={C.blue} opacity={clamp01(pop(lt, k(46.9)))}>
                PQC
              </text>
              <text x={790} y={1142} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={28} fill={C.grey} opacity={clamp01(pop(lt, k(47.0)))}>
                post-quantum
              </text>
              <Chip x={290} y={1270} label="ML-KEM" size={26} color={C.blue} mono scale={pop(lt, k(46.4))} />
              <Chip x={540} y={1270} label="ML-DSA" size={26} color={C.blue} mono scale={pop(lt, k(46.8))} />
              <Chip x={800} y={1270} label="NIST · 2024" size={26} fill={C.ink} color={C.white} scale={pop(lt, k(47.2))} />
            </g>
          );
        }}
      </Beat>
    </g>
  );
};

// ================================================================ PAPERS (48.0 - 64.5s)
const PaperScene: React.FC<{t: number}> = ({t}) => {
  const c = (s: number) => SEC(s) - T.papers;
  return (
    <g>
      <Card />
      {/* A: the four papers */}
      <Beat t={t} a={0} b={c(55.5)}>
        {(lt) => {
          const k = (s: number) => c(s);
          return (
            <g>
              <Label text="NOVEMBER 30, 2026" />
              <TopPill text="4 PAPERS" fg={C.blue} bg={C.bluePale} />
              <g opacity={clamp01(pop(lt, k(48.7)))} transform={`translate(0 ${(1 - clamp01(pop(lt, k(48.7)))) * 20})`}>
                <rect x={80} y={640} width={920} height={270} rx={36} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#cardShadow)" />
                <circle cx={150} cy={710} r={40} fill="#F6F1EC" stroke={C.edge} strokeWidth={2} />
                <Logo k="anthropic" x={150} y={710} h={28} />
                <text x={212} y={706} fontFamily={FONT} fontWeight={800} fontSize={34} fill={C.ink}>
                  Anthropic
                </text>
                <text x={212} y={740} fontFamily={FONT} fontWeight={500} fontSize={24} fill={C.grey}>
                  Research · four papers
                </text>
                <XLogo x={940} y={706} r={26} />
                <Lines x={116} y={796} lines={["Four mathematical papers", "on lattice cryptography"]} size={46} weight={700} />
                <text x={116} y={892} fontFamily={MONO} fontWeight={600} fontSize={15} letterSpacing={2} fill={C.grey}>
                  NOV 30, 2026 · SOURCE · TECHTARGET
                </text>
              </g>
              <Chip x={540} y={968} label="found by an unreleased Claude model" size={28} fill={C.ink} color={C.white} scale={pop(lt, k(54.0))} />
              {[0, 1, 2, 3].map((i) => {
                const p = pop(lt, k([50.3, 50.9, 51.55, 52.15][i]));
                const rot = [-5, -2, 2, 5][i];
                return (
                  <g key={i} opacity={clamp01(p)} transform={`translate(${170 + i * 247} 1130) rotate(${rot}) scale(${0.8 + 0.2 * p})`}>
                    <rect x={-96} y={-110} width={192} height={220} rx={20} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
                    <text x={-70} y={-72} fontFamily={MONO} fontWeight={700} fontSize={16} letterSpacing={2} fill={C.grey}>
                      PAPER {i + 1}
                    </text>
                    {[0, 1, 2].map((j) => (
                      <rect key={j} x={-70} y={-48 + j * 20} width={140 - j * 22} height={9} rx={4.5} fill={C.line} />
                    ))}
                    {Array.from({length: 3}).map((_, r) =>
                      Array.from({length: 4}).map((__, cc) => <circle key={`${r}${cc}`} cx={-52 + cc * 34} cy={34 + r * 22} r={4.5} fill={r === 1 && cc === 2 ? C.blue : C.peg} />)
                    )}
                  </g>
                );
              })}
              <Chip x={540} y={1290} label="with machine-checked proofs (Lean 4)" size={24} color={C.slateD} scale={pop(lt, k(54.9))} />
            </g>
          );
        }}
      </Beat>

      {/* B: lattice */}
      <Beat t={t} a={c(55.5)} b={c(61.0)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(55.5);
          const O = {x: 540, y: 900};
          const v1 = {x: 104, y: 24};
          const v2 = {x: -36, y: 92};
          const pts: {x: number; y: number; d: number}[] = [];
          for (let i = -7; i <= 7; i++)
            for (let j = -5; j <= 5; j++) {
              const x = O.x + i * v1.x + j * v2.x;
              const y = O.y + i * v1.y + j * v2.y;
              if (x > 100 && x < 980 && y > 630 && y < 1160) pts.push({x, y, d: Math.hypot(x - O.x, y - O.y)});
            }
          const b1 = {x: 56, y: 12};
          const b2 = {x: -22, y: 66};
          const draw = clamp01((lt - k(57.0)) / 18);
          const tgt = clamp01(pop(lt, k(58.2)));
          return (
            <g>
              <Label text="LATTICE PROBLEMS" />
              {pts.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={7} fill={C.peg} opacity={clamp01((lt * 9 - p.d) / 120) * 0.9} />
              ))}
              <g opacity={draw}>
                <line x1={O.x} y1={O.y} x2={O.x + b1.x * draw * 1.3} y2={O.y + b1.y * draw * 1.3} stroke={C.blue} strokeWidth={6} strokeLinecap="round" />
                <line x1={O.x} y1={O.y} x2={O.x + b2.x * draw * 1.3} y2={O.y + b2.y * draw * 1.3} stroke={C.blue} strokeWidth={6} strokeLinecap="round" />
                <circle cx={O.x} cy={O.y} r={9} fill={C.blue} />
                <text x={O.x + 66} y={O.y + 38} fontFamily={SERIF} fontStyle="italic" fontSize={34} fill={C.blue}>
                  b₁
                </text>
                <text x={O.x - 54} y={O.y + 96} fontFamily={SERIF} fontStyle="italic" fontSize={34} fill={C.blue}>
                  b₂
                </text>
              </g>
              <g opacity={tgt}>
                <circle cx={O.x + 150} cy={O.y - 70} r={22 + 4 * Math.sin(lt / 4)} fill="none" stroke={C.ink} strokeWidth={4} />
                <circle cx={O.x + 150} cy={O.y - 70} r={10} fill={C.coral} />
                <text x={O.x + 188} y={O.y - 90} fontFamily={FONT} fontWeight={800} fontSize={46} fill={C.coral}>
                  ?
                </text>
              </g>
              <Chip x={540} y={1232} label="the maths behind ML-KEM and ML-DSA" size={26} scale={pop(lt, k(58.9))} />
              <Chip x={540} y={1308} label="a new quantum algorithm · on paper" size={28} fill={C.coral} color={C.white} scale={pop(lt, k(60.0))} />
            </g>
          );
        }}
      </Beat>

      {/* C: verdict */}
      <Beat t={t} a={c(61.0)} b={c(64.5)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(61.0);
          const sp = pop(lt, k(61.05), 12);
          const slam = 1 + 0.7 * (1 - clamp01(sp));
          return (
            <g>
              <Label text="THE VERDICT" />
              <g transform={`translate(540 740) rotate(-4) scale(${slam})`} opacity={clamp01(sp * 1.4)}>
                <rect x={-420} y={-96} width={840} height={192} rx={30} fill="none" stroke={C.ink} strokeWidth={9} />
                <rect x={-402} y={-80} width={804} height={160} rx={20} fill="none" stroke={C.ink} strokeWidth={3} />
                <text y={42} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={128} letterSpacing={-5} fill={C.ink}>
                  NOT A BREAK
                </text>
              </g>
              {["RSA · untouched by these papers", "Standards · theory, not practice"].map((s, i) => {
                const a = pop(lt, k(61.7 + i * 0.45));
                return (
                  <g key={s} opacity={clamp01(a)} transform={`translate(0 ${(1 - clamp01(a)) * 14})`}>
                    <rect x={150} y={880 + i * 62} width={780} height={52} rx={26} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
                    <CheckBadge x={190} y={906 + i * 62} r={14} />
                    <text x={222} y={916 + i * 62} fontFamily={FONT} fontWeight={700} fontSize={28} fill={C.ink}>
                      {s}
                    </text>
                  </g>
                );
              })}
              <ArticleCard id="tt" t={lt} s0={k(62.3)} x={70} y={1022} w={450} h={226} domain="techtarget.com" source="TechTarget" letter="T" badge="#D6342C" date="NOV 30" title="Anthropic’s AI quantum findings put future encryption under scrutiny" size={24} img={IMGS.techtarget} tint="#F9E1DE" />
              <ArticleCard id="fc" t={lt} s0={k(62.65)} x={555} y={1022} w={450} h={226} domain="fastcompany.com" source="Fast Company" letter="F" badge="#1A1A1A" date="DEC 2026" title="Inside the chaotic rollout of Anthropic’s cryptographic breakthrough" size={24} img={IMGS.fastcompany} tint="#E8E8EC" />
              <Chip x={540} y={1300} label="but a serious development" size={30} fill={C.blue} color={C.white} scale={pop(lt, k(62.95))} />
            </g>
          );
        }}
      </Beat>
    </g>
  );
};

// ================================================================ DEADLINE (64.5 - 73.55s)
const xYr = (yr: number) => 110 + (yr - 2024) * (860 / 7);
const DeadlineScene: React.FC<{t: number}> = ({t}) => {
  const c = (s: number) => SEC(s) - T.deadline;
  return (
    <g>
      <Card />
      {/* A: 2030 */}
      <Beat t={t} a={0} b={c(69.5)}>
        {(lt) => {
          const k = (s: number) => c(s);
          const arc = clamp01((lt - k(65.5)) / 30);
          return (
            <g>
              <Label text="THE US DEADLINE" />
              <text x={960} y={800} textAnchor="end" fontFamily={SERIF} fontStyle="italic" fontSize={240} letterSpacing={-8} fill={C.ink} opacity={clamp01(pop(lt, k(66.2)))}>
                2030
              </text>
              <text x={96} y={900} fontFamily={MONO} fontWeight={600} fontSize={17} letterSpacing={2} fill={C.grey} opacity={clamp01((lt - k(64.7)) / 8)}>
                standards
              </text>
              <text x={96} y={934} fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.slateD} opacity={clamp01((lt - k(64.7)) / 8)}>
                NIST
              </text>
              <line x1={xYr(2024)} x2={xYr(2031)} y1={1040} y2={1040} stroke={C.ink} strokeWidth={8} strokeLinecap="round" opacity={clamp01((lt - k(64.6)) / 8)} />
              {[2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031].map((yr) => (
                <g key={yr} opacity={clamp01((lt - k(64.6)) / 8)}>
                  <line x1={xYr(yr)} x2={xYr(yr)} y1={1024} y2={1056} stroke={C.ink} strokeWidth={4} />
                  <text x={xYr(yr)} y={1098} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill={yr === 2030 ? C.red : C.slateD}>
                    {yr}
                  </text>
                </g>
              ))}
              <circle cx={xYr(2024)} cy={1040} r={14} fill={C.ink} />
              <circle cx={xYr(2026)} cy={1040} r={16} fill={C.blue} />
              <Chip x={xYr(2026)} y={966} label="TODAY" size={20} mono color={C.blue} stroke={C.blueL} scale={pop(lt, k(65.1))} />
              <path d={`M${xYr(2026)} 1010 Q ${(xYr(2026) + xYr(2030)) / 2} 880 ${xYr(2030)} 1010`} fill="none" stroke={C.slateD} strokeWidth={4} strokeDasharray="3 11" strokeLinecap="round" opacity={arc} />
              <circle cx={xYr(2030)} cy={1040} r={18 * Math.max(0.001, pop(lt, k(66.5)))} fill={C.red} />
              <Chip x={840} y={860} label="US deadline" size={26} fill={C.white} color={C.red} stroke={C.red} scale={pop(lt, k(66.85))} />
              <Chip x={540} y={1210} label="high-priority systems" size={30} scale={pop(lt, k(68.0))} />
              <Src text="SOURCE · NSA · NIST" />
            </g>
          );
        }}
      </Beat>

      {/* B: NSA advisory + urgency */}
      <Beat t={t} a={c(69.5)} b={c(73.55)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(69.5);
          const meter = eio(clamp01((lt - k(71.4)) / (k(72.9) - k(71.4))));
          return (
            <g>
              <Label text="DEC 2 · NSA ADVISORY" />
              <TopPill text="ADVISORY" fg={C.red} bg={C.redPale} dot t={t} />
              <g opacity={clamp01(pop(lt, k(69.55)))} transform={`translate(0 ${(1 - clamp01(pop(lt, k(69.55)))) * 20})`}>
                <rect x={80} y={650} width={920} height={250} rx={36} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#cardShadow)" />
                <circle cx={160} cy={742} r={44} fill={C.bluePale} />
                <Shield x={160} y={746} s={0.5} />
                <text x={236} y={712} fontFamily={MONO} fontWeight={600} fontSize={17} letterSpacing={3} fill={C.grey}>
                  NSA · PRESS RELEASE
                </text>
                <Lines x={236} y={770} lines={["NSA Advises Immediate Transition", "to Post-Quantum Cryptography"]} size={38} weight={800} />
                <rect x={236} y={840} width={600} height={9} rx={4.5} fill={C.line} />
                <rect x={236} y={860} width={440} height={9} rx={4.5} fill={C.line} />
                <g transform={`translate(840 666) rotate(6) scale(${0.7 + 0.3 * pop(lt, k(70.1))})`} opacity={clamp01(pop(lt, k(70.1)))}>
                  <rect x={-96} y={-24} width={192} height={48} rx={8} fill={C.white} stroke={C.red} strokeWidth={4} />
                  <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={26} letterSpacing={3} fill={C.red}>
                    IMMEDIATE
                  </text>
                </g>
              </g>
              <ArticleCard id="bs" t={lt} s0={k(70.5)} x={80} y={926} w={920} h={206} domain="business-standard.com" source="Business Standard" letter="B" badge={C.blue} date="DEC 3, 2026" title="Post-quantum cryptography: What it means and why the NSA wants it now" size={30} img={IMGS.businessstandard} />
              <Chip x={540} y={1190} label="agencies: AI findings affect some cryptography" size={24} fill={C.ink} color={C.white} scale={pop(lt, k(71.0))} />
              <text x={110} y={1246} fontFamily={MONO} fontWeight={600} fontSize={16} letterSpacing={3} fill={C.grey} opacity={clamp01((lt - k(71.2)) / 8)}>
                URGENCY
              </text>
              <rect x={110} y={1256} width={860} height={18} rx={9} fill={C.line} opacity={clamp01((lt - k(71.2)) / 8)} />
              <rect x={110} y={1256} width={860 * (0.3 + 0.7 * meter)} height={18} rx={9} fill={interpolateColors(meter, [0, 1], [C.blue, C.red])} opacity={clamp01((lt - k(71.2)) / 8)} />
              <Chip x={540} y={1322} label="the urgency just increased" size={26} fill={C.red} color={C.white} scale={pop(lt, k(72.4))} />
            </g>
          );
        }}
      </Beat>
    </g>
  );
};

// ================================================================ WARNING (73.55 - 102.3s) + dark exit
const WarnScene: React.FC<{t: number}> = ({t}) => {
  const c = (s: number) => SEC(s) - T.warn;
  return (
    <g>
      <Card />
      {/* A: joint statement */}
      <Beat t={t} a={0} b={c(82.0)}>
        {(lt) => {
          const k = (s: number) => c(s);
          return (
            <g>
              <Label text="DEC 2 · JOINT STATEMENT" />
              <TopPill text="8 SIGNED" fg={C.blue} bg={C.bluePale} />
              <JointCard t={lt} s0={k(73.6)} x={90} y={626} img={SHOT_JOINT} />
              <rect x={100} y={984} width={7} height={86} rx={3.5} fill={C.blue} opacity={clamp01((lt - k(79.1)) / 8)} />
              <Lines x={130} y={1020} lines={["“We strongly support the guidance issued", "by the U.S. government …”"]} size={34} weight={400} font={SERIF} italic opacity={clamp01((lt - k(79.1)) / 10)} />
              <text x={110} y={1120} fontFamily={MONO} fontWeight={600} fontSize={16} letterSpacing={3} fill={C.grey} opacity={clamp01((lt - k(74.2)) / 8)}>
                SIGNATORIES
              </text>
              <Signatories lt={lt} y0={1172} size={24} cues={[k(74.75), k(75.45), k(76.2), k(77.05), k(77.35), k(77.65), k(77.95), k(78.25)]} />
              <Chip x={540} y={1318} label="backing the US government’s guidance" size={26} fill={C.blue} color={C.white} scale={pop(lt, k(80.2))} />
            </g>
          );
        }}
      </Beat>

      {/* B: Prince + press */}
      <Beat t={t} a={c(82.0)} b={c(88.4)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(82.0);
          return (
            <g>
              <Label text="DEC 3 · CLOUDFLARE" />
              <Avatar id="pr2" x={540} y={730} r={100} photo={PHOTOS.prince} ring={C.coral} s={Math.max(0.001, pop(lt, k(82.4)))} />
              <g transform={`translate(${540 + 76} ${730 + 78}) scale(${Math.max(0.001, pop(lt, k(84.5)))})`}>
                <circle r={36} fill={C.white} stroke={C.edge} strokeWidth={2} filter="url(#chipShadow)" />
                <Logo k="cloudflare" x={0} y={0} h={22} />
              </g>
              <text x={540} y={896} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={52} letterSpacing={-1.5} fill={C.ink} opacity={clamp01(pop(lt, k(84.9)))}>
                Matthew Prince
              </text>
              <text x={540} y={942} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={30} fill={C.slateD} opacity={clamp01(pop(lt, k(84.4)))}>
                CEO, Cloudflare
              </text>
              <Chip x={540} y={1016} label="briefed on something significant" size={30} fill={C.red} color={C.white} scale={pop(lt, k(86.55))} />
              <ArticleCard id="nw" t={lt} s0={k(86.9)} x={70} y={1076} w={450} h={236} domain="newsweek.com" source="Newsweek" letter="N" badge="#D6342C" date="DEC 3" title="Cloudflare CEO Issues Urgent Warning Over Internet Encryption" size={24} img={IMGS.newsweek} tint="#F9E1DE" />
              <ArticleCard id="ft" t={lt} s0={k(87.4)} x={555} y={1076} w={450} h={236} domain="fortune.com" source="Fortune" letter="F" badge={C.blue} date="DEC 3" title="‘This isn’t over’: Cloudflare CEO says AI, not quantum computers, may be the threat" size={24} img={IMGS.fortune} />
            </g>
          );
        }}
      </Beat>

      {/* C: 2029 > 2027 */}
      <Beat t={t} a={c(88.4)} b={c(94.9)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(88.4);
          const strike = clamp01((lt - k(93.35)) / 10);
          const slide = eio(clamp01((lt - k(93.7)) / 14));
          const logoOut = 1 - clamp01((lt - k(92.2)) / 8);
          return (
            <g>
              <Label text="CLOUDFLARE · DEC 3" />
              <ArticleCard id="cf" t={lt} s0={k(88.5)} x={90} y={630} w={900} h={156} domain="blog.cloudflare.com/project-quantum-leap" source="Cloudflare Blog" brand="cloudflare" date="DEC 3, 2026" title="Cloudflare will be fully post-quantum in 2027" size={34} img={IMGS.cloudflare} tint="#FDEBDD" />
              <g opacity={clamp01(pop(lt, k(89.4))) * logoOut}>
                <circle cx={540} cy={990} r={118} fill="#FDEBDD" />
                <Logo k="cloudflare" x={540} y={990} h={96} />
              </g>
              <text x={540} y={1236} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={18} letterSpacing={3} fill={C.grey} opacity={clamp01((lt - k(90.4)) / 8)}>
                FULL POST-QUANTUM MIGRATION DEADLINE
              </text>
              <text x={330} y={1010} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={230} letterSpacing={-6} fill={C.grey} opacity={clamp01(pop(lt, k(92.45))) * (0.85 - 0.35 * slide)}>
                2029
              </text>
              <line x1={150} x2={150 + 360 * strike} y1={940} y2={940} stroke={C.red} strokeWidth={12} strokeLinecap="round" />
              <line x1={520} x2={520 + 70 * strike} y1={940} y2={940} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
              <polygon points="590,924 622,940 590,956" fill={C.ink} opacity={strike} />
              <text x={790} y={1010} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={260} letterSpacing={-6} fill={C.blue} opacity={slide} transform={`translate(${(1 - slide) * 60} 0)`}>
                2027
              </text>
              <Chip x={540} y={1138} label="−2 YEARS" size={34} fill={C.coral} color={C.white} rot={-4} scale={pop(lt, k(94.35))} />
            </g>
          );
        }}
      </Beat>

      {/* D: where things stand */}
      <Beat t={t} a={c(94.9)} b={c(102.3)}>
        {(lt) => {
          const k = (s: number) => c(s) - c(94.9);
          const xs = (yr: number) => 130 + (yr - 2026) * 205;
          const mv = eio(clamp01((lt - k(99.6)) / 36));
          const cx = xs(2029) + (xs(2027) - xs(2029)) * mv;
          const hue = interpolateColors(mv, [0, 1], [C.white, C.blue]);
          return (
            <g>
              <Label text="WHERE THINGS STAND" />
              <Chip x={540} y={730} label="RSA · not cracked" size={44} fill={C.green} color={C.white} scale={pop(lt, k(95.7))} />
              <g opacity={clamp01((lt - k(97.2)) / 10)}>
                <line x1={130} x2={950} y1={1040} y2={1040} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
                {[2026, 2027, 2028, 2029, 2030].map((yr) => (
                  <g key={yr}>
                    <line x1={xs(yr)} x2={xs(yr)} y1={1024} y2={1056} stroke={C.ink} strokeWidth={4} />
                    <text x={xs(yr)} y={1098} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill={C.slateD}>
                      {yr}
                    </text>
                  </g>
                ))}
              </g>
              <Chip x={xs(2030)} y={840} label="US gov · 2030" size={24} scale={pop(lt, k(98.0))} />
              <line x1={xs(2030)} x2={xs(2030)} y1={868} y2={1040} stroke={C.grey} strokeWidth={3} strokeDasharray="3 8" opacity={clamp01((lt - k(98.1)) / 8)} />
              <line x1={cx} x2={cx} y1={958} y2={1040} stroke={mv > 0.5 ? C.blue : C.grey} strokeWidth={3} strokeDasharray="3 8" opacity={clamp01((lt - k(98.6)) / 8)} />
              <Chip x={cx} y={930} label={mv > 0.5 ? "Cloudflare · 2027" : "Cloudflare · 2029"} size={24} fill={hue} color={mv > 0.5 ? C.white : C.ink} scale={pop(lt, k(98.6))} icon="cloudflare" />
              <circle cx={cx} cy={1040} r={16} fill={mv > 0.5 ? C.blue : C.grey} opacity={clamp01((lt - k(98.6)) / 8)} />
              <Chip x={540} y={1210} label="deadlines are moving forward" size={34} fill={C.ink} color={C.white} scale={pop(lt, k(100.4))} />
              <Src text="SOURCE · OPENAI.COM · CLOUDFLARE BLOG" />
            </g>
          );
        }}
      </Beat>
    </g>
  );
};

// ================================================================ dark exit (lock + final lines)
const FinalDark: React.FC<{f: number}> = ({f}) => {
  const a = SEC(103.5);
  const b = SEC(105.0);
  const l1 = pop(f, a, 16);
  const l2 = pop(f, b, 16);
  const endFade = 1 - clamp01((f - (T.part2 - 10)) / 10);
  const lockT = f - T.dark;
  const lk = clamp01(pop(f, T.dark + 4, 14));
  const ghost = clamp01((f - SEC(104.4)) / 24);
  const LX = 540;
  const LY = 1340;
  return (
    <g opacity={endFade}>
      {[0, 1, 2].map((i) => {
        const q = ((lockT * 0.9 + i * 38) % 114) / 114;
        return <circle key={i} cx={LX} cy={LY} r={190 + q * 230} fill="none" stroke={C.red} strokeWidth={3} opacity={0.22 * (1 - q) * lk} />;
      })}
      <circle cx={LX} cy={LY} r={300} fill={C.red} opacity={0.06 * lk} />
      <circle cx={LX} cy={LY} r={200} fill={C.red} opacity={0.08 * lk} />
      <Padlock x={LX} y={LY - 20} s={3.1} color="#E9E9EC" hole="#101012" opacity={lk} />
      <g opacity={ghost}>
        <Padlock x={LX} y={LY - 20} s={3.1} color="transparent" hole="transparent" crack={ghost} />
      </g>
      {Array.from({length: 14}).map((_, i) => {
        const r = mulberry32(i + 5);
        const px = LX - 40 + r() * 90;
        const k = ((lockT * (0.6 + r() * 0.8) + r() * 120) % 120) / 120;
        return <circle key={i} cx={px} cy={LY + 40 - k * 260} r={3 + r() * 3} fill={C.red} opacity={0.55 * (1 - k) * ghost} />;
      })}

      <g opacity={clamp01(l1) * (0.45 + 0.55 * (1 - clamp01((f - b) / 10)))} transform={`translate(0 ${(1 - l1) * 20})`}>
        <Lines x={540} y={700} lines={["not what has", "been broken."]} size={110} weight={400} font={SERIF} italic fill={C.muted} anchor="middle" lh={1.05} />
      </g>
      <g opacity={clamp01(l2)} transform={`translate(0 ${(1 - l2) * 20})`}>
        <text x={540} y={960} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={92} letterSpacing={-3} fill={C.white}>
          what they know
        </text>
        <text x={540} y={1060} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={92} letterSpacing={-3} fill={C.blueL}>
          could be coming.
        </text>
      </g>
      <text x={540} y={1560} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={15} letterSpacing={2} fill="#6B6B72">
        SOURCES · OPENAI · ANTHROPIC · CLOUDFLARE · NSA · AXIOS · REUTERS
      </text>
      <text x={540} y={1590} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={15} letterSpacing={2} fill="#6B6B72">
        FORTUNE · NEWSWEEK · TECHTARGET · FAST COMPANY
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- captions (top, 1-3 words, timed to the spoken word)
type Tok = {t: string; k: "p" | "x"; s: number; e: number};
type Phrase = {a: number; b: number; toks: Tok[]};

const PHRASES: Phrase[] = (() => {
  const groups: Tok[][] = [];
  let cur: Tok[] = [];
  let len = 0;
  for (const [raw, s, e] of VO) {
    const plain = raw.replace(/[[\]]/g, "");
    const tk: Tok = {t: plain, k: raw[0] === "[" ? "x" : "p", s: Math.round(s * FPS), e: Math.round(e * FPS)};
    if (cur.length && (cur.length >= 3 || len + plain.length + 1 > 17)) {
      groups.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(tk);
    len += plain.length + 1;
    if (/[.?!:]$/.test(plain)) {
      groups.push(cur);
      cur = [];
      len = 0;
    }
  }
  if (cur.length) groups.push(cur);
  return groups.map((g, i) => {
    const a = Math.max(0, g[0].s - 3);
    const last = g[g.length - 1];
    const nextA = i + 1 < groups.length ? Math.max(0, groups[i + 1][0].s - 3) : 1e9;
    return {a, b: Math.min(nextA, last.e + 12), toks: g};
  });
})();

const HandleDot: React.FC<{style: React.CSSProperties}> = ({style}) => (
  <span style={{position: "absolute", width: 16, height: 16, boxSizing: "border-box", background: C.white, border: `3px solid ${C.blue}`, borderRadius: 4, ...style}} />
);

const Captions: React.FC<{f: number; left: number; top: number; width: number; dark: boolean}> = ({f, left, top, width, dark}) => {
  const p = PHRASES.find((ph) => f >= ph.a && f < ph.b);
  if (!p) return null;
  const exit = clamp01((f - (p.b - 4)) / 4);
  const cur = p.toks.reduce((cc, tk, i) => (f >= tk.s - 1 ? i : cc), 0);
  return (
    <div style={{position: "absolute", left, top, width, textAlign: "center", whiteSpace: "nowrap", fontFamily: FONT, fontSize: 88, lineHeight: 1.15, letterSpacing: -2.5}}>
      {p.toks.map((tk, i) => {
        const ws = tk.s - 3;
        const wp = interpolate(f, [ws, ws + 5], [0, 1], {...CL, easing: Easing.out(Easing.cubic)});
        const base: React.CSSProperties = {
          display: "inline-block",
          position: "relative",
          margin: "0 0.12em",
          opacity: wp * (1 - exit),
          transform: `translateY(${(1 - wp) * 18 - exit * 6}px)`,
          filter: `blur(${(1 - wp) * 6 + exit * 8}px)`,
          fontWeight: 600,
          color: i < cur ? (dark ? "#6B6B72" : C.muted) : dark ? C.white : C.ink,
        };
        if (tk.k === "x") {
          Object.assign(base, {
            fontWeight: 800,
            color: dark ? C.white : C.ink,
            background: dark ? C.blue : C.bluePale,
            border: `3px solid ${dark ? C.blueL : C.blue}`,
            borderRadius: 18,
            padding: "0 0.24em",
            margin: "0 0.18em",
          });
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
const RsaPostQuantumReel: React.FC = () => {
  const f = useCurrentFrame();
  const vc = useVideoConfig();
  const S = getSafe(vc);
  const dk = clamp01((f - T.dark) / 14);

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
          <radialGradient id="ballB" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor={C.blueL} />
            <stop offset="0.55" stopColor={C.blue} />
            <stop offset="1" stopColor="#1B3F8F" />
          </radialGradient>
          <linearGradient id="avGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={C.bluePale} />
            <stop offset="1" stopColor="#F4F7FE" />
          </linearGradient>
          <linearGradient id="thumbShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={C.white} stopOpacity={0.55} />
            <stop offset="1" stopColor={C.white} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="jointGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#14213D" />
            <stop offset="0.6" stopColor="#1B3F8F" />
            <stop offset="1" stopColor={C.blue} />
          </linearGradient>
        </defs>

        <Fx f={f} a={T.hook} b={T.rsa}>
          <HookScene t={f - T.hook} />
        </Fx>
        <Fx f={f} a={T.rsa} b={T.quantum}>
          <RsaScene t={f - T.rsa} />
        </Fx>
        <Fx f={f} a={T.quantum} b={T.papers}>
          <QuantumScene t={f - T.quantum} />
        </Fx>
        <Fx f={f} a={T.papers} b={T.deadline}>
          <PaperScene t={f - T.papers} />
        </Fx>
        <Fx f={f} a={T.deadline} b={T.warn}>
          <DeadlineScene t={f - T.deadline} />
        </Fx>
        <Fx f={f} a={T.warn} b={T.part2}>
          <WarnScene t={f - T.warn} />
        </Fx>
        
        {WIPES.map(([c, color]) => (
          <Wipe key={c} f={f} c={c} color={color} />
        ))}

        {dk > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#0B0B0D" opacity={dk} />}
        {f >= T.dark && f < T.part2 && <FinalDark f={f} />}
        {f >= T.part2 && <Part2Scene t={f - T.part2} />}
      </svg>

      <Captions f={f} left={S.left} top={S.y0} width={S.w} dark={f >= T.dark + 8} />

      {VO_ON && (
        <>
            <Audio src={staticFile(VO_FILE)} />
            <Sequence from={T.part2}>
            <Audio src={staticFile(VO_FILE_2)} />
            </Sequence>
        </>
        )}
    </AbsoluteFill>
  );
};

export default RsaPostQuantumReel;