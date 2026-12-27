// The Life Atlas — "Your life in Saigon" (Instagram reel, 1080x1920, 30 fps, ~2:10). Stills plus the owner-made clips at their own speed.
// Captions: English with a Vietnamese line under it. Pictures and clips in public/vietnam/ (owner material, not committed).
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import TL from "./vietnam_timeline.json";
import { INK, CREAM, AMBER, back, ease, Lab, Big, Roll } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
export const VN_END = TL.end + .9;
type Cap = { a: number; b: number; en: string; de: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : VN_END }));
const MID: Record<string, number> = {};
const NO_BADGE = new Set<string>(["K06"]);   // he jumps up to the badge
// pictures whose faces reach the fixed top caption are zoomed from the top edge (owner: nothing on faces, no blurred fill)
const DROP: Record<string, number> = {};   // also used by clips (zoom from the top edge)
const LOW = new Set<string>([]);
// pictures where faces (or the joke) reach the top caption: the caption goes on the body or the ground instead (owner: nothing on faces)
const CAPY: Record<string, number> = { K06: 1450, K10: 1450, K14: 1450, K15: 1450, K16: 1450, K21: 1450, K22: 1450, K23: 1450, K24: 1450, K25: 1450, K33: 1450, K37: 1450, K38: 1450 };
const shotAt = (t: number) => (SHOTS.find((s) => s.a <= t && t < s.b) ?? SHOTS[0]).k;

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set<string>([]);
// owner-made clips: src, the part kept [from, to] in seconds, stretched or squeezed to fill the shot
const VIDS = TL.vids as unknown as Record<string, { src: string; trim: [number, number]; dur: number }>;
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = {};
// the bike and Ciclovia shots always push forward down the road, so the stills travel
const FORWARD = new Set<string>([]);
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES = TL.ages as [number, number][];
const AGE_END = TL.age_end;
const INK_CUTS = new Set(AGES.map(([t]) => t.toFixed(1)));

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (FORWARD.has(k)) z = 1.02 + .1 * ease(Math.min(1, u / d));
  else if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  const dy = DROP[k] ?? 0;
  const src = staticFile(`vietnam/${k}.jpg`);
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
const CARDS: CardDef[] = [
  { a: TL.endcard, b: 1e9, h: 360, y: 300, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab><div style={{ fontFamily: "VI", fontWeight: 700, fontSize: 44, lineHeight: 1.25, marginTop: 14, color: INK }}>Tiếp theo là nước nào?<br />Hãy bình luận cho chúng tôi biết nhé.</div></> },
];

// the country name pops in when the globe lands on the city
const Title: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = TL.title as [number, number]; if (t < a || t >= b) return null;
  const k = t - a, s = back(Math.min(1, k / .4)), al = Math.min(1, (b - t) / .2);
  return <div style={{ position: "absolute", left: 0, right: 0, top: 1330, display: "flex", justifyContent: "center", alignItems: "center", gap: 24, opacity: al, transform: `scale(${s}) rotate(${(1 - Math.min(1, k / .4)) * -4}deg)` }}>
    <Big s={150} c={AMBER} sw={13}>VIETNAM</Big></div>;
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
  const es = c.en.length < 26 ? 76 : c.en.length < 48 ? 66 : 56, js = c.de.length < 24 ? 68 : c.de.length < 33 ? 60 : 54;
  return <div style={{ position: "absolute", right: 50, ...(shotAt(c.a + .02) === "K13" ? { left: 385, top: 268 } : { left: 50, top: y }), textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: es, lineHeight: 1.08, color: CREAM, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
    {c.de && <div style={{ marginTop: 10, fontFamily: "VI", fontWeight: 700, fontSize: js, lineHeight: 1.18, color: AMBER, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.de}</div>}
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
      return <AbsoluteFill style={{ overflow: "hidden" }}><Img src={staticFile(`vietnam/${s.k}_end.jpg`)} style={{ width: W, height: H, transform: s.k === "G3" ? "none" : `scale(${1 + .03 * e})` }} /></AbsoluteFill>; }
    return <Sequence from={Math.round(s.a * FPS)} layout="none"><AbsoluteFill style={{ overflow: "hidden" }}><OffthreadVideo src={staticFile(v.src)} startFrom={Math.round(v.trim[0] * FPS)} muted style={{ width: W, height: H, objectFit: "cover" }} /></AbsoluteFill></Sequence>; }
  return <Pic k={s.k} u={u} d={d} i={i} />;
};

// Baloo 2 (Google Fonts, OFL): Vietnamese, extended and basic letters come in three files
const VR = ["U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB", "U+0100-0101,U+0104-010F,U+0112-0127,U+012A-0130", "U+0000-00FF,U+2018-201D,U+2026"];
const useFonts = () => {
  const [h] = React.useState(() => delayRender("vn-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("greece/PatrickHand.woff2")})`).load(), ...["vi", "vi_ext", "vi_lat"].map((f, j) => new FontFace("VI", `url(${staticFile(`vietnam/${f}.woff2`)})`, { weight: "700", unicodeRange: VR[j] }).load())]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const VietnamReel: React.FC = () => {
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
    <Title t={t} />
    {!NO_BADGE.has(s.k) && <AgeBadge t={t} />}
    {t < TL.endcard - .05 && !noCap && <Caption t={t} y={capY} />}
  </AbsoluteFill>;
};
