// The Life Atlas — "Your life in Liverpool" (Instagram reel, 1080x1920, 30 fps, 1:42). Built like EnglandReel.
// Captions: English only (narration only, no character voices). Pictures and Migoo clip frames in public/england/ (not committed).
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import TL from "./england_timeline.json";
import { INK, CREAM, AMBER, BRICK, SAGE, back, ease, Lab, Big, Roll } from "./rolongGraphics";
const RED = "#D8402F", BLUE = "#3A6FD0";   // plain kit colours, no club marks

const W = 1080, H = 1920, FPS = 30;
const GLOBE_LAST = 167;
export const EN_END = TL.end + .9;
type Cap = { a: number; b: number; en: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : EN_END }));
const MID: Record<string, number> = {};
const NO_BADGE = new Set<string>([]);
// pictures whose faces reach the fixed top caption are zoomed from the top edge (owner: nothing on faces, no blurred fill)
// E15/E16: the pictures end in a flat blue band (bottom 16%); zooming from the top edge pushes it out
const DROP: Record<string, number> = { E15: 104, E16: 104 };
const LOW = new Set<string>([]);
const shotAt = (t: number) => (SHOTS.find((s) => s.a <= t && t < s.b) ?? SHOTS[0]).k;
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set(["E04", "E10", "E13", "E14", "E19", "E23", "E24"]);
// Migoo clips (frames in public/england/vExx/): played as they are, the last frame held if the shot runs longer
const VIDS = TL.vids as Record<string, number>;
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = {};
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES = TL.ages as [number, number][];
const AGE_END = TL.age_end;
const INK_CUTS = new Set(AGES.map(([t]) => t.toFixed(1)));

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  const dy = DROP[k] ?? 0;
  const src = VIDS[k] ? staticFile(`england/v${k}/f${String(Math.min(Math.round(VIDS[k] * FPS), Math.floor(u * FPS) + 1)).padStart(4, "0")}.jpg`) : staticFile(`england/${k}.jpg`);
  // DROP: pictures whose faces reach the fixed top caption are zoomed from the top edge, which pushes the faces down with no gap
  const zd = Math.min(1.45, 1 + dy / 520), zz = (VIDS[k] ? 1 : z) * zd;
  const tf = zz === 1 ? "none" : `scale(${zz})`;
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={src} style={{ width: W, height: H, objectFit: "cover", transform: tf, transformOrigin: dy > 0 ? `${fx * 100}% 0%` : `${fx * 100}% ${fy * 100}%` }} />
  </AbsoluteFill>;
};

// ---------- code-made graphics: none besides the cards (owner: pictures carry the story)

// ---------- cards on the pictures (top area kept clear in every picture)
const Card: React.FC<{ k: number; d: number; children: React.ReactNode; y: number }> = ({ k, d, children, y }) => {
  if (k < 0 || k >= d) return null;
  const al = Math.min(1, k / .1) * Math.min(1, (d - k) / .15);
  return <div style={{ position: "absolute", left: 110, right: 110, top: y, padding: "26px 0 30px", background: CREAM, border: `7px solid ${INK}`, borderRadius: 30,
    boxShadow: "12px 14px 0 rgba(19,27,26,.6)", textAlign: "center", opacity: al, transform: `scale(${back(k / .3)}) rotate(${(1 - Math.min(1, k / .3)) * -2}deg)` }}>{children}</div>;
};
type CardDef = { a: number; b: number; h: number; y?: number; body: (k: number) => React.ReactNode };
const CARDS: CardDef[] = [
  ...(TL.cards as { a: number; b: number; kind: string; title: string; l1: string; l2: string; c: string; s: number; l2at: number; y?: number }[]).map((c): CardDef => {
    const col = ({ AMBER, BRICK, SAGE } as Record<string, string>)[c.c] ?? AMBER;
    return { a: c.a, b: c.b, h: 0, y: c.y, body: (k) => <>
      <Lab s={58}>{c.title}</Lab>
      {c.kind === "club" ? <><Big s={c.s} c={RED}>{c.l1}</Big><Big s={c.s} c={BLUE}>{c.l2}</Big></> : c.kind === "roll" ? <Roll k={k} to={Number(c.l1)} d={.9} s={c.s} c={col} suf={c.l2} /> : <Big s={c.s} c={col}>{c.l1}</Big>}
      {c.kind === "b2" && c.l2 && <div style={{ opacity: Math.min(1, (k - c.l2at) / .1), transform: `scale(${k < c.l2at ? 0 : back((k - c.l2at) / .3)})` }}><Big s={c.s} c={col}>{c.l2}</Big></div>}
    </> };
  }),
  { a: TL.endcard, b: 1e9, h: 360, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab></> },
];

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
  const es = c.en.length < 26 ? 76 : c.en.length < 48 ? 66 : 56;
  return <div style={{ position: "absolute", left: 50, right: 50, ...(y > 1500 ? { bottom: 110 } : { top: y }), textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: es, lineHeight: 1.08, color: CREAM, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
  </div>;
};

// ink-pull between chapters (the series' cut)
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 32) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .05).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i], u = t - s.a, d = s.b - s.a;
  if (s.k === "G0") return <Img src={staticFile(`england/globe/f${String(Math.min(GLOBE_LAST, Math.round(t * FPS))).padStart(4, "0")}.jpg`)} style={{ width: W, height: H }} />;   // the series' space-globe roulette
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("gr-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("greece/PatrickHand.woff2")})`).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const EnglandReel: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[i];
  let body: React.ReactNode = <ShotView i={i} t={t} />;
  const p = (t - s.a) / .3;
  if (i > 0 && p < 1 && INK_CUTS.has(s.a.toFixed(1))) body = <><ShotView i={i - 1} t={SHOTS[i - 1].b - .01} /><AbsoluteFill style={{ clipPath: jag(ease(p), i) }}>{body}</AbsoluteFill></>;
  const card = CARDS.find((c) => c.a <= t && t < c.b);
  const graphic = s.k === "G0";
  // the AGE badge sits at the top (y 268-392); once it is on screen, cards start below it
  const cy = t >= AGES[0][0] && t < AGE_END ? 420 : 330;
  // a card with its own spot (under the top caption) leaves the caption at the top
  const capY = 420;   // one fixed spot for every caption, under the AGE badge: jumping around was hard to read, and Instagram covers the bottom
  const noCap = false;
  return <AbsoluteFill style={{ background: INK }}>
    {body}
    {!graphic && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,.45), rgba(19,27,26,0) 40%)" }} />}
    {CARDS.map((c, j) => <Card key={j} k={t - c.a} d={c.b - c.a} y={c.y ?? (LOW.has(shotAt(c.a + .02)) ? 1250 : 700)}>{c.body(t - c.a)}</Card>)}
    {!NO_BADGE.has(s.k) && <AgeBadge t={t} />}
    {t < TL.endcard - .05 && !noCap && <Caption t={t} y={capY} />}
  </AbsoluteFill>;
};
