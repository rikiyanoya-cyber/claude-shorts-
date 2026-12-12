// The Life Atlas — "Your life in Doha" (Instagram reel, 1080x1920, 30 fps, 2:03). Built like KoreaReel.
// Captions: English with Arabic under it. Pictures, Migoo clip frames and the Arabic font in public/qatar/ (not committed).
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import TL from "./qatar_timeline.json";
import { INK, CREAM, AMBER, BRICK, SAGE, back, ease, Lab, Big, Roll } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
const GLOBE_LAST = 171;
export const QA_END = TL.end + .9;
type Cap = { a: number; b: number; en: string; de: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : QA_END }));
const BOTTOM_KEYS: string[] = ["Q01", "Q02", "Q07", "Q11", "Q38", "Q10", "Q13", "Q15", "Q21", "Q24", "Q25", "Q26", "Q27", "Q28", "Q30", "Q31", "Q36", "Q37", "Q39", "Q40", "Q49", "Q50", "Q51", "Q52", "Q55"];
// Q06: the poster face sits where the top caption goes and the waiting room fills the bottom: caption above it, no AGE badge there
// Q29: grandma on her balcony at the top, tiny people in the street below: caption on the building front
const MID: Record<string, number> = { Q06: 40, Q29: 1130 };
const NO_BADGE = new Set(["Q06", "Q50"]);
// cards drop to the lower third on pictures whose faces reach the top (owner: nothing on faces)
const DROP: Record<string, number> = { Q04: 120, Q06: 300, Q10: 150, Q21: 330, Q36: 200, Q37: 240, Q40: 230, Q44: 160, Q45: 160, Q49: 80, Q50: 330, Q51: 160, Q52: 160 };
const LOW = new Set<string>(["Q36", "Q38", "Q40", "Q55"]);
const shotAt = (t: number) => (SHOTS.find((s) => s.a <= t && t < s.b) ?? SHOTS[0]).k;
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set(["Q02", "Q20", "Q27", "Q32", "Q46", "Q54"]);
// Migoo clips (frames in public/qatar/vQxx/): played as they are, the last frame held if the shot runs longer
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
  const src = VIDS[k] ? staticFile(`qatar/v${k}/f${String(Math.min(Math.round(VIDS[k] * FPS), Math.floor(u * FPS) + 1)).padStart(4, "0")}.jpg`) : staticFile(`qatar/${k}.jpg`);
  const tf = VIDS[k] ? "none" : `scale(${z})`;
  // DROP: pictures whose faces reach the top are lowered so the fixed top caption stays off faces; a blurred copy fills the gap
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    {dy > 0 && <Img src={src} style={{ position: "absolute", width: W, height: H, objectFit: "cover", transform: "scale(1.15)", filter: "blur(28px) brightness(.8)" }} />}
    <div style={{ position: "absolute", left: 0, top: dy, width: W, height: H, overflow: "hidden", boxShadow: dy > 0 ? "0 -18px 40px rgba(19,27,26,.45)" : undefined }}>
      <Img src={src} style={{ width: W, height: H, objectFit: "cover", transform: tf, transformOrigin: `${fx * 100}% ${fy * 100}%` }} />
    </div>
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
      {c.kind === "roll" ? <Roll k={k} to={Number(c.l1)} d={.9} s={c.s} c={col} suf={c.l2} /> : <Big s={c.s} c={col}>{c.l1}</Big>}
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
  const es = c.en.length < 26 ? 76 : c.en.length < 48 ? 66 : 56, js = c.de.length < 30 ? 54 : c.de.length < 55 ? 46 : 40;
  return <div style={{ position: "absolute", left: 50, right: 50, ...(y > 1500 ? { bottom: 110 } : { top: y }), textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: es, lineHeight: 1.08, color: CREAM, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
    <div dir="rtl" style={{ marginTop: 12, fontFamily: "AR", fontWeight: 700, fontSize: js, lineHeight: 1.2, color: AMBER, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.de}</div>
  </div>;
};

// ink-pull between chapters (the series' cut)
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 32) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .05).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i], u = t - s.a, d = s.b - s.a;
  if (s.k === "G0") return <Img src={staticFile(`qatar/globe/f${String(Math.min(GLOBE_LAST, Math.round(t * FPS))).padStart(4, "0")}.jpg`)} style={{ width: W, height: H }} />;   // the series' space-globe roulette
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("gr-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("greece/PatrickHand.woff2")})`).load(), new FontFace("AR", `url(${staticFile("qatar/ar.woff2")})`, { weight: "700" }).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const QatarReel: React.FC = () => {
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
  // owner: captions never on a face. Every Greece picture keeps faces in the middle band, so the caption sits at the top under the
  // AGE badge; when a card is up (the army pay) it drops to the bottom; BOTTOM lists pictures whose faces reach up high.
  const BOTTOM = new Set<string>(BOTTOM_KEYS);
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
