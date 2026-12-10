// The Life Atlas, middle row "states x song": all 50 US states, west to east in a serpentine, Alaska and Hawaii last.
// Real satellite map (NASA Blue Marble shaded relief + bathymetry via GIBS, public domain) reprojected to the map's
// equal-area conic, glowing white borders, and a camera that holds still on the lower 48: as each name is sung that
// state pops up in place (lifted, enlarged, tinted) and settles back painted. Only the finale moves out to Alaska and Hawaii.
// Data: src/wydk/usa_map.json (make_usa_map2.mjs, Natural Earth 10m admin-1), public/usa/plate.jpg (plate_grid.mjs + reprojection).
import React, { useState } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import M from "./usa_map.json";
import { INK, back, ease } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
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
const PAL = ["#9B6BFF", "#FF6FB5", "#3FD0C9", "#FFB547", "#5FA8FF", "#A6E35A"];
// when each name is sung in Fifty_States_Song.mp3 (ElevenLabs forced alignment against the lyrics; the vocal starts at 9.46 s)
const SUNG = [9.46, 10.8, 11.72, 12.58, 13.42, 14.1, 15.44, 16.36, 17.02, 17.64, 18.66, 19.92, 20.32, 21.24, 21.6, 22.22, 22.86, 23.52, 29.14, 30.84, 31.68, 33.14, 34.26, 35.66, 36.86, 37.88, 38.56, 39.58, 40.48, 41.78, 42.36, 43.42, 44.54, 45.36, 46.62, 47.8, 51.16, 52.52, 53.82, 54.48, 56.12, 57.1, 57.62, 58.7, 59.7, 61.32, 61.98, 62.98, 63.5, 64.08];
// the video starts 6.45 s into the song, on the beat just before the band comes in
const CUT = 6.45;
export const USA_END = 70.03 - CUT;
const LEAD = .1;                                   // the pop starts just before the syllable
const POP = SUNG.map((s) => s - LEAD);
const END_T = SUNG[SUNG.length - 1] + 1.5;        // finale card

// cameras (world units of usa_map.json): the lower 48, held; the whole country for Alaska, Hawaii and the finale
type Cam = { x: number; y: number; z: number };
const union = (ids: string[]) => ids.map((id) => S[id].bbox).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
const fit = (b: number[], fw: number, fh: number, cy = 0): Cam => ({ z: Math.min(fw / (b[2] - b[0]), fh / (b[3] - b[1])), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 + cy });
const L48 = fit(union(ORDER.filter((s) => s !== "AK" && s !== "HI")), 1040, 1000);
const ALL = fit([-2265, -1560, 1090, 520], 1060, 1200);
const FOCUS: Pt = [540, 830];
const PLATE = { x: -2700, y: -2000, w: 4200, h: 3000 };

const pal = (id: string) => PAL[S[id].color];
const label = (txt: string, size: number, fill: string, sw = 10) => <div style={{ fontFamily: "LG", fontSize: size, color: fill, WebkitTextStroke: `${sw}px ${INK}`,
  paintOrder: "stroke fill", lineHeight: 1.05, textShadow: "0 6px 18px rgba(0,0,0,.65)" }}>{txt}</div>;

export const UsaTour: React.FC = () => {
  const t = useCurrentFrame() / FPS + CUT;   // song time
  const [h] = useState(() => delayRender("assets"));
  React.useEffect(() => {
    Promise.all([new FontFace("LG", `url(${staticFile("usa/LuckiestGuy.woff2")})`).load().then((f) => document.fonts.add(f)),
      new FontFace("PH", `url(${staticFile("usa/PatrickHand.woff2")})`).load().then((f) => document.fonts.add(f)),
      new Promise((ok) => { const im = new Image(); im.onload = im.onerror = ok; im.src = staticFile("usa/plate.jpg"); })])
      .then(() => continueRender(h)).catch(() => continueRender(h));
  }, [h]);

  // index of the state being sung (-1 before the first name)
  let cur = -1; for (let k = 0; k < POP.length; k++) if (t >= POP[k]) cur = k;
  const id = cur >= 0 ? ORDER[cur] : null;

  // camera: a slow push in the intro, held on the lower 48 with a gentle drift toward the side being sung, out to the whole
  // country from Maine on (Alaska and Hawaii are sung 0.5 s apart, so one move covers both)
  const drift = (k: number) => k < 0 ? 0 : (S[ORDER[Math.min(k, 47)]].anchor[0] - L48.x) * .06;
  let dx = drift(cur); if (cur >= 1 && cur <= 47) dx = lerp(drift(cur - 1), drift(cur), ease(cl01((t - POP[cur]) / .8)));
  let cam: Cam = { x: L48.x + dx, y: L48.y, z: L48.z * (t < SUNG[0] ? lerp(.94, 1, ease(cl01((t - CUT) / (SUNG[0] - CUT)))) : 1 + .012 * Math.sin(t * .5)) };
  const out = ease(cl01((t - (SUNG[47] - .2)) / .75));
  if (out > 0) cam = { x: lerp(cam.x, ALL.x, out), y: lerp(cam.y, ALL.y, out), z: Math.exp(lerp(Math.log(cam.z), Math.log(ALL.z), out)) * (1 + .015 * Math.max(0, t - END_T)) };
  const inv = 1 / cam.z;
  const tf = `translate(${FOCUS[0]},${FOCUS[1]}) scale(${cam.z}) translate(${-cam.x},${-cam.y})`;

  // a popped state: lifted, enlarged around its centre (small states more), satellite inside, tint, glowing rim
  const popOf = (k: number) => {
    const sid = ORDER[k], s = S[sid], up = cl01((t - POP[k]) / .28), down = k < ORDER.length - 1 ? cl01((t - POP[k + 1]) / .3) : 0;
    const amt = back(up) * (1 - ease(down));
    if (amt <= 0.001) return null;
    const size = Math.max(s.bbox[2] - s.bbox[0], s.bbox[3] - s.bbox[1]) * cam.z;
    const sc = 1 + (Math.max(1.4, Math.min(4.5, 240 / size)) - 1) * amt, lift = 40 * inv * amt, [ax, ay] = s.anchor;
    return <g key={sid} transform={`translate(${ax},${ay - lift}) scale(${sc}) translate(${-ax},${-ay})`}>
      <path d={s.d} fill="rgba(0,0,0,.75)" transform={`translate(${8 * inv / sc},${26 * inv / sc})`} filter="url(#soft)" opacity={amt} />
      <clipPath id={`pc-${sid}`}><path d={s.d} /></clipPath>
      <g clipPath={`url(#pc-${sid})`}>
        <image href={staticFile("usa/plate.jpg")} x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} preserveAspectRatio="none" />
        <path d={s.d} fill={pal(sid)} opacity={.58} />
      </g>
      <path d={s.d} fill="none" stroke="#fff" strokeWidth={12 * inv / sc} opacity={.7 * amt} filter="url(#glow)" strokeLinejoin="round" />
      <path d={s.d} fill="none" stroke="#fff" strokeWidth={3 * inv / sc} strokeLinejoin="round" />
    </g>;
  };
  const pops = [cur - 1, cur].filter((k) => k >= 0).map(popOf);
  const done = (k: number) => k < cur || (k === cur && t - POP[k] > .28);
  const nameIn = id ? (cur === 0 ? back(cl01((t - POP[0]) / .22)) : .65 + .35 * back(cl01((t - POP[cur]) / .2))) : 0;
  const intro = cl01((t - CUT - .1) / .35) * (1 - cl01((t - (SUNG[0] - .4)) / .3));
  // opening: the country painted as its flag, fitted to the map, dissolving as Washington comes up
  const flagA = cl01((t - CUT) / .25) * (1 - ease(cl01((t - (SUNG[0] - .45)) / .4)));
  const F = union(ORDER.filter((x) => x !== "AK" && x !== "HI")), fw = F[2] - F[0], fh = F[3] - F[1], cw = fw * .4, ch = fh * 7 / 13;
  const star = (cx: number, cy: number, r: number) => Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .4 : r; return `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`; }).join(" ");
  const flag = flagA > 0 && <g opacity={.9 * flagA}>
    <clipPath id="usland"><path d={M.usaLand} /></clipPath>
    <g clipPath="url(#usland)">
      {Array.from({ length: 13 }, (_, k) => <rect key={k} x={F[0] - 20} y={F[1] + k * fh / 13} width={fw + 40} height={fh / 13 + .5} fill={k % 2 ? "#F4F1EA" : "#B22234"} />)}
      <rect x={F[0] - 20} y={F[1] - 20} width={cw + 20} height={ch + 20} fill="#3C3B6E" />
      {Array.from({ length: 9 }, (_, j) => Array.from({ length: j % 2 ? 5 : 6 }, (_, k) =>
        <polygon key={`${j}-${k}`} points={star(F[0] + (j % 2 ? 2 * k + 2 : 2 * k + 1) * cw / 12, F[1] + (j + 1) * ch / 10, ch / 10 * .42)} fill="#F4F1EA" />))}
    </g>
  </g>;

  return <AbsoluteFill style={{ background: "#02051A" }}>
    <svg width={W} height={H} style={{ position: "absolute" }}>
      <defs>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={4 * inv} /></filter>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={9 * inv} /></filter>
      </defs>
      <g transform={tf}>
        <image href={staticFile("usa/plate.jpg")} x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} preserveAspectRatio="none" />
        {flag}
        {/* painted states keep their tint after they settle */}
        {ORDER.map((sid, k) => done(k) && <path key={sid} d={S[sid].d} fill={pal(sid)} opacity={.42} />)}
        {/* borders: soft white glow under a crisp line, heavier on coasts and national borders */}
        <g opacity={cl01(t / 1.2)}>
          <path d={M.stateLines} fill="none" stroke="#fff" strokeWidth={6 * inv} opacity={.3} filter="url(#glow)" />
          <path d={M.coast} fill="none" stroke="#fff" strokeWidth={9 * inv} opacity={.3} filter="url(#glow)" />
          <path d={M.national} fill="none" stroke="#fff" strokeWidth={9 * inv} opacity={.3} filter="url(#glow)" />
          <path d={M.provLines} fill="none" stroke="#fff" strokeWidth={1 * inv} opacity={.22} />
          <path d={M.stateLines} fill="none" stroke="#fff" strokeWidth={1.5 * inv} opacity={.85} strokeLinejoin="round" />
          <path d={M.coast} fill="none" stroke="#fff" strokeWidth={1.8 * inv} opacity={.75} strokeLinejoin="round" />
          <path d={M.national} fill="none" stroke="#fff" strokeWidth={2.4 * inv} opacity={.9} strokeLinejoin="round" />
        </g>
        {/* the rest of the map dims a little while a state is up */}
        {cur >= 0 && <rect x={PLATE.x - 4000} y={PLATE.y - 4000} width={PLATE.w + 8000} height={PLATE.h + 8000} fill="#000" opacity={.22 * back(cl01((t - POP[cur]) / .28)) * (t < END_T ? 1 : 1 - cl01((t - END_T) / .4))} />}
        {pops}
      </g>
    </svg>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 420, background: "linear-gradient(rgba(2,5,26,.85), rgba(2,5,26,0))" }} />
    {/* legibility band behind the text */}
    <div style={{ position: "absolute", left: 0, right: 0, top: 1180, height: 740, background: "linear-gradient(rgba(4,10,24,0), rgba(4,10,24,.55) 35%, rgba(4,10,24,.7))" }} />
    {intro > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", transform: `scale(${back(intro)})`, opacity: intro }}>
      {label("THE UNITED STATES", 108, "#fff")}<div style={{ fontFamily: "PH", fontSize: 62, color: "#fff", marginTop: 8, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>50 states, one song</div></div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1350, textAlign: "center", transform: `scale(${nameIn})` }}>
      {label(S[id].name.toUpperCase(), Math.min(140, 1500 / Math.max(6, S[id].name.length)), pal(id))}
      <div style={{ fontFamily: "PH", fontSize: 58, color: "#fff", marginTop: 6, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>Capital: {S[id].capital}</div>
    </div>}
    {t >= END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", transform: `scale(${back(cl01((t - END_T) / .3))})` }}>
      <div style={{ fontFamily: "PH", fontSize: 72, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>Which state</div>{label("ARE YOU FROM?", 118, "#FFB547")}</div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1620, textAlign: "center" }}>
      <span style={{ fontFamily: "LG", fontSize: 50, color: "#fff", background: "rgba(0,0,0,.5)", border: "2px solid rgba(255,255,255,.5)", padding: "8px 28px 2px", borderRadius: 40, letterSpacing: 2 }}>{cur + 1} / 50</span>
    </div>}
  </AbsoluteFill>;
};
