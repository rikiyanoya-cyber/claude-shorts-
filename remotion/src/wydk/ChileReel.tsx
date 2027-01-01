// The Life Atlas — "Your life in Santiago" (Instagram reel, 1080x1920, 30 fps, ~2:26). Stills only, moved by code; the one clip is the globe.
// Pictures and the clip in public/chile/ (owner material, not committed).
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import TL from "./chile_timeline.json";
import { INK, CREAM, AMBER, back, ease, Lab, Big } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
export const CL_END = TL.end + .0;
type Cap = { a: number; b: number; en: string; es: string };
const CAPS = TL.caps as Cap[];
const SHOTS = (TL.shots as { a: number; b: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : CL_END }));
// pictures where faces (or the joke) reach the top caption: the caption goes on the body or the ground instead (owner: nothing on faces)
const CAPY: Record<string, number> = { G3: 270, K04: 1620, K27: 1560, K30: 1640, K40: 1590, K43: 1650, K44: 1640, K54: 1470, K55: 1650, K56: 1660, K57: 1530, K59: 1640, K60: 1660, K66: 1620, K67: 1500 };
const shotAt = (t: number) => (SHOTS.find((s) => s.a <= t && t < s.b) ?? SHOTS[0]).k;

// the big reactions get a quick punch-in, the rest one slow push or pull
const STAR = new Set<string>(["K09", "K36", "K40", "K54"]);
// owner-made clips: src, the part kept [from, to] in seconds, stretched or squeezed to fill the shot
const VIDS = TL.vids as unknown as Record<string, { src: string; trim: [number, number]; dur: number }>;
// where each move pulls toward (x, y as a fraction of the picture)
const FOCUS: Record<string, [number, number]> = { K04: [.5, .62], K05: [.45, .4], K09: [.5, .7], K18: [.68, .6], K36: [.5, .5], K37: [.45, .45], K38: [.5, .4], K39: [.5, .4], K40: [.5, .5], K41: [.5, .3], K42: [.5, .9], K50: [.5, .62], K52: [.45, .75], K54: [.5, .5], K57: [.5, .55], K59: [.55, .5] };
// pictures that continue each other keep one camera move: [from, to]
const ZOOM: Record<string, [number, number]> = { K04: [1.0, 1.1], K06: [1.03, 1.05], K07: [1.03, 1.06], K08: [1.03, 1.06], K18: [1.0, 1.1], K22: [1.0, 1.05], K23: [1.05, 1.08], K24: [1.0, 1.1], K27: [1.0, 1.06], K34: [1.0, 1.06], K38: [1.02, 1.06], K39: [1.06, 1.1], K41: [1.14, 1.0], K42: [1.05, 1.08], K47: [1.0, 1.06], K50: [1.0, 1.1], K57: [1.0, 1.08], K60: [1.0, 1.08], K68: [1.0, 1.06], K69: [1.0, 1.03] };
const FORWARD = new Set<string>(["K44", "K51"]);
// age changes = a new chapter: those cuts get the series' ink-pull; everything else is a straight cut
const AGES = TL.ages as [number, number][];
const AGE_END = TL.age_end;
const INK_CUTS = new Set(AGES.map(([t]) => t.toFixed(1)));

// the clerk's handwriting on the blank papers: it moves with the picture and is written from left to right
const Hand: React.FC<{ x: number; y: number; w: number; s: number; p: number; r?: number; children: string }> = ({ x, y, w, s, p, r = 0, children }) =>
  <div style={{ position: "absolute", left: x - w / 2, width: w, top: y - s * .68, textAlign: "center", fontFamily: "PH", fontSize: s, lineHeight: 1.36, color: "#23304F", transform: `rotate(${r}deg)`, clipPath: `inset(0 ${(1 - Math.max(0, Math.min(1, p))) * 100}% 0 0)` }}>{children}</div>;
// the S that Chileans drop: it pops out of a mouth, falls and lies on the floor; speakers = [mouth x, mouth y, floor y, drift]
const DropS: React.FC<{ u: number; from: [number, number, number, number, number][] }> = ({ u, from }) => <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
  {from.map(([x, y, fl, dx, at], j) => { const k = u - at; if (k < 0) return null; const T = Math.sqrt((fl - y) / 1100), v = 40, g = 2 * (fl - y - v * T) / (T * T);
    const q = Math.min(k, T), b = k > T ? Math.abs(Math.sin((k - T) * 9)) * 46 * Math.exp(-(k - T) * 5) : 0, yy = y + v * q + g * q * q / 2 - b, xx = x + dx * Math.min(1, k / T);
    return <text key={j} x={0} y={0} textAnchor="middle" dominantBaseline="central" fontFamily="LG" fontSize={118} fill={AMBER} stroke={INK} strokeWidth={13} paintOrder="stroke" transform={`translate(${xx} ${yy}) rotate(${(dx > 0 ? 1 : -1) * Math.min(1, k / T) * (70 + 25 * j)}) scale(${Math.max(.05, ease(Math.min(1, k / .38)))})`}>S</text>; })}</svg>;
const Extra: React.FC<{ k: string; u: number; t: number }> = ({ k, u, t }) => {
  if (k === "K02") return <DropS u={u} from={[[300, 945, 1690, 60, .75], [520, 965, 1720, 30, 1.0], [865, 970, 1690, -70, 1.25]]} />;
  // he practised the S too much: now there are three too many
  if (k === "K31") return <DropS u={u} from={TL.sss.map((a, j) => [396, 1185, 1750 - 25 * j, [-170, -270, -75][j], a - 65.34 + .05])} />;
  // the doctor is from Santiago as well
  if (k === "K66") return <DropS u={u} from={[0, 1, 2, 3, 4, 5].map((j) => [576, 1085, 2150, [-330, 300, -140, 390, -420, 160][j], .2 + .2 * j])} />;
  if (k === "K04") return <Hand x={540} y={1235} w={390} s={150} p={(t - TL.write.K04 + .1) / .6}>Nicolá</Hand>;
  if (k === "K05") return <Hand x={305} y={800} w={250} s={84} p={1} r={-5}>Nicolá</Hand>;
  if (k === "K50") return <Hand x={545} y={1210} w={330} s={170} p={(t - TL.write.K50 + .1) / .5}>Iné</Hand>;
  if (k === "K57") return <Hand x={528} y={1095} w={350} s={116} p={1}>Nicolá</Hand>;
  return null;
};

const Pic: React.FC<{ k: string; u: number; d: number; i: number; t: number }> = ({ k, u, d, i, t }) => {
  const [fx, fy] = FOCUS[k] ?? [.5, .55];
  let z: number;
  if (ZOOM[k]) z = ZOOM[k][0] + (ZOOM[k][1] - ZOOM[k][0]) * ease(Math.min(1, u / d));
  else if (FORWARD.has(k)) z = 1.02 + .1 * ease(Math.min(1, u / d));
  else if (STAR.has(k)) z = 1.02 + .08 * ease(Math.min(1, u / .25)) + .015 * u / d;
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.09, .03 + .014 * d); z = i % 2 ? 1.02 + a * (1 - e) : 1.02 + a * e; }
  // small body movement by code: a hit, trembling knees, a held breath, a jump of joy, being squeezed
  let mx = 0, my = 0, rot = 0;
  const quake = (n: number) => { mx = n * Math.sin(u * 41) + n * .5 * Math.sin(u * 67); my = n * .6 * Math.cos(u * 53); z += n / 500; };
  if (k === "K06" || k === "K07" || k === "K08") quake(k === "K06" ? 11 : 8);
  if (k === "K45") quake(9);
  if (k === "K09") { const q = Math.exp(-u * 5); my = 26 * q * Math.sin(u * 50); z += .05 * q; }   // the flower pot lands on his head
  if (k === "K12" || k === "K69") { my = -12 * Math.abs(Math.sin(u * 7)); z += .02; }
  if (k === "K17") { my = -14 * Math.abs(Math.sin(u * 11)); mx = 30 - 40 * u / d; z += .05; }
  if (k === "K27") { mx = 9 * Math.sin(u * 62); my = 5 * Math.sin(u * 79); z += .015; }
  if (k === "K40") { mx = 5 * Math.sin(u * 66); z += .01; }
  if (k === "K42") { rot = .9 * Math.sin(u * 2.6); z += .03; }
  if (k === "K44") { my = -16 * Math.abs(Math.sin(u * 10)); z += .03; }
  if (k === "K49") { mx = 4 * Math.sin(u * 55); z += .01; }
  if (k === "K66") { mx = 6 * Math.sin(u * 48); my = 4 * Math.sin(u * 63); z += .015; }
  const src = staticFile(`chile/${k}.jpg`);
  const tf = `translate(${mx}px, ${my}px) rotate(${rot}deg) scale(${z})`;
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <AbsoluteFill style={{ transform: tf, transformOrigin: `${fx * 100}% ${fy * 100}%` }}>
      <Img src={src} style={{ width: W, height: H, objectFit: "cover" }} />
      <Extra k={k} u={u} t={t} />
    </AbsoluteFill>
  </AbsoluteFill>;
};

// small sign at the top right, level with the AGE badge: the time, the months of smog, the floors she runs down
const Tag: React.FC<{ u: number; w?: number; children: React.ReactNode }> = ({ u, w = 380, children }) =>
  <div style={{ position: "absolute", right: 60, top: 268, width: w, height: 124, background: CREAM, border: `7px solid ${INK}`, borderRadius: 24, boxShadow: "8px 10px 0 rgba(19,27,26,.6)", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${Math.max(.1, back(u / .3))})` }}><Lab s={76} style={{ whiteSpace: "nowrap" }}>{children}</Lab></div>;
const Sign: React.FC<{ k: string; u: number; t: number }> = ({ k, u, t }) => {
  if (k === "K21") return <Tag u={u}>7:00 PM</Tag>;
  if (k === "K22") return <Tag u={u}>11:00 AM</Tag>;
  if (k === "K23") return <Tag u={1}>11:00 AM</Tag>;
  if (k === "K24") { const m = Math.floor(480 * ease(Math.max(0, Math.min(1, (u - .1) / 1.5))) / 10) * 10 + 660, h = Math.floor(m / 60); return <Tag u={1}>{`${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`}</Tag>; }
  if (k === "K38") return <Tag u={u}>{`MONTH ${Math.min(4, 1 + Math.floor(u / .6))}`}</Tag>;
  if (k === "K44") return <Tag u={u}>{`FLOOR ${Math.max(1, 20 - Math.floor(19.99 * Math.min(1, u / 2.8)))}`}</Tag>;
  return null;
};

// ---------- cards on the pictures (top area kept clear in every picture)
const Card: React.FC<{ k: number; d: number; children: React.ReactNode; y: number }> = ({ k, d, children, y }) => {
  if (k < 0 || k >= d) return null;
  const al = Math.min(1, k / .1) * Math.min(1, (d - k) / .15);
  return <div style={{ position: "absolute", left: 110, right: 110, top: y, padding: "26px 0 30px", background: CREAM, border: `7px solid ${INK}`, borderRadius: 30,
    boxShadow: "12px 14px 0 rgba(19,27,26,.6)", textAlign: "center", opacity: al, transform: `scale(${back(k / .3)}) rotate(${(1 - Math.min(1, k / .3)) * -2}deg)` }}>{children}</div>;
};
type CardDef = { a: number; b: number; h: number; y?: number; body: (k: number) => React.ReactNode };
const CARDS: CardDef[] = [
  { a: TL.endcard, b: 1e9, h: 430, y: 270, body: () => <><Big s={100} c={CREAM}>WHICH COUNTRY</Big><Big s={150}>NEXT?</Big><Lab s={56}>Tell us in the comments</Lab><Lab s={50} c="#A3421F" style={{ marginTop: 12 }}>¿Qué país será el próximo?<br />Dínoslo en los comentarios</Lab></> },
];

// the country name pops in when the globe lands on the city
const Title: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = TL.title as [number, number]; if (t < a || t >= b) return null;
  const k = t - a, s = back(Math.min(1, k / .4)), al = Math.min(1, (b - t) / .2);
  return <div style={{ position: "absolute", left: 0, right: 0, top: 1330, display: "flex", justifyContent: "center", alignItems: "center", gap: 24, opacity: al, transform: `scale(${s}) rotate(${(1 - Math.min(1, k / .4)) * -4}deg)` }}>
    <Big s={150} c={AMBER} sw={13}>CHILE</Big></div>;
};

const AgeBadge: React.FC<{ t: number }> = ({ t }) => {
  if (t < AGES[0][0] || t >= AGE_END) return null;
  const j = AGES.reduce((m, [a], i) => (a <= t ? i : m), 0), [a, n] = AGES[j], prev = j ? AGES[j - 1][1] : n, k = t - a;
  const shown = Math.round(prev + (n - prev) * ease(Math.min(1, k / .6))), s = k < .6 ? Math.max(.1, back(k / .35)) : 1;
  return <div style={{ position: "absolute", left: 60, top: 268, width: 300, height: 124, background: AMBER, border: `7px solid ${INK}`, borderRadius: 24, boxShadow: "8px 10px 0 rgba(19,27,26,.6)",
    display: "flex", alignItems: "center", justifyContent: "center", gap: 18, transform: `scale(${s})`, zIndex: 3 }}>
    <Big s={56} c={INK} sw={0}>AGE</Big><Big s={96} c={CREAM} sw={7}>{shown}</Big></div>;
};

const Caption: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPS.find((x) => x.a <= t && t < x.b + .05); if (!c) return null;
  const k = t - c.a, al = Math.min(1, k / .08);
  const y = CAPY[shotAt(c.a + .02)] ?? 420;   // a caption keeps the spot of the shot it starts on, so it never jumps at a cut
  // one line each, as large as the width allows (Patrick Hand is about .39 em at most per letter)
  // one line each, as large as the width allows (Patrick Hand is about .39 em at most per letter)
  const fit = (n: number, top: number) => Math.max(50, Math.min(top, Math.floor(950 / ((n > 32 ? .36 : .39) * n))));
  return <div style={{ position: "absolute", right: 50, left: 50, top: y, textAlign: "center", opacity: al }}>
    <div style={{ fontFamily: "PH", fontSize: fit(c.en.length, 96), lineHeight: 1.04, textWrap: "balance" as any, color: CREAM, WebkitTextStroke: `15px ${INK}`, paintOrder: "stroke fill", textShadow: "4px 6px 0 rgba(19,27,26,.7)" }}>{c.en}</div>
    {c.es !== c.en && <div style={{ marginTop: 4, fontFamily: "PH", fontSize: fit(c.es.length, 72), lineHeight: 1.08, color: "#FFCB5C", WebkitTextStroke: `14px ${INK}`, paintOrder: "stroke fill", textShadow: "3px 5px 0 rgba(19,27,26,.7)" }}>{c.es}</div>}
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
      return <AbsoluteFill style={{ overflow: "hidden" }}><Img src={staticFile(`chile/${s.k}_end.jpg`)} style={{ width: W, height: H, transform: s.k === "G3" ? "none" : `scale(${1 + .03 * e})` }} /></AbsoluteFill>; }
    return <Sequence from={Math.round(s.a * FPS)} layout="none"><AbsoluteFill style={{ overflow: "hidden" }}><OffthreadVideo src={staticFile(v.src)} startFrom={Math.round(v.trim[0] * FPS)} muted style={{ width: W, height: H, objectFit: "cover" }} /></AbsoluteFill></Sequence>; }
  return <Pic k={s.k} u={u} d={d} i={i} t={t} />;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("cl-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("greece/PatrickHand.woff2")})`).load()]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const ChileReel: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[i];
  let body: React.ReactNode = <ShotView i={i} t={t} />;
  const p = (t - s.a) / .3;
  if (i > 0 && p < 1 && INK_CUTS.has(s.a.toFixed(1))) body = <><ShotView i={i - 1} t={SHOTS[i - 1].b - .01} /><AbsoluteFill style={{ clipPath: jag(ease(p), i) }}>{body}</AbsoluteFill></>;
  const card = CARDS.find((c) => c.a <= t && t < c.b);
  const graphic = s.k === "G3";
  return <AbsoluteFill style={{ background: INK }}>
    {body}
    {!graphic && !(s.k in CAPY) && <AbsoluteFill style={{ background: "linear-gradient(rgba(19,27,26,.32), rgba(19,27,26,0) 38%)" }} />}
    {CARDS.map((c, j) => <Card key={j} k={t - c.a} d={c.b - c.a} y={c.y ?? 700}>{c.body(t - c.a)}</Card>)}
    <Sign k={s.k} u={t - s.a} t={t} />
    <Title t={t} />
    <AgeBadge t={t} />
    {t < TL.endcard - .05 && <Caption t={t} />}
  </AbsoluteFill>;
};
