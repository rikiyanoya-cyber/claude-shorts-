// The World You Don't Know — "Your life in Switzerland" (Instagram reel, 1080x1920, 30 fps, 2:23). Built like TokyoReel.
// Captions: English with German under it. Pictures in public/swiss/ (owner material, not committed).
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import { geoOrthographic, geoPath, geoGraticule10 } from "d3-geo";
import TL from "./swiss_timeline.json";
import { INK, CREAM, AMBER, TEAL, TEALD, SAGE, BRICK, SEA, prog, back, ease, fmt, Lab, Big, useWorld } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
export const SW_END = TL.end + .9;
type Cap = { a: number; b: number; en: string; de: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : SW_END }));
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set(["S06", "S12", "S13", "S19", "S25", "S26", "S29", "S35", "S37", "S41"]);
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = { S04: [.5, .45], S07: [.55, .38], S35: [.45, .4], S40: [.5, .55], S42: [.75, .72], S13: [.6, .45], S19: [.6, .7] };
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES: [number, number][] = [[18.8, 0], [33.28, 6], [43.92, 10], [54.41, 18], [66.25, 22], [82.31, 31], [92.3, 35], [109.36, 40], [118.77, 50], [127.27, 65]];
const INK_CUTS = new Set(AGES.map(([t]) => t.toFixed(1)));

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={staticFile(`swiss/${k}.jpg`)} style={{ width: W, height: H, objectFit: "cover", transform: `scale(${z})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }} />
  </AbsoluteFill>;
};

// ---------- code-made graphics
const VoteNo: React.FC<{ k: number }> = ({ k }) => {
  const rows: [string, number, string][] = [["YES", 45.3, SAGE], ["NO", 54.7, BRICK]];
  return <AbsoluteFill style={{ background: TEAL }}>
    <div style={{ position: "absolute", top: 440, left: 0, right: 0, textAlign: "center" }}><Lab s={60} c={CREAM}>COWS WITH HORNS · NATIONAL VOTE, 2018</Lab></div>
    {rows.map(([lab, v, c], i) => { const u = prog(k, .1 + i * .25, .6);
      return <div key={i} style={{ position: "absolute", left: 90, top: 640 + i * 330 }}>
        <Big s={90} c={CREAM} sw={7}>{lab}</Big>
        <div style={{ marginTop: 10, width: 900 * v / 60 * u, height: 120, background: c, border: `7px solid ${INK}`, borderRadius: 20 }} />
        <div style={{ marginTop: 6, opacity: prog(k, .5 + i * .25, .3) }}><Big s={90} c={i ? AMBER : CREAM} sw={7}>{v.toFixed(1)}%</Big></div></div>; })}
  </AbsoluteFill>;
};
const BernMap: React.FC<{ k: number }> = ({ k }) => {
  const world = useWorld(); if (!world) return null;
  const ch = world.features.find((f: any) => f.id === "756");
  const proj = geoOrthographic().rotate([-8.2, -46.8]).scale(15000).translate([W / 2, 900]).clipAngle(90), path = geoPath(proj);
  const [bx, by] = proj([7.447, 46.948]) as [number, number], u = prog(k, .1, .4), q = prog(k, .5, .3);
  return <AbsoluteFill style={{ background: TEAL }}>
    <div style={{ position: "absolute", top: 430, left: 0, right: 0, textAlign: "center" }}><Big s={80} c={CREAM} sw={7}>THE CAPITAL?</Big></div>
    <svg width={W} height={H}><path d={path(ch) ?? ""} fill={CREAM} stroke={INK} strokeWidth={8} opacity={u} />
      <g transform={`translate(${bx} ${by}) scale(${back(q)})`}><circle r={24} fill={BRICK} stroke={INK} strokeWidth={6} /></g>
      <text x={bx} y={by - 50} textAnchor="middle" fontFamily="LG" fontSize={96} fill={AMBER} stroke={INK} strokeWidth={8} paintOrder="stroke" opacity={q}>BERN?</text></svg>
    <div style={{ position: "absolute", top: 1240, left: 60, right: 60, textAlign: "center", opacity: prog(k, .7, .3) }}><Lab s={56} c={CREAM}>Officially just the "federal city"</Lab></div>
  </AbsoluteFill>;
};

// ---------- cards on the pictures (top area kept clear in every picture)
const Card: React.FC<{ k: number; d: number; children: React.ReactNode; y: number }> = ({ k, d, children, y }) => {
  if (k < 0 || k >= d) return null;
  const al = Math.min(1, k / .1) * Math.min(1, (d - k) / .15);
  return <div style={{ position: "absolute", left: 110, right: 110, top: y, padding: "26px 0 30px", background: CREAM, border: `7px solid ${INK}`, borderRadius: 30,
    boxShadow: "12px 14px 0 rgba(19,27,26,.6)", textAlign: "center", opacity: al, transform: `scale(${back(k / .3)}) rotate(${(1 - Math.min(1, k / .3)) * -2}deg)` }}>{children}</div>;
};
type CardDef = { a: number; b: number; h: number; body: (k: number) => React.ReactNode };
const CARDS: CardDef[] = [
  { a: 2.7, b: 6.6, h: 360, body: () => <><Lab s={60}>ABOUT</Lab><Big s={150}>1 IN 1,700</Big><Lab s={60}>babies on Earth is born here</Lab></> },
  { a: 21.38, b: 23.8, h: 300, body: () => <><Lab s={58}>THE NOTE</Lab><Big s={92} c={BRICK}>QUIET AFTER 10 P.M.</Big></> },
  { a: 25.1, b: 28.25, h: 330, body: () => <><Big s={140}>BÜNZLI</Big><Lab s={56}>someone a little too into rules</Lab></> },
  { a: 58.94, b: 64.1, h: 300, body: () => <><Big s={120} c={INK} sw={0}>AG =</Big><Big s={96} c={BRICK}>ACHTUNG GEFAHR</Big></> },
  { a: 71.68, b: 74.8, h: 300, body: () => <><Lab s={58}>YOUR LAUNDRY SLOT</Lab><Big s={84}>EVERY OTHER TUESDAY</Big><Lab s={56}>7:00–13:00</Lab></> },
  { a: 76.8, b: 80.35, h: 240, body: () => <Big s={120} c={BRICK}>NOTE #2</Big> },
  { a: 96.7, b: 101.2, h: 360, body: () => <><Lab s={58}>THE VOTE</Lab><Big s={76}>PAY FARMERS WHO LET COWS KEEP THEIR HORNS?</Big></> },
  { a: 120.67, b: 122.85, h: 300, body: () => <><Lab s={58}>A SHELTER SPOT FOR</Lab><Big s={130}>EVERYONE</Big></> },
  { a: 139.79, b: 1e9, h: 360, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab></> },
];

const AgeBadge: React.FC<{ t: number }> = ({ t }) => {
  if (t < AGES[0][0] || t >= 139.7) return null;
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
  return <div style={{ position: "absolute", left: 50, right: 50, top: y, textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: es, lineHeight: 1.08, color: CREAM, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
    <div style={{ marginTop: 12, fontFamily: "PH", fontSize: js, lineHeight: 1.2, color: AMBER, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.de}</div>
  </div>;
};

// ink-pull between chapters (the series' cut)
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 32) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .05).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i], u = t - s.a, d = s.b - s.a;
  if (s.k === "G0") return <Img src={staticFile(`swiss/globe/f${String(Math.min(257, Math.round(t * FPS * 8.6 / 6.71))).padStart(4, "0")}.jpg`)} style={{ width: W, height: H }} />;   // the series' space-globe roulette, played a little faster
  if (s.k === "Gno") return <VoteNo k={u} />;
  if (s.k === "Gbern") return <BernMap k={u} />;
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("sw-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("swiss/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("swiss/PatrickHand.woff2")})`).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const SwissReel: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[i];
  let body: React.ReactNode = <ShotView i={i} t={t} />;
  const p = (t - s.a) / .3;
  if (i > 0 && p < 1 && INK_CUTS.has(s.a.toFixed(1))) body = <><ShotView i={i - 1} t={SHOTS[i - 1].b - .01} /><AbsoluteFill style={{ clipPath: jag(ease(p), i) }}>{body}</AbsoluteFill></>;
  const card = CARDS.find((c) => c.a <= t && t < c.b);
  const graphic = s.k.startsWith("G");
  // the AGE badge sits at the top (y 268-392, under the Instagram clock); once it is on screen, cards start below it
  const cy = t >= AGES[0][0] && t < 139.7 ? 420 : 330;
  // owner 2026-12-02: captions must never sit on a face. Shots whose faces are high get the caption low (over bodies / the bed / the desk);
  // the packed train (before the AGE badge) takes it at the very top; the four garbage-step cards already say the words, so no caption there.
  // owner: captions never on a face. Most pictures have faces in the upper half, so the caption sits low (over legs, floors, tables);
  // the pictures whose people stand low (or have none) keep it at the top, under the card when one is up.
  const TOP = new Set(["S01", "S02", "S03", "S04", "S07", "S09", "S10", "S19", "S22", "S26", "S28", "S29", "S31", "S34", "S42"]);
  const capY = graphic ? (s.k === "G0" ? 1330 : 1560) : TOP.has(s.k) ? (card ? cy + card.h + 40 : cy + 20) : s.k === "S14" ? 1560 : 1320;
  const noCap = false;
  return <AbsoluteFill style={{ background: INK }}>
    {body}
    {!graphic && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,.35), rgba(19,27,26,0) 32%)" }} />}
    {CARDS.map((c, j) => <Card key={j} k={t - c.a} d={c.b - c.a} y={cy}>{c.body(t - c.a)}</Card>)}
    <AgeBadge t={t} />
    {t < 139.75 && !noCap && <Caption t={t} y={capY} />}
  </AbsoluteFill>;
};
