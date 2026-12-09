// The World You Don't Know — "Your life in Athens" (Instagram reel, 1080x1920, 30 fps, 2:31). Built like EgyptReel.
// Captions: English with Greek under it. Pictures in public/greece/ (owner material, not committed).
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import { geoOrthographic, geoPath, geoGraticule10 } from "d3-geo";
import TL from "./greece_timeline.json";
import { INK, CREAM, AMBER, TEAL, TEALD, SAGE, BRICK, SEA, prog, back, ease, fmt, Lab, Big, useWorld } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
export const GR_END = TL.end + .9;
type Cap = { a: number; b: number; en: string; de: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : GR_END }));
const BOTTOM_KEYS: string[] = ["G02", "G05", "G10", "G13", "G14", "G17", "G26", "G29", "G34", "G35", "G36", "G41", "G44", "G45", "G48", "G61", "G62", "G63", "G64"];
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set(["G09", "G14", "G19", "G26", "G31", "G36", "G45", "G49", "G51", "G59", "G64"]);
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = {};
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES: [number, number][] = [[4.6, 0], [16.0, 7], [48.2, 16], [66.6, 18], [77.7, 22], [88.5, 30], [129.2, 33], [135.7, 67]];
const AGE_END = 146.2;
const INK_CUTS = new Set(AGES.map(([t]) => t.toFixed(1)));

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={staticFile(`greece/${k}.jpg`)} style={{ width: W, height: H, objectFit: "cover", transform: `scale(${z})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }} />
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
  { a: 70.64, b: 74.0, h: 300, y: 1190, body: () => <><Lab s={56}>ARMY PAY, UNTIL 2026</Lab><Big s={150} c={BRICK}>€8.80</Big><Lab s={56}>a month</Lab></> },
  { a: 74.1, b: 75.3, h: 300, y: 1190, body: () => <><Lab s={56}>NOW</Lab><Big s={150}>€50</Big><Lab s={56}>a month</Lab></> },
  { a: 148.5, b: 1e9, h: 360, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab></> },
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
    <div style={{ marginTop: 12, fontFamily: "GR, GRL", fontWeight: 700, fontSize: js, lineHeight: 1.2, color: AMBER, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.de}</div>
  </div>;
};

// ink-pull between chapters (the series' cut)
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 32) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .05).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i], u = t - s.a, d = s.b - s.a;
  if (s.k === "G0") return <Img src={staticFile(`greece/globe/f${String(Math.min(137, Math.round(t * FPS))).padStart(4, "0")}.jpg`)} style={{ width: W, height: H }} />;   // the series' space-globe roulette
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("gr-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("greece/PatrickHand.woff2")})`).load(), new FontFace("GR", `url(${staticFile("greece/greek.woff2")})`, { weight: "700" }).load(), new FontFace("GRL", `url(${staticFile("greece/greek_latin.woff2")})`, { weight: "700" }).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const GreeceReel: React.FC = () => {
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
  const capY = graphic ? 1330 : card || BOTTOM.has(s.k) ? 1660 : cy + 20;
  const noCap = false;
  return <AbsoluteFill style={{ background: INK }}>
    {body}
    {!graphic && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,.35), rgba(19,27,26,0) 32%)" }} />}
    {!graphic && (card || BOTTOM.has(s.k)) && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,0) 72%, rgba(19,27,26,.4))" }} />}
    {CARDS.map((c, j) => <Card key={j} k={t - c.a} d={c.b - c.a} y={c.y ?? cy}>{c.body(t - c.a)}</Card>)}
    <AgeBadge t={t} />
    {t < 148.45 && !noCap && <Caption t={t} y={capY} />}
  </AbsoluteFill>;
};
