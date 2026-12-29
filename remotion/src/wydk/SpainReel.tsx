// The Life Atlas — "Your life in Barcelona" (Instagram reel, 1080x1920, 30 fps, ~2:18). Stills only, moved by code; the one clip is the globe.
// Pictures and the clip in public/spain/ (owner material, not committed).
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import TL from "./spain_timeline.json";
import { INK, CREAM, AMBER, back, ease, Lab, Big, Roll } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
export const ES_END = TL.end + .0;
type Cap = { a: number; b: number; en: string; de: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : ES_END }));
const MID: Record<string, number> = {};
const NO_BADGE = new Set<string>(["K17", "K46"]);   // the raised hand is there
// pictures whose faces reach the fixed top caption are zoomed from the top edge (owner: nothing on faces, no blurred fill)
const DROP: Record<string, number> = {};   // also used by clips (zoom from the top edge)
const LOW = new Set<string>([]);
// pictures where faces (or the joke) reach the top caption: the caption goes on the body or the ground instead (owner: nothing on faces)
const CAPY: Record<string, number> = { G3: 270, K04: 1650, K36: 1610, K11: 1070, K62: 1070, K13: 1330, K15: 1150, K17: 1150, K46: 1150, K20: 1500, K21: 1540, K43: 1500 };
const shotAt = (t: number) => (SHOTS.find((s) => s.a <= t && t < s.b) ?? SHOTS[0]).k;

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set<string>(["K16", "K22", "K25", "K29", "K40", "K61"]);
// owner-made clips: src, the part kept [from, to] in seconds, stretched or squeezed to fill the shot
const VIDS = TL.vids as unknown as Record<string, { src: string; trim: [number, number]; dur: number }>;
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = { K35: [.62, .45], K27: [.5, .55], K48: [.5, .55], K12: [.5, .56], K41: [.5, .56], K42: [.5, .56], K22: [.5, .5], K29: [.5, .5], K61: [.5, .55], K45: [.5, .5], K43: [.62, .36], K15: [.5, .4], K17: [.5, .3], K46: [.5, .3], K36: [.6, .5] };
// pictures that continue each other keep one camera move: [from, to]
const ZOOM: Record<string, [number, number]> = { K41: [1.02, 1.07], K42: [1.07, 1.16], K44: [1.02, 1.08], K45: [1.0, 1.12], K15: [1.0, 1.05], K17: [1.05, 1.0], K43: [1.02, 1.16], K14: [1.0, 1.1], K62: [1.08, 1.0], K11: [1.05, 1.0], K30: [1.02, 1.05], K31: [1.02, 1.05], K32: [1.02, 1.05] };
// the bike and Ciclovia shots always push forward down the road, so the stills travel
const FORWARD = new Set<string>(["K27", "K35", "K48"]);
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES = TL.ages as [number, number][];
const AGE_END = TL.age_end;
// the second and third rose are straight cuts: the same scene again is the joke
const INK_CUTS = new Set(AGES.filter(([t]) => !TL.noink.includes(t)).map(([t]) => t.toFixed(1)));

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (ZOOM[k]) z = ZOOM[k][0] + (ZOOM[k][1] - ZOOM[k][0]) * ease(Math.min(1, u / d));
  else if (FORWARD.has(k)) z = 1.02 + .1 * ease(Math.min(1, u / d));
  else if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  // small body movement by code: a hit, trembling knees, a held breath, a jump of joy, being squeezed
  let mx = 0, my = 0, rot = 0;
  if (k === "K09") { const q = Math.exp(-u * 5); mx = 26 * q * Math.sin(u * 70); my = 16 * q * Math.cos(u * 61); z += .06 * q; }
  if (k === "K20") { mx = 5 * Math.sin(u * 52); my = 3 * Math.sin(u * 67); z += .01; }
  if (k === "K29") { mx = 4 * Math.sin(u * 60); }
  if (k === "K42") { const q = Math.exp(-u * 4); my = 14 * q * Math.sin(u * 40); }
  if (k === "K59") { mx = 7 * Math.sin(u * 15); z += .012; rot = .5 * Math.sin(u * 15); }
  if (k === "K18" || k === "K46") { my = -14 * Math.abs(Math.sin(u * 9)); z += .02; }
  if (k === "K15") { rot = .45 * Math.sin(u * 5); z += .015; }
  const dy = DROP[k] ?? 0;
  const src = staticFile(`spain/${k}.jpg`);
  // DROP: pictures whose faces reach the fixed top caption are zoomed from the top edge, which pushes the faces down with no gap
  const zd = Math.min(1.45, 1 + dy / 520), zz = z * zd;
  const tf = `translate(${mx}px, ${my}px) rotate(${rot}deg) scale(${zz})`;
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={src} style={{ width: W, height: H, objectFit: "cover", transform: tf, transformOrigin: dy > 0 ? `${fx * 100}% 0%` : `${fx * 100}% ${fy * 100}%` }} />
  </AbsoluteFill>;
};

// paper confetti for the two cheers (code, on top of the painted confetti)
const Confetti: React.FC<{ u: number }> = ({ u }) => <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
  {Array.from({ length: 46 }, (_, j) => { const r = (n: number) => { const x = Math.sin(j * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    const y = -160 + r(1) * H * .8 + u * (330 + 300 * r(2)), x = r(3) * W + 40 * Math.sin(u * (2 + 2 * r(4)) + 6 * r(5)), w = 20 + 14 * r(6);
    return <rect key={j} x={-w / 2} y={-w / 3.4} width={w} height={w / 1.7} fill={["#E4483B", "#F2B632", "#3E8FD0", "#4CA65A", "#8D55A8"][j % 5]} stroke={INK} strokeWidth={3} transform={`translate(${x} ${y}) rotate(${360 * r(7) + u * 260 * (r(8) - .5)}) scale(1 ${Math.max(.2, Math.abs(Math.cos(u * 5 * (.5 + r(9)) + j)))})`} />; })}</svg>;
// K24: he starts in Catalan and switches to Spanish for her
const Bubble: React.FC<{ t: number }> = ({ t }) => { const [a, b] = TL.bubble as [number, number]; if (t < a) return null; const sp = t >= b, k = t - (sp ? b : a);
  return <div style={{ position: "absolute", left: 90, top: 630, transform: `scale(${Math.max(.05, back(k / .3))})`, transformOrigin: "220px 200px" }}>
    <svg width={460} height={220}><path d="M30 14 H430 Q446 14 446 30 V130 Q446 146 430 146 H250 L215 204 L200 146 H30 Q14 146 14 130 V30 Q14 14 30 14 Z" fill="#fff" stroke={INK} strokeWidth={8} strokeLinejoin="round" /></svg>
    <div style={{ position: "absolute", left: 14, width: 432, top: 34, textAlign: "center", fontFamily: "PH", fontSize: 76, lineHeight: 1.15, color: sp ? "#B23A2C" : "#1F5F9E" }}>{sp ? "¡Bienvenida!" : "Benvinguda!"}</div></div>; };
const Plus: React.FC<{ t: number }> = ({ t }) => { const k = t - TL.cm; if (k < 0) return null;
  return <div style={{ position: "absolute", left: 60, top: 760, transform: `scale(${Math.max(.05, back(k / .3))}) rotate(-6deg)` }}><Big s={104} c={AMBER} sw={11}>+11 cm</Big></div>; };

// ---------- cards on the pictures (top area kept clear in every picture)
const Card: React.FC<{ k: number; d: number; children: React.ReactNode; y: number }> = ({ k, d, children, y }) => {
  if (k < 0 || k >= d) return null;
  const al = Math.min(1, k / .1) * Math.min(1, (d - k) / .15);
  return <div style={{ position: "absolute", left: 110, right: 110, top: y, padding: "26px 0 30px", background: CREAM, border: `7px solid ${INK}`, borderRadius: 30,
    boxShadow: "12px 14px 0 rgba(19,27,26,.6)", textAlign: "center", opacity: al, transform: `scale(${back(k / .3)}) rotate(${(1 - Math.min(1, k / .3)) * -2}deg)` }}>{children}</div>;
};
type CardDef = { a: number; b: number; h: number; y?: number; body: (k: number) => React.ReactNode };
const CARDS: CardDef[] = [
  { a: TL.endcard, b: 1e9, h: 360, y: 290, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab><Lab s={50} c="#A3421F" style={{ marginTop: 12 }}>¿Qué país será el próximo?<br />Dínoslo en los comentarios</Lab></> },
];

// the country name pops in when the globe lands on the city
const Title: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = TL.title as [number, number]; if (t < a || t >= b) return null;
  const k = t - a, s = back(Math.min(1, k / .4)), al = Math.min(1, (b - t) / .2);
  return <div style={{ position: "absolute", left: 0, right: 0, top: 1330, display: "flex", justifyContent: "center", alignItems: "center", gap: 24, opacity: al, transform: `scale(${s}) rotate(${(1 - Math.min(1, k / .4)) * -4}deg)` }}>
    <Big s={150} c={AMBER} sw={13}>SPAIN</Big></div>;
};

const AgeBadge: React.FC<{ t: number }> = ({ t }) => {
  if (t < AGES[0][0] || t >= AGE_END) return null;
  const j = AGES.reduce((m, [a], i) => (a <= t ? i : m), 0), [a, n] = AGES[j], prev = j ? AGES[j - 1][1] : n, k = t - a;
  const shown = Math.round(prev + (n - prev) * ease(Math.min(1, k / .6))), s = k < .6 ? Math.max(.1, back(k / .35)) : 1;
  return <div style={{ position: "absolute", left: 60, top: 268, width: 300, height: 124, background: AMBER, border: `7px solid ${INK}`, borderRadius: 24, boxShadow: "8px 10px 0 rgba(19,27,26,.6)",
    display: "flex", alignItems: "center", justifyContent: "center", gap: 18, transform: `scale(${s})`, zIndex: 3 }}>
    <Big s={56} c={INK} sw={0}>AGE</Big><Big s={96} c={CREAM} sw={7}>{shown}</Big></div>;
};

const Caption: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  const c = CAPS.find((x) => x.a <= t && t < x.b + .05); if (!c) return null;
  const k = t - c.a, al = Math.min(1, k / .08);
  y = CAPY[shotAt(c.a + .02)] ?? 420;   // a caption keeps the spot of the shot it starts on, so it never jumps at a cut
  // one line each, as large as the width allows (Patrick Hand is about .39 em at most per letter)
  const low = ["K11", "K62"].includes(shotAt(c.a + .02)), fit = (n: number, top: number) => Math.max(50, Math.min(top, Math.floor(950 / ((n > 32 ? .36 : .39) * n))));
  const es = fit(c.en.length, low ? 70 : 96), js = fit(c.de.length, low ? 60 : 74);
  return <div style={{ position: "absolute", right: 50, left: 50, top: y, textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: es, lineHeight: 1.04, textWrap: "balance" as any, color: CREAM, WebkitTextStroke: `15px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
    {c.de && c.de !== c.en && <div style={{ marginTop: 6, fontFamily: "PH", fontSize: js, lineHeight: 1.08, color: "#FFCB5C", WebkitTextStroke: `14px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.de}</div>}
  </div>;
};

// ink-pull between chapters (the series' cut)
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 32) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .05).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i], u = t - s.a, d = s.b - s.a;
  const v = VIDS[s.k];
  if (v) { const len = v.trim[1] - v.trim[0];
    // the clip plays at its own speed (never stretched); if the shot is longer, its last frame holds with a gentle push
    if (u >= len - .02) { const e = ease(Math.min(1, (u - len) / Math.max(.3, d - len)));
      return <AbsoluteFill style={{ overflow: "hidden" }}><Img src={staticFile(`spain/${s.k}_end.jpg`)} style={{ width: W, height: H, transform: s.k === "G3" ? "none" : `scale(${1 + .03 * e})` }} /></AbsoluteFill>; }
    return <Sequence from={Math.round(s.a * FPS)} layout="none"><AbsoluteFill style={{ overflow: "hidden" }}><OffthreadVideo src={staticFile(v.src)} startFrom={Math.round(v.trim[0] * FPS)} muted style={{ width: W, height: H, objectFit: "cover" }} /></AbsoluteFill></Sequence>; }
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("es-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("greece/PatrickHand.woff2")})`).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const SpainReel: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[i];
  let body: React.ReactNode = <ShotView i={i} t={t} />;
  const p = (t - s.a) / .3;
  if (i > 0 && p < 1 && INK_CUTS.has(s.a.toFixed(1))) body = <><ShotView i={i - 1} t={SHOTS[i - 1].b - .01} /><AbsoluteFill style={{ clipPath: jag(ease(p), i) }}>{body}</AbsoluteFill></>;
  const card = CARDS.find((c) => c.a <= t && t < c.b);
  const graphic = s.k === "G3";
  // the AGE badge sits at the top (y 268-392); once it is on screen, cards start below it
  const cy = t >= AGES[0][0] && t < AGE_END ? 420 : 330;
  // a card with its own spot (under the top caption) leaves the caption at the top
  // C09-C12 (owner: no zoom on C09-C11): the caption moves off the shouting mum instead
  const capY = CAPY[s.k] ?? 420;   // one fixed spot for every caption, under the AGE badge: jumping around was hard to read, and Instagram covers the bottom
  const noCap = false;
  return <AbsoluteFill style={{ background: INK }}>
    {body}
    {!graphic && !(s.k in CAPY) && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,.32), rgba(19,27,26,0) 38%)" }} />}
    {CARDS.map((c, j) => <Card key={j} k={t - c.a} d={c.b - c.a} y={c.y ?? (LOW.has(shotAt(c.a + .02)) ? 1250 : 700)}>{c.body(t - c.a)}</Card>)}
    {(s.k === "K18" || s.k === "K46") && <Confetti u={t - s.a + .6} />}
    {s.k === "K24" && <Bubble t={t} />}
    {s.k === "K19" && <Plus t={t} />}
    <Title t={t} />
    {!NO_BADGE.has(s.k) && <AgeBadge t={t} />}
    {t < TL.endcard - .05 && !noCap && <Caption t={t} y={capY} />}
  </AbsoluteFill>;
};
