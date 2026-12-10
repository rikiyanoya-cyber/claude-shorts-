// The Life Atlas, middle row "states x song": all 50 US states, one per bar, west to east in a serpentine, Alaska and Hawaii last; each state is brushed in its colour as its name comes up.
// Silent timing test: each state's slot follows its name length (1.1-1.7 s, 64 s in all). Once the song exists the slots come
// from the sung names (BEATS can be replaced by a list of start times).
// Map: Natural Earth 10m admin-1 (public domain), real positions, no insets; see /home/user/wydk/usa/map/make_usa_map.mjs.
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import M from "./usa_map.json";
import { INK, CREAM, AMBER, SEA, ease, back } from "./rolongGraphics";

const W = 1080, FPS = 30;
type Pt = [number, number];
type St = { name: string; capital: string; cap: Pt; anchor: Pt; bbox: number[]; d: string; color: number };
const S = M.states as unknown as Record<string, St>;
const cl01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const ORDER = [
  "WA", "OR", "CA", "NV", "AZ", "UT", "ID", "MT", "WY", "CO", "NM", "TX", "OK", "KS", "NE", "SD", "ND", "MN", "IA", "MO", "AR", "LA",
  "MS", "AL", "TN", "KY", "IN", "IL", "WI", "MI", "OH", "WV", "VA", "NC", "SC", "GA", "FL",
  "MD", "DE", "PA", "NJ", "NY", "CT", "RI", "MA", "VT", "NH", "ME", "AK", "HI",
];
const PAL = ["#E6A84C", "#CF6E52", "#6FA392", "#7DB0C8", "#AE8AB2", "#B4BE69"];
const HOOK = 2, TOUR = 64, ENDLEN = 2.5;

// slot lengths from name length, scaled to TOUR and kept inside 1.1-1.7 s
const BEATS = (() => {
  const w = ORDER.map((id) => 0.7 + 0.055 * S[id].name.length), k = TOUR / w.reduce((a, b) => a + b, 0);
  let t = HOOK; return ORDER.map((id, i) => { const d = Math.max(1.1, Math.min(1.7, w[i] * k)), b = { id, st: t, d }; t += d; return b; });
})();
const tourEnd = BEATS[BEATS.length - 1].st + BEATS[BEATS.length - 1].d;
export const USA_END = tourEnd + ENDLEN;

// camera boxes; Alaska and Hawaii framed on their main body (the Aleutians and the NW Hawaiian chain would shrink them)
const box = (id: string): number[] => {
  const s = S[id];
  if (id === "HI") return [-2205, -90, -2065, 112];   // Kauai to the Big Island
  if (id === "AK") return [s.anchor[0] - 420, s.anchor[1] - 330, s.anchor[0] + 470, s.anchor[1] + 330];
  return s.bbox;
};
const union = (ids: string[]) => ids.map(box).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
type Cam = { z: number; x: number; y: number };
const fit = (b: number[], fw = 760, fh = 600, zmax = 3): Cam => ({ z: Math.min(zmax, fw / (b[2] - b[0]), fh / (b[3] - b[1])), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 });
const L48 = fit(union(ORDER.filter((s) => s !== "AK" && s !== "HI")), 1000, 900);
const ALL = fit(union(ORDER), 1020, 1100);
const CAMS = ORDER.map((id) => fit(box(id), 700, 560, 6.5));
const FOCUS: Pt = [540, 860];
const flight = (b: typeof BEATS[0]) => Math.min(.5, b.d * .38);

// zoom out a little on long flights so the move reads as travel
const camBetween = (a: Cam, b: Cam, u: number): Cam => {
  const e = ease(u), dist = Math.hypot(b.x - a.x, b.y - a.y), bump = Math.sin(Math.PI * e) * dist / 1400;
  return { z: 1 / ((1 - e) / a.z + e / b.z + bump), x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) };
};

const Card: React.FC<{ y: number; pop: number; children: React.ReactNode; w?: number }> = ({ y, pop, children, w = 900 }) => pop <= 0 ? null :
  <div style={{ position: "absolute", left: (W - w) / 2, width: w, top: y, transform: `scale(${back(pop)})`, transformOrigin: "50% 50%",
    background: CREAM, border: `6px solid ${INK}`, borderRadius: 34, boxShadow: "8px 10px 0 rgba(19,27,26,.55)", padding: "18px 24px 22px", textAlign: "center" }}>{children}</div>;
const big = (txt: string, max: number, c = AMBER) => <div style={{ fontFamily: "LG", fontSize: Math.min(max, 1450 / Math.max(6, txt.length)), color: c, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", lineHeight: 1.08 }}>{txt}</div>;
const hand = (txt: string, s: number) => <div style={{ fontFamily: "PH", fontSize: s, color: INK, lineHeight: 1.1 }}>{txt}</div>;

export const UsaMap: React.FC<{ t: number }> = ({ t }) => {
  // which beat we are in (-1 = hook, ORDER.length = finale)
  let i = BEATS.findIndex((b) => t >= b.st && t < b.st + b.d);
  if (t >= tourEnd) i = ORDER.length; else if (t < HOOK) i = -1;
  const b = i >= 0 && i < ORDER.length ? BEATS[i] : null, lt = b ? t - b.st : 0, fl = b ? flight(b) : 0;

  // camera
  let cam: Cam;
  if (i === -1) cam = { ...L48, z: L48.z * (1 + .03 * t / HOOK) };
  else if (b) { const prev = i === 0 ? L48 : CAMS[i - 1], c = camBetween(prev, CAMS[i], cl01(lt / fl)); cam = { ...c, z: c.z * (1 + .045 * cl01((lt - fl) / (b.d - fl))) }; }
  else { const c = camBetween(CAMS[ORDER.length - 1], ALL, cl01((t - tourEnd) / .9)); cam = { ...c, z: c.z * (1 + .02 * (t - tourEnd)) }; }
  const tf = `translate(${FOCUS[0]},${FOCUS[1]}) scale(${cam.z}) translate(${-cam.x},${-cam.y})`, inv = 1 / cam.z;

  const done = i === ORDER.length ? ORDER.length : Math.max(0, i);
  const wipe = b ? ease(cl01((lt - fl + .04) / .32)) : 0;
  const waves = Array.from({ length: 30 }, (_, k) => [((k * 211 + t * 14) % 1160) - 40, 120 + ((k * 397) % 1720)] as Pt);
  const cardPop = b ? cl01((lt - fl * .7) / .22) : 0;

  const PAPER = staticFile("usa/paper_a.png"), cur = b ? S[b.id] : null;
  return <AbsoluteFill style={{ background: SEA }}>
    <Img src={staticFile("usa/sea.jpg")} style={{ position: "absolute", inset: 0, width: W, height: 1920 }} />
    <svg width={W} height={1920} style={{ position: "absolute" }}>
      <defs>
        {cur && <clipPath id="cur"><path d={cur.d} /></clipPath>}
        <clipPath id="land"><path d={M.allLand} /></clipPath>
        <pattern id="paper" patternUnits="userSpaceOnUse" width={420} height={420}><image href={PAPER} width={420} height={420} /></pattern>
      </defs>
      {waves.map(([x, y], k) => <path key={k} d={`M${x},${y} q14,-10 28,0 q14,10 28,0`} fill="none" stroke="#5F807C" strokeWidth={4} strokeLinecap="round" opacity={.35} />)}
      <g transform={tf}>
        {/* coast ripples like an old printed map, then a soft drop shadow lifting the land off the sea */}
        <path d={M.allLand} fill="none" stroke="#B9CEC8" strokeWidth={58 * inv} strokeLinejoin="round" opacity={.55} />
        <path d={M.allLand} fill="none" stroke="#9DB7B2" strokeWidth={40 * inv} strokeLinejoin="round" />
        <path d={M.allLand} fill="none" stroke="#C3D5D0" strokeWidth={22 * inv} strokeLinejoin="round" opacity={.8} />
        <path d={M.allLand} fill="none" stroke="#97B2AD" strokeWidth={12 * inv} strokeLinejoin="round" />
        <path d={M.allLand} transform={`translate(${5 * inv},${8 * inv})`} fill="rgba(19,27,26,.28)" />
        {M.land.map((d, k) => <path key={k} d={d} fill="#D9D3BA" />)}
        <path d={M.dc} fill="#EADFC2" />
        {ORDER.map((id, k) => <path key={id} d={S[id].d} fill={k < done ? PAL[S[id].color] : "#F1E7CC"} />)}
        {cur && wipe > 0 && <g clipPath="url(#cur)">{(() => {
          const [x0, y0, x1, y1] = cur.bbox, pad = (x1 - x0) * .25 + 20 * inv, X = x0 - pad + wipe * (x1 - x0 + 2 * pad), amp = 14 * inv, n = 24;
          const edge = Array.from({ length: n + 1 }, (_, k) => { const yy = y0 - 10 + (y1 - y0 + 20) * k / n; return `${X + amp * Math.sin(k * 1.9) + amp * .6 * Math.sin(k * .7 + 1)},${yy}`; });
          return <polygon points={[`${x0 - pad * 2},${y0 - 10}`, ...edge, `${x0 - pad * 2},${y1 + 10}`].join(" ")} fill={PAL[cur.color]} />; })()}</g>}
        {/* paper tooth over all land, and a watercolour darkening along every border */}
        <g clipPath="url(#land)">
          <rect x={-3400} y={-2800} width={5400} height={4600} fill="url(#paper)" />
          <path d={M.stateLines} fill="none" stroke="rgba(60,40,20,.10)" strokeWidth={13 * inv} strokeLinejoin="round" />
          <path d={M.stateLines} fill="none" stroke="rgba(60,40,20,.10)" strokeWidth={6 * inv} strokeLinejoin="round" />
          <path d={M.coast} fill="none" stroke="rgba(60,40,20,.12)" strokeWidth={16 * inv} strokeLinejoin="round" />
        </g>
        <path d={M.provLines} fill="none" stroke="#9A9A85" strokeWidth={1.6 * inv} strokeLinejoin="round" />
        <path d={M.stateLines} fill="none" stroke={INK} strokeWidth={2.4 * inv} strokeLinejoin="round" strokeLinecap="round" opacity={.82} />
        <path d={M.national} fill="none" stroke={INK} strokeWidth={3.6 * inv} strokeLinejoin="round" strokeLinecap="round" />
        <path d={M.coast} fill="none" stroke={INK} strokeWidth={4.2 * inv} strokeLinejoin="round" strokeLinecap="round" />
        {cur && <path d={cur.d} fill="none" stroke={INK} strokeWidth={8 * inv} strokeLinejoin="round" />}
        {cur && cardPop > 0 && (() => { const [cx, cy] = cur.cap, r = 15 * inv * back(cardPop);
          const star = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; return `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`; }).join(" ");
          return <polygon points={star} fill={CREAM} stroke={INK} strokeWidth={4 * inv} strokeLinejoin="round" />; })()}
      </g>
    </svg>
    <Img src={staticFile("usa/grain.png")} style={{ position: "absolute", inset: 0, width: W, height: 1920, mixBlendMode: "multiply", opacity: .55 }} />
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(19,27,26,.28) 100%)" }} />
    {i === -1 && <Card y={1300} pop={cl01((t - .15) / .3)}>{big("50 STATES,", 118, CREAM)}{big("ONE SONG", 132)}</Card>}
    {b && <Card y={1330} pop={cardPop}>{big(S[b.id].name.toUpperCase(), 122, PAL[S[b.id].color])}{hand(`Capital: ${S[b.id].capital}`, 60)}</Card>}
    {i === ORDER.length && <Card y={1430} pop={cl01((t - tourEnd - .5) / .3)}>{hand("Which state", 70)}{big("ARE YOU FROM?", 110)}</Card>}
    {i >= 0 && i < ORDER.length && <div style={{ position: "absolute", left: 0, right: 0, top: 1610, textAlign: "center" }}>
      <span style={{ fontFamily: "LG", fontSize: 54, color: CREAM, background: "rgba(19,27,26,.72)", padding: "8px 30px 2px", borderRadius: 40, letterSpacing: 2 }}>{Math.min(ORDER.length, i + 1)} / {ORDER.length}</span>
    </div>}
  </AbsoluteFill>;
};

export const UsaTour: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts"));
  React.useEffect(() => { Promise.all([new Promise((ok) => { const im = new Image(); im.onload = im.onerror = ok; im.src = staticFile("usa/paper_a.png"); }),new FontFace("LG", `url(${staticFile("usa/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("usa/PatrickHand.woff2")})`).load()])
    .then((fs) => { fs.slice(1).forEach((f) => document.fonts.add(f as FontFace)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
  return <UsaMap t={useCurrentFrame() / FPS} />;
};
