// The World You Don't Know — "Your life in Tokyo" (Instagram reel, 1080x1920, 30 fps, 1:59).
// Owner 2026-12-02: the new picture look (clean cartoon, the series' white round heads); a shot is 5 s at most,
// fast where the narration is fast (the four garbage steps, the punchlines). Code does the globe, the birth-cost
// bars and the convenience-store icons; the pictures carry the story.
// Timing: tokyo_timeline.json (sentence beats measured from the narration's pauses; shot list per beat).
// Pictures in public/tokyo/ (owner material, not committed).
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import { geoOrthographic, geoPath, geoGraticule10 } from "d3-geo";
import TL from "./tokyo_timeline.json";
import { INK, CREAM, AMBER, TEAL, TEALD, SAGE, BRICK, SEA, prog, back, ease, fmt, Lab, Big, useWorld } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
export const TK_END = TL.end + .9;
type Cap = { a: number; b: number; en: string; ja: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : TK_END }));
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set(["04", "09b", "10", "12b", "15b", "15c", "20", "14a"]);
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = { "02": [.5, .42], "04": [.55, .45], "09b": [.5, .6], "10": [.75, .6], "13b": [.45, .68], "15d": [.5, .5], "15e": [.5, .5], "19": [.5, .7], "23": [.6, .45] };
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES: [number, number][] = [[12.91, 0], [25.23, 6], [38.61, 9], [54.58, 18], [63.94, 22], [78.81, 25], [92.31, 28], [98.61, 35], [106.42, 70]];
const INK_CUTS = new Set(AGES.map(([t]) => t.toFixed(1)));

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={staticFile(`tokyo/${k}.jpg`)} style={{ width: W, height: H, objectFit: "cover", transform: `scale(${z})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }} />
  </AbsoluteFill>;
};

// ---------- code-made graphics
const Globe: React.FC<{ t: number }> = ({ t }) => {
  const world = useWorld(); if (!world) return null;
  const lon = 139.7, lat = 35.7, S1 = 3.6, Z0 = 4.3, Z1 = 6.2;
  const u = prog(t, 0, S1), L = lon - 600 * (1 - u) ** 2;
  const zu = interpolate(t, [Z0, Z1], [0, 1], { ...cl, easing: Easing.inOut(Easing.cubic) });
  const R = Math.exp(Math.log(430) + (Math.log(7000) - Math.log(430)) * zu);
  const proj = geoOrthographic().scale(R).translate([W / 2, H / 2 + 120]).rotate([-L, -lat + 20 * (1 - u)]).clipAngle(90), path = geoPath(proj);
  const stopped = t > S1, blink = stopped && t < Z0 + .4 && Math.floor(t * 5) % 2 === 0;
  const tp = proj([139.69, 35.69]) as [number, number], pin = prog(t, Z1 - .5, .4);
  return <AbsoluteFill style={{ background: TEALD }}>
    <svg width={W} height={H}>
      <path d={path({ type: "Sphere" } as any) ?? ""} fill={zu > .5 ? SEA : TEAL} stroke={INK} strokeWidth={8} />
      <path d={path(geoGraticule10()) ?? ""} fill="none" stroke={zu > .5 ? "#B9CBC7" : "#2F5A52"} strokeWidth={1.4} opacity={.6} />
      {world.features.map((f: any) => { const d = path(f); if (!d) return null; const jp = f.id === "392";
        return <path key={f.id + f.properties?.name} d={d} fill={jp ? (stopped ? (blink ? "#F3D49A" : AMBER) : "#C9BE9F") : zu > .5 ? CREAM : "#C9BE9F"} stroke={INK} strokeWidth={jp ? 2 + 4 * zu : 1.3 + 1.5 * zu} />; })}
      {pin > 0 && <g transform={`translate(${tp[0]} ${tp[1]}) scale(${back(pin)})`}><circle r={22} fill={BRICK} stroke={INK} strokeWidth={6} /><circle r={7} fill={CREAM} /></g>}
      {pin > 0 && <text x={tp[0] - 40} y={tp[1] + 90} textAnchor="middle" fontFamily="LG" fontSize={84} fill={CREAM} stroke={INK} strokeWidth={8} paintOrder="stroke" opacity={pin}>TOKYO</text>}
    </svg>
  </AbsoluteFill>;
};
const Yen: React.FC<{ k: number; to: number; d?: number; s: number; c?: string }> = ({ k, to, d = 1.1, s, c }) => {
  const v = to * interpolate(k, [0, d], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });
  return <Big s={s} c={c}>¥{fmt(v)}</Big>;
};
const BirthBars: React.FC<{ k: number }> = ({ k }) => {
  const rows: [string, number, string, number][] = [["FROM THE GOVERNMENT", 500000, SAGE, .15], ["AVERAGE BILL IN TOKYO", 648000, BRICK, 1.5]];
  const stamp = k - 2.75;
  return <AbsoluteFill style={{ background: TEAL }}>
    <div style={{ position: "absolute", top: 430, left: 0, right: 0, textAlign: "center" }}><Big s={92} c={CREAM} sw={8}>HAVING A BABY</Big></div>
    {rows.map(([lab, v, c, a], i) => { const u = prog(k, a, 1.0);
      return <div key={i} style={{ position: "absolute", left: 90, top: 640 + i * 320, opacity: prog(k, a - .1, .2) }}>
        <Lab s={54} c={CREAM}>{lab}</Lab>
        <div style={{ marginTop: 14, width: 860 * (v / 648000) * u, height: 120, background: c, border: `7px solid ${INK}`, borderRadius: 20 }} />
        <div style={{ marginTop: 10 }}><Yen k={k - a} to={v} s={96} c={i ? AMBER : CREAM} /></div></div>; })}
    {stamp > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 1290, textAlign: "center" }}>
      <div style={{ display: "inline-block", padding: "14px 40px", background: CREAM, border: `8px solid ${BRICK}`, borderRadius: 18, transform: `rotate(-5deg) scale(${back(stamp / .3)})` }}>
        <Lab s={54}>YOUR FAMILY PAYS</Lab><Big s={110} c={BRICK} sw={0}>¥148,000</Big></div></div>}
    <div style={{ position: "absolute", left: 0, right: 0, top: 540, textAlign: "center", fontFamily: "PH", fontSize: 40, color: CREAM, opacity: .8 }}>source: MHLW, 2024 (Tokyo average)</div>
  </AbsoluteFill>;
};
const Icon: React.FC<{ kind: string }> = ({ kind }) => <svg width={260} height={220} viewBox="-130 -110 260 220">
  {kind === "box" && <><path d="M-90 -30 L0 -75 L90 -30 L90 60 L0 100 L-90 60 Z" fill="#D9A866" stroke={INK} strokeWidth={9} strokeLinejoin="round" /><path d="M-90 -30 L0 12 L90 -30 M0 12 L0 100" fill="none" stroke={INK} strokeWidth={9} /><path d="M-45 -52 L45 -8" stroke={CREAM} strokeWidth={14} /></>}
  {kind === "bolt" && <><circle r={95} fill={CREAM} stroke={INK} strokeWidth={9} /><polygon points="-10,-70 40,-70 8,-8 44,-8 -24,78 -6,10 -40,10" fill={AMBER} stroke={INK} strokeWidth={8} strokeLinejoin="round" /></>}
  {kind === "ticket" && <><path d="M-110 -55 H110 V-18 A20 20 0 0 0 110 18 V55 H-110 V18 A20 20 0 0 0 -110 -18 Z" fill={BRICK} stroke={INK} strokeWidth={9} strokeLinejoin="round" /><path d="M40 -55 V55" stroke={CREAM} strokeWidth={6} strokeDasharray="12 10" /><path d="M-70 -10 l14 -28 l14 28 l-28 -16 h28 Z" fill={CREAM} stroke={INK} strokeWidth={4} /></>}
</svg>;
const StoreIcons: React.FC<{ k: number }> = ({ k }) => {
  const items: [string, string, number][] = [["box", "SHIP A PACKAGE", .05], ["bolt", "PAY YOUR POWER BILL", 1.15], ["ticket", "BUY CONCERT TICKETS", 2.3]];
  return <AbsoluteFill style={{ background: TEAL }}>
    <div style={{ position: "absolute", top: 430, left: 0, right: 0, textAlign: "center" }}><Lab s={58} c={CREAM}>AT THE CONVENIENCE STORE, YOU CAN…</Lab></div>
    {items.map(([kind, lab, a], i) => { const u = k - a; if (u < 0) return null;
      return <div key={i} style={{ position: "absolute", left: 90, top: 540 + i * 300, width: 900, height: 270, background: CREAM, border: `7px solid ${INK}`, borderRadius: 30,
        boxShadow: "12px 14px 0 rgba(19,27,26,.6)", display: "flex", alignItems: "center", gap: 20, transform: `scale(${back(u / .3)})` }}>
        <div style={{ marginLeft: 20 }}><Icon kind={kind} /></div><Big s={64} c={INK} sw={0}>{lab}</Big></div>; })}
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
  { a: 1.9, b: 6.4, h: 360, body: () => <><Lab s={60}>OUT OF EVERY</Lab><Big s={150}>1,600</Big><Lab s={60}>babies on Earth, 1 is born here</Lab></> },
  { a: 7.96, b: 10.1, h: 300, body: (k) => <><Lab s={60}>TOKYO</Lab><Big s={130}>{fmt(14e6 * interpolate(k, [0, 1.1], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) }))}</Big><Lab s={56}>people</Lab></> },
  { a: 16.6, b: 19.5, h: 270, body: (k) => <><Lab s={60}>FROM THE GOVERNMENT</Lab><Yen k={k - .2} to={500000} s={130} /></> },
  { a: 72.6, b: 75.15, h: 270, body: () => <><Lab s={60}>THE TRAIN LEFT</Lab><Big s={120} c={BRICK}>20 SEC EARLY</Big></> },
  { a: 84.83, b: 86.0, h: 220, body: () => <Big s={120}>1. CAP</Big> },
  { a: 86.0, b: 87.06, h: 220, body: () => <Big s={120}>2. LABEL</Big> },
  { a: 87.06, b: 87.78, h: 220, body: () => <Big s={120}>3. RINSE</Big> },
  { a: 87.78, b: 88.6, h: 220, body: () => <Big s={120} c={BRICK}>4. CRUSH!</Big> },
  { a: 108.75, b: 111.55, h: 300, body: () => <><Lab s={60}>EVERY CITY BUS, ALL YEAR</Lab><Big s={130}>¥12,000</Big></> },
  { a: 116.15, b: TK_END, h: 360, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab></> },
];

const AgeBadge: React.FC<{ t: number }> = ({ t }) => {
  if (t < AGES[0][0] || t >= 116) return null;
  const j = AGES.reduce((m, [a], i) => (a <= t ? i : m), 0), [a, n] = AGES[j], prev = j ? AGES[j - 1][1] : n, k = t - a;
  const shown = Math.round(prev + (n - prev) * ease(Math.min(1, k / .6))), s = k < .6 ? Math.max(.1, back(k / .35)) : 1;
  return <div style={{ position: "absolute", left: 60, top: 268, width: 300, height: 124, background: AMBER, border: `7px solid ${INK}`, borderRadius: 24, boxShadow: "8px 10px 0 rgba(19,27,26,.6)",
    display: "flex", alignItems: "center", justifyContent: "center", gap: 18, transform: `scale(${s})`, zIndex: 3 }}>
    <Big s={56} c={INK} sw={0}>AGE</Big><Big s={96} c={CREAM} sw={7}>{shown}</Big></div>;
};

const Caption: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  const c = CAPS.find((x) => x.a <= t && t < x.b + .05); if (!c) return null;
  const k = t - c.a, al = Math.min(1, k / .08);
  const es = c.en.length < 26 ? 76 : c.en.length < 48 ? 66 : 56, js = c.ja.length < 18 ? 54 : c.ja.length < 30 ? 46 : 40;
  return <div style={{ position: "absolute", left: 50, right: 50, top: y, textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: es, lineHeight: 1.08, color: CREAM, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
    <div style={{ marginTop: 12, fontFamily: "JP", fontSize: js, lineHeight: 1.2, color: AMBER, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.ja}</div>
  </div>;
};

// ink-pull between chapters (the series' cut)
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 32) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .05).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i], u = t - s.a, d = s.b - s.a;
  if (s.k === "G0") return <Img src={staticFile(`tokyo/globe/f${String(Math.min(194, Math.round(t * FPS))).padStart(4, "0")}.jpg`)} style={{ width: W, height: H }} />;   // the series' space-globe roulette (globe_space_spin.py)
  if (s.k === "Gbars") return <BirthBars k={u} />;
  if (s.k === "Gicons") return <StoreIcons k={u} />;
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("tk-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("tokyo/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("tokyo/PatrickHand.woff2")})`).load(),
    new FontFace("JP", `url(${staticFile("tokyo/jp.ttf")})`).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const TokyoReel: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[i];
  let body: React.ReactNode = <ShotView i={i} t={t} />;
  const p = (t - s.a) / .3;
  if (i > 0 && p < 1 && INK_CUTS.has(s.a.toFixed(1))) body = <><ShotView i={i - 1} t={SHOTS[i - 1].b - .01} /><AbsoluteFill style={{ clipPath: jag(ease(p), i) }}>{body}</AbsoluteFill></>;
  const card = CARDS.find((c) => c.a <= t && t < c.b);
  const graphic = s.k.startsWith("G");
  // the AGE badge sits at the top (y 268-392, under the Instagram clock); once it is on screen, cards start below it
  const cy = t >= AGES[0][0] && t < 116 ? 420 : 330;
  // owner 2026-12-02: captions must never sit on a face. Shots whose faces are high get the caption low (over bodies / the bed / the desk);
  // the packed train (before the AGE badge) takes it at the very top; the four garbage-step cards already say the words, so no caption there.
  const LOW = new Set(["G0", "03", "03b", "04", "15a", "17a", "21"]);
  const capY = LOW.has(s.k) ? 1330 : s.k === "02" ? 290 : card ? cy + card.h + 40 : graphic ? 1560 : cy + 20;
  const noCap = t >= 84.83 && t < 88.6;
  return <AbsoluteFill style={{ background: INK }}>
    {body}
    {!graphic && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,.35), rgba(19,27,26,0) 32%)" }} />}
    {CARDS.map((c, j) => <Card key={j} k={t - c.a} d={c.b - c.a} y={cy}>{c.body(t - c.a)}</Card>)}
    <AgeBadge t={t} />
    {t < 116.1 && !noCap && <Caption t={t} y={capY} />}
  </AbsoluteFill>;
};
