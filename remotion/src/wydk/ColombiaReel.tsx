// The Life Atlas — "Your life in Bogotá" (Instagram reel, 1080x1920, 30 fps, ~2:00). Stills only this time (owner: no clips), plus the owner-made globe clip as frames.
// Captions: English only. Pictures and globe frames in public/colombia/ (owner material, not committed).
// The globe lands on the city and the country name pops in.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import TL from "./colombia_timeline.json";
import { INK, CREAM, AMBER, BRICK, SAGE, back, ease, Lab, Big, Roll } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
const GLOBE_LAST = 120;
// the owner's 5 s globe clip (24 fps frames) in a 6.34 s opening, never slowed or blended (owner: spin it normally): the spin plays as made
// and lands at 1.95 s, the landed globe holds with a gentle push while "Let's spin the wheel..." ends, the dive starts so "Colombia."
// (3.42 s) falls in it, and the last city frame holds with a slow push into C01
const globeAt = (t: number): [number, number] => {
  if (t < 1.95) return [t, 1];
  if (t < 2.9) return [1.95, 1 + .04 * ease((t - 1.95) / .95)];
  if (t < 5.99) return [1.95 + (t - 2.9), 1.04];
  return [5.0, 1.04 + .04 * ease(Math.min(1, (t - 5.99) / .35))];
};
export const CO_END = TL.end + .9;
type Cap = { a: number; b: number; en: string; de: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : CO_END }));
const MID: Record<string, number> = {};
const NO_BADGE = new Set<string>(["C27"]);   // the neighbour on the balcony sits where the AGE badge goes
// pictures whose faces reach the fixed top caption are zoomed from the top edge (owner: nothing on faces, no blurred fill)
const DROP: Record<string, number> = { C19: 50, C22: 40, C23: 110, C35: 110, C37: 110, C50: 40 };   // also used by clips (zoom from the top edge)
const LOW = new Set<string>([]);
const CAPY: Record<string, number> = { C07: 1470, C25: 1120 };   // faces reach the top caption: the caption goes on the body instead of a zoom
const shotAt = (t: number) => (SHOTS.find((s) => s.a <= t && t < s.b) ?? SHOTS[0]).k;
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set<string>([]);
// owner-made clips: src, the part kept [from, to] in seconds, stretched or squeezed to fill the shot
const VIDS = TL.vids as unknown as Record<string, { src: string; trim: [number, number]; dur: number }>;
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = { C13: [.5, .45], C50: [.5, .5] };
// the bike and Ciclovia shots always push forward down the road, so the stills travel
const FORWARD = new Set<string>(["C11", "C12", "C13", "C47", "C50", "C51"]);
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES = TL.ages as [number, number][];
const ACO_END = TL.age_end;
const INK_CUTS = new Set(AGES.map(([t]) => t.toFixed(1)));

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (FORWARD.has(k)) z = 1.02 + .1 * ease(Math.min(1, u / d));
  else if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  const dy = DROP[k] ?? 0;
  const src = staticFile(`colombia/${k}.jpg`);
  // DROP: pictures whose faces reach the fixed top caption are zoomed from the top edge, which pushes the faces down with no gap
  const zd = Math.min(1.45, 1 + dy / 520), zz = z * zd;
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
const COL: Record<string, string> = { AMBER, BRICK, SAGE };
const money = (v: number, dec: number) => v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
// a price that rolls up and lands with a small bounce
const Num: React.FC<{ k: number; fr: number; to: number; dec: number; pre: string; suf: string; s: number; c: string; d?: number }> = ({ k, fr, to, dec, pre, suf, s, c, d = .9 }) => {
  const u = interpolate(k, [.15, .15 + d], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) }), land = k > .15 + d ? 1 + .08 * Math.exp(-(k - .15 - d) * 9) * Math.sin((k - .15 - d) * 30) : 1;
  return <div style={{ transform: `scale(${land})`, display: "inline-block" }}><Big s={s} c={c}>{pre}{money(fr + (to - fr) * u, dec)}{suf}</Big></div>;
};
const Row: React.FC<{ l: string; r: string; on: number; bold?: boolean }> = ({ l, r, on, bold }) => {
  const p = Math.min(1, Math.max(0, on / .2));
  return <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 60px", opacity: p, transform: `translateY(${(1 - p) * 20}px)`, fontFamily: "LG", fontSize: bold ? 70 : 58, color: bold ? BRICK : INK }}>
    <span>{l}</span><span>{r}</span></div>;
};
const Bars: React.FC<{ k: number; rows: [string, number, string][] }> = ({ k, rows }) => {
  const mx = Math.max(...rows.map((r) => r[1]));
  return <div style={{ padding: "8px 50px 0" }}>{rows.map(([l, v, c], j) => {
    const u = interpolate(k, [.2 + j * .55, .9 + j * .55], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });
    return <div key={j} style={{ display: "flex", alignItems: "center", gap: 20, margin: "8px 0", opacity: Math.min(1, u * 4) }}>
      <div style={{ width: 230, textAlign: "right", fontFamily: "LG", fontSize: 44, color: INK }}>{l}</div>
      <div style={{ flex: 1, height: 58, position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(v / mx) * 62 * u}%`, background: COL[c], border: `5px solid ${INK}`, borderRadius: 14 }} />
        <div style={{ position: "absolute", left: `calc(${(v / mx) * 62 * u}% + 16px)`, top: -4 }}><Big s={60} c={COL[c]}>${Math.round(v * u)}</Big></div>
      </div></div>; })}</div>;
};
// appointment calendar: the days tick by, then a red circle lands on the free slot
const Cal: React.FC<{ k: number; to: number }> = ({ k, to }) => {
  const u = interpolate(k, [.2, 1.3], [0, 1], { ...cl, easing: Easing.in(Easing.quad) }), n = Math.round(to * u), hit = k > 1.35;
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 34, paddingTop: 6 }}>
    <div style={{ width: 210, height: 220, background: "#fff", border: `6px solid ${INK}`, borderRadius: 20, overflow: "hidden", position: "relative" }}>
      <div style={{ height: 56, background: BRICK, borderBottom: `6px solid ${INK}` }} />
      <div style={{ fontFamily: "LG", fontSize: 120, color: INK, lineHeight: "150px", textAlign: "center" }}>{n}</div>
      {hit && <div style={{ position: "absolute", left: 22, top: 68, width: 156, height: 136, border: "9px solid #D8402F", borderRadius: "50%", transform: `scale(${back((k - 1.35) / .3)}) rotate(-8deg)` }} />}
    </div>
    <div style={{ textAlign: "left" }}><Big s={110} c={BRICK}>{n} DAYS</Big></div>
  </div>;
};
type CardJ = { a: number; b: number; kind: string; title: string; l1?: string; l2?: string; c?: string; s?: number; y?: number; fr?: number; to?: number; dec?: number; pre?: string; suf?: string; d?: number;
  rows?: any[]; tot?: [string, string, number] };
const CARDS: CardDef[] = [
  ...(TL.cards as CardJ[]).map((c): CardDef => {
    const col = COL[c.c ?? "AMBER"] ?? AMBER;
    return { a: c.a, b: c.b, h: 0, y: c.y, body: (k) => <>
      <Lab s={54}>{c.title}</Lab>
      {c.kind === "c2" && <><Big s={c.s!} c={col}>{c.l1}</Big>{c.l2 && <Big s={c.s!} c={col}>{c.l2}</Big>}</>}
      {c.kind === "num" && <Num k={k} fr={c.fr!} to={c.to!} dec={c.dec!} pre={c.pre!} suf={c.suf!} s={c.s!} c={col} d={c.d} />}
      {c.kind === "rcpt" && <div style={{ paddingTop: 6 }}>
        {(c.rows as [string, string, number][]).map(([l, r, at], j) => <Row key={j} l={l} r={r} on={k - at} />)}
        <div style={{ margin: "8px 50px", borderTop: `5px dashed ${INK}`, opacity: Math.min(1, Math.max(0, (k - c.tot![2]) / .15)) }} />
        <div style={{ transform: `scale(${k < c.tot![2] ? 0 : back((k - c.tot![2]) / .3)})` }}><Row l={c.tot![0]} r={c.tot![1]} on={k - c.tot![2]} bold /></div></div>}
      {c.kind === "bars" && <Bars k={k} rows={c.rows as [string, number, string][]} />}
      {c.kind === "cal" && <Cal k={k} to={c.to!} />}
    </> };
  }),
  { a: TL.endcard, b: 1e9, h: 360, y: 300, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab></> },
];

// the country name pops in when the globe lands on the city
const Title: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = TL.title as [number, number]; if (t < a || t >= b) return null;
  const k = t - a, s = back(Math.min(1, k / .4)), al = Math.min(1, (b - t) / .2);
  return <div style={{ position: "absolute", left: 0, right: 0, top: 760, display: "flex", justifyContent: "center", alignItems: "center", gap: 24, opacity: al, transform: `scale(${s}) rotate(${(1 - Math.min(1, k / .4)) * -4}deg)` }}>
    <Big s={112} c={AMBER} sw={11}>COLOMBIA</Big>
    <span style={{ fontFamily: "Noto Color Emoji", fontSize: 118, lineHeight: 1, filter: "drop-shadow(6px 8px 0 rgba(19,27,26,.7))" }}>🇨🇴</span></div>;
};

const AgeBadge: React.FC<{ t: number }> = ({ t }) => {
  if (t < AGES[0][0] || t >= ACO_END) return null;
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
  const es = c.en.length < 26 ? 76 : c.en.length < 48 ? 66 : 56, js = c.de.length < 30 ? 54 : c.de.length < 55 ? 46 : 40;
  return <div style={{ position: "absolute", left: 50, right: 50, ...(y > 1500 ? { bottom: 110 } : { top: y }), textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: es, lineHeight: 1.08, color: CREAM, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
    {c.de && <div style={{ marginTop: 10, fontFamily: "PH", fontSize: js, lineHeight: 1.2, color: AMBER, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.de}</div>}
  </div>;
};

// ink-pull between chapters (the series' cut)
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 32) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .05).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i], u = t - s.a, d = s.b - s.a;
  const v = VIDS[s.k];
  if (v) { const rate = (v.trim[1] - v.trim[0]) / d;
    return <Sequence from={Math.round(s.a * FPS)} layout="none"><AbsoluteFill style={{ overflow: "hidden" }}><OffthreadVideo src={staticFile(v.src)} startFrom={Math.round(v.trim[0] * FPS)} playbackRate={rate} muted style={{ width: W, height: H, objectFit: "cover", transform: `scale(${Math.min(1.45, 1 + (DROP[s.k] ?? 0) / 520)})`, transformOrigin: `${(FOCUS[s.k]?.[0] ?? .5) * 100}% 0%` }} /></AbsoluteFill></Sequence>; }
  if (s.k === "C00") { const [src, z] = globeAt(t);
    return <AbsoluteFill style={{ overflow: "hidden" }}><Img src={staticFile(`colombia/globe/g${String(Math.min(GLOBE_LAST, Math.round(src * 24))).padStart(4, "0")}.jpg`)} style={{ width: W, height: H, transform: `scale(${z})` }} /></AbsoluteFill>; }   // the owner's globe clip, played at its own speed
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("co-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("greece/PatrickHand.woff2")})`).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const ColombiaReel: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[i];
  let body: React.ReactNode = <ShotView i={i} t={t} />;
  const p = (t - s.a) / .3;
  if (i > 0 && p < 1 && INK_CUTS.has(s.a.toFixed(1))) body = <><ShotView i={i - 1} t={SHOTS[i - 1].b - .01} /><AbsoluteFill style={{ clipPath: jag(ease(p), i) }}>{body}</AbsoluteFill></>;
  const card = CARDS.find((c) => c.a <= t && t < c.b);
  const graphic = s.k === "C00";
  // the AGE badge sits at the top (y 268-392); once it is on screen, cards start below it
  const cy = t >= AGES[0][0] && t < ACO_END ? 420 : 330;
  // a card with its own spot (under the top caption) leaves the caption at the top
  // C09-C12 (owner: no zoom on C09-C11): the caption moves off the shouting mum instead
  const capY = CAPY[s.k] ?? 420;   // one fixed spot for every caption, under the AGE badge: jumping around was hard to read, and Instagram covers the bottom
  const noCap = false;
  return <AbsoluteFill style={{ background: INK }}>
    {body}
    {!graphic && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,.45), rgba(19,27,26,0) 40%)" }} />}
    {CARDS.map((c, j) => <Card key={j} k={t - c.a} d={c.b - c.a} y={c.y ?? (LOW.has(shotAt(c.a + .02)) ? 1250 : 700)}>{c.body(t - c.a)}</Card>)}
    <Title t={t} />
    {!NO_BADGE.has(s.k) && <AgeBadge t={t} />}
    {t < TL.endcard - .05 && !noCap && <Caption t={t} y={capY} />}
  </AbsoluteFill>;
};
