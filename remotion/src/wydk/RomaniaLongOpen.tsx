// "Stay or Leave?" (Romania long-form, 1920x1080) — the opening 33 s, built from the repo's long-form parts:
//  - camerawork.ts (24 film moves): every picture shot gets a named move from the dictionary, chosen by its README rules
//    (hook = crane up, explanation = gentle pan/zoom, big reaction = crash zoom, scene change = whip pan, close = tilt/dolly out)
//  - scripts/ia/RULES_ja.md: a change every 2-3 s in the first 30 s, pictures stay within ~1.12x (1376 px sources go soft beyond)
//  - world-shorts: the globe and flat Europe map plates (d3-geo, Natural Earth) and the 3D Europe board (Blender, europe_board.py),
//    15 fps 3D frames motion-interpolated to 30 fps as in tools/interp.sh
//  - the series look: cream cards, Luckiest Guy / Patrick Hand (the fonts used on Instagram), ink-pull cuts, light grain
// Assets in public/rolong/ are the owner's pictures and plates (not committed). Sound is mixed separately and muxed after.
import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import { cameraAt, xfCss, blurCss, Move } from "../camera/camerawork";

const FPS = 30, W = 1920, H = 1080;
const INK = "#131B1A", CREAM = "#EFE4C8", AMBER = "#E8A94A";
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
const ease = Easing.bezier(.42, 0, .25, 1);
const back = (u: number) => { u = Math.max(0, Math.min(1, u)); const k = 1.7; return 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2; };
export const RL_OPEN_END = 32.9;

const useFonts = () => {
  const [h] = React.useState(() => delayRender("rl-fonts"));
  React.useEffect(() => {
    Promise.all([new FontFace("LG", `url(${staticFile("rolong/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("rolong/PatrickHand.woff2")})`).load()])
      .then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
};

// ---- picture shots: [picture, start s, end s, camera move, intensity, focus x %, focus y %]
type PicShot = { kind: "pic"; img: string; a: number; b: number; move: Move; i: number; fx: number; fy: number; zoom?: number };
type SeqShot = { kind: "seq"; dir: string; first: number; a: number; b: number; fps: number; fadeIn?: number };
type Shot = PicShot | SeqShot;
const SHOTS: Shot[] = [
  { kind: "pic", img: "c01", a: 0, b: 4.4, move: "crane up", i: .35, fx: 50, fy: 48, zoom: 1.08 },     // hook: rise and reveal both papers
  { kind: "pic", img: "c01", a: 4.4, b: 6.6, move: "pan right", i: .35, fx: 52, fy: 50, zoom: 1.1 },   // to the paper with the coin stack
  { kind: "pic", img: "c01", a: 6.6, b: 8.9, move: "zoom in", i: .45, fx: 46, fy: 36, zoom: 1.04 },    // "Do you go?" — onto his face
  { kind: "pic", img: "c02", a: 8.9, b: 10.9, move: "zoom in", i: .4, fx: 52, fy: 40, zoom: 1.04 },
  { kind: "pic", img: "c03", a: 10.9, b: 13.42, move: "crash zoom", i: .55, fx: 44, fy: 34, zoom: 1.0 }, // big reaction: eyes turn to coins
  { kind: "seq", dir: "globe", first: 402, a: 13.42, b: 17.35, fps: 30 },                                 // code globe (whip pan in)
  { kind: "seq", dir: "board", first: 1, a: 17.35, b: 21.35, fps: 30, fadeIn: .45 },                     // 3D board (match cut on Romania)
  { kind: "seq", dir: "plates", first: 641, a: 21.35, b: 26.22, fps: 30, fadeIn: .45 },                  // flat map, EU tinted, the eastern edge
  { kind: "pic", img: "c04", a: 26.22, b: 29.5, move: "dolly out", i: .4, fx: 55, fy: 62, zoom: 1.0 }, // the closed border
  { kind: "pic", img: "c06", a: 29.5, b: 32.9, move: "tilt up", i: .25, fx: 52, fy: 64, zoom: 1.06 },  // the barrier is up: look up at it
];
const WIPE = .32;

const Pic: React.FC<{ s: PicShot; t: number }> = ({ s, t }) => {
  const d = Math.round((s.b - s.a) * FPS), f = Math.round((t - s.a) * FPS);
  const c = cameraAt({ move: s.move, duration_frames: d, intensity: s.i, seed: Math.round(s.a * 10) }, Math.max(0, Math.min(d, f)), W, H);
  // single painted layer: the frame move plus the subject layer (the picture is one plane)
  const z = s.zoom ?? 1, ox = (50 - s.fx) / 100 * W * (z - 1) * 2, oy = (50 - s.fy) / 100 * H * (z - 1) * 2;
  return (
    <AbsoluteFill style={{ transform: xfCss(c.frame, c.frame.persp ?? ""), filter: blurCss(c.frame.blur), transformOrigin: "50% 50%" }}>
      <AbsoluteFill style={{ transform: `${xfCss(c.subject)} translate(${ox}px, ${oy}px) scale(${z})`, transformOrigin: `${s.fx}% ${s.fy}%` }}>
        <Img src={staticFile(`rolong/${s.img}.jpg`)} style={{ width: W, height: H, objectFit: "cover" }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const SeqPic: React.FC<{ s: SeqShot; t: number }> = ({ s, t }) => {
  const n = s.first + Math.min(Math.round((s.b - s.a) * s.fps) - 1, Math.max(0, Math.floor((t - s.a) * s.fps)));
  const name = s.dir === "board" ? `rolong/board/f${String(n).padStart(4, "0")}.jpg` : `rolong/${s.dir}/f${String(n).padStart(5, "0")}.jpg`;
  return <Img src={staticFile(name)} style={{ width: W, height: H }} />;
};
const ShotView: React.FC<{ s: Shot; t: number }> = ({ s, t }) => s.kind === "pic" ? <Pic s={s} t={t} /> : <SeqPic s={s} t={t} />;

// ink-pull cut: the next shot is pulled over the last one with a ragged, slightly tilted front
const jag = (p: number, k: number) => {
  const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 20) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + 5 * Math.sin(y / 2.9 + 3 * k) + (y - H / 2) * .06).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`;
};

// ---- code-made info cards (numbers only; the story stays in pictures)
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const Card: React.FC<{ t: number; a: number; b: number; x: number; y: number; w: number; children: (k: number) => React.ReactNode }> = ({ t, a, b, x, y, w, children }) => {
  if (t < a || t >= b) return null;
  const k = t - a, al = Math.min(1, k / .12) * Math.min(1, (b - t) / .15), sc = back(k / .3);
  return <div style={{ position: "absolute", left: x, top: y, width: w, padding: "22px 0 24px", background: CREAM, border: `6px solid ${INK}`, borderRadius: 26,
    boxShadow: "12px 14px 0 rgba(19,27,26,.6)", textAlign: "center", opacity: al, transform: `scale(${sc}) rotate(${(1 - Math.min(1, k / .3)) * -2}deg)` }}>{children(k)}</div>;
};
const Lab: React.FC<{ s: number; children: React.ReactNode }> = ({ s, children }) => <div style={{ fontFamily: "PH", fontSize: s, color: INK, lineHeight: 1.1 }}>{children}</div>;
const Big: React.FC<{ s: number; c?: string; children: React.ReactNode }> = ({ s, c = AMBER, children }) =>
  <div style={{ fontFamily: "LG", fontSize: s, color: c, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "6px 8px 0 rgba(19,27,26,.55)", lineHeight: 1.05 }}>{children}</div>;
// numbers that roll up and land with a small bounce
const Roll: React.FC<{ k: number; to: number; d?: number; s: number }> = ({ k, to, d = 1.6, s }) => {
  const u = interpolate(k, [0, d], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) }), land = k > d ? 1 + .08 * Math.exp(-(k - d) * 9) * Math.sin((k - d) * 30) : 1;
  return <div style={{ transform: `scale(${land})` }}><Big s={s}>{fmt(to * u)}</Big></div>;
};
const Cards: React.FC<{ t: number }> = ({ t }) => <>
  <Card t={t} a={5.75} b={8.85} x={110} y={110} w={560}>{() => <><Lab s={44}>SAME WORK</Lab><Big s={128}>×2.5 PAY</Big></>}</Card>
  <Card t={t} a={9.3} b={13.4} x={90} y={96} w={760}>{(k) => <><Roll k={k} to={4.6e6} d={1.8} s={108} /><Lab s={46}>people born in Romania live abroad</Lab><Lab s={30}>UN DESA 2024</Lab></>}</Card>
  <Card t={t} a={15.9} b={17.3} x={1300} y={120} w={470}>{() => <Big s={120} c={CREAM}>AGAIN.</Big>}</Card>
  <Card t={t} a={18.2} b={21.3} x={110} y={110} w={600}>{(k) => <><Lab s={48}>ROMANIA</Lab><Roll k={k - .3} to={19e6} d={1.6} s={112} /><Lab s={42}>people</Lab></>}</Card>
  <Card t={t} a={22.5} b={26.15} x={1320} y={150} w={420}>{() => <Lab s={44}>EASTERN EDGE<br />OF THE EU</Lab>}</Card>
</>;

// light film grain and a soft vignette over everything (series texture, kept subtle)
const Grain: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <svg width={W} height={H}><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} seed={f % 7} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width={W} height={H} filter="url(#g)" opacity={.06} /></svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 58%, rgba(10,14,14,.38) 100%)" }} />
  </AbsoluteFill>
);

export const RomaniaLongOpen: React.FC = () => {
  useFonts();
  const f = useCurrentFrame(), t = f / FPS;
  const k = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[k], prev = SHOTS[k - 1];
  const u = (t - s.a) / WIPE, inCut = k > 0 && u < 1;
  let body: React.ReactNode;
  if (inCut && prev && s.kind === "seq" && s.dir === "globe") {
    // whip pan out of the big reaction into the spinning globe: both slide with motion blur
    const p = interpolate(u, [0, 1], [0, 1], { ...cl, easing: ease });
    body = <>
      <AbsoluteFill style={{ transform: `translateX(${-p * W}px)`, filter: `blur(${Math.sin(p * Math.PI) * 22}px)` }}><ShotView s={prev} t={prev.b - .01} /></AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(1 - p) * W}px)`, filter: `blur(${Math.sin(p * Math.PI) * 22}px)` }}><ShotView s={s} t={t} /></AbsoluteFill>
    </>;
  } else if (k > 0 && prev && s.kind === "seq" && s.fadeIn && t - s.a < s.fadeIn) {
    // match cut on Romania: dissolve (globe -> 3D board -> flat map keep Romania near the same place)
    const p = interpolate(t - s.a, [0, s.fadeIn], [0, 1], { ...cl, easing: ease });
    body = <><ShotView s={prev} t={prev.b - .01} /><AbsoluteFill style={{ opacity: p }}><ShotView s={s} t={t} /></AbsoluteFill></>;
  } else if (inCut && prev) {
    body = <><ShotView s={prev} t={prev.b - .01} /><AbsoluteFill style={{ clipPath: jag(interpolate(u, [0, 1], [0, 1], { ...cl, easing: ease }), k) }}><ShotView s={s} t={t} /></AbsoluteFill></>;
  } else body = <ShotView s={s} t={t} />;
  const fade = interpolate(t, [RL_OPEN_END - .6, RL_OPEN_END], [1, 0], cl);
  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: fade }}>{body}<Cards t={t} /></AbsoluteFill>
      <Grain f={f} />
    </AbsoluteFill>
  );
};
