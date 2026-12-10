// The Life Atlas, middle row "states x song": Romania's 41 counties + Bucharest, one loop round the country ending on Cluj.
// Same build as UsaTour / HungaryTour: real satellite map (NASA Blue Marble via GIBS, public domain) reprojected to the map's
// equal-area conic, glowing white borders, a held camera, each county popping up as its name is sung; opens on the flag.
// Data: src/wydk/romania_map.json (scripts/wydk/romania/make_romania_map.mjs), public/romania/plate.jpg (plate_grid.mjs + make_plate.py).
import React, { useState } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import M from "./romania_map.json";
import { INK, back, ease } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
type Pt = [number, number];
type St = { name: string; capital: string; sub: string; cap: Pt; anchor: Pt; bbox: number[]; d: string; color: number };
const S = M.states as unknown as Record<string, St>;
const cl01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const ORDER = [
  "B", "IF", "PH", "DB", "AG", "TR", "GR", "CL", "IL", "BZ", "BR", "CT", "TL", "GL", "VN", "VS", "BC", "NT", "IS", "BT", "SV", "MM", "SM", "SJ", "BH", "AR", "TM", "CS", "MH", "DJ", "OT", "VL", "GJ", "HD", "AB", "SB", "BV", "CV", "HR", "MS", "BN", "CJ",
];
const PAL = ["#9B6BFF", "#FF6FB5", "#3FD0C9", "#FFB547", "#5FA8FF", "#A6E35A"];
// when each name is sung in Names_of_Romania.mp3 (ElevenLabs forced alignment against the lyrics; the vocal starts at 3.34 s)
const SUNG = [3.34, 4.26, 4.86, 5.44, 6.74, 7.12, 8.36, 8.78, 10.04, 12.1, 13.32, 14.86, 15.7, 16.54, 17.34, 18.38, 19.22, 20.06, 20.86, 21.32, 22.16, 24.64, 25.88, 26.7, 27.16, 28.06, 28.4, 29.2, 30.9, 31.72, 32.58, 32.8, 33.4, 33.68, 35.1, 35.48, 36.12, 36.58, 37.54, 38.22, 38.78, 40.02];
// the video starts as the band comes in (1.25 s) and stops as the last chord dies away; the empty tail is cut
const CUT = 1.25;
export const ROMANIA_END = 42.2 - CUT;
const LEAD = .1;                                   // the pop starts just before the syllable
const POP = SUNG.map((s) => s - LEAD);
const END_T = SUNG[SUNG.length - 1] + .9;        // finale card

// camera (world units of romania_map.json): the whole country, held
type Cam = { x: number; y: number; z: number };
const fit = (b: number[], fw: number, fh: number): Cam => ({ z: Math.min(fw / (b[2] - b[0]), fh / (b[3] - b[1])), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 });
const LB = M.landBox as number[];
const VIEW = fit(LB, 940, 1000);
const FOCUS: Pt = [540, 700];
const PLATE = { x: -1150, y: -1150, w: 2300, h: 2750 };
const PL = "romania/plate.jpg";

const pal = (id: string) => PAL[S[id].color];
const label = (txt: React.ReactNode, size: number, fill: string, sw = 10) => <div style={{ fontFamily: "LG", fontSize: size, color: fill, WebkitTextStroke: `${sw}px ${INK}`,
  paintOrder: "stroke fill", lineHeight: 1.05, textShadow: "0 6px 18px rgba(0,0,0,.65)" }}>{txt}</div>;

// the two fonts lack Ő/ő (Győr): draw the plain letter and set two acute strokes above it (outlined like the text)
const hu = (txt: string, ink = false) => txt.split(/([Őő])/).map((p, k) => {
  if (p !== "Ő" && p !== "ő") return p;
  const up = p === "Ő", acc = (dx: number) => <span style={{ position: "absolute", left: `calc(50% + ${dx}em)`, top: up ? "-.26em" : ".07em", width: ".09em", height: ".26em",
    background: "currentColor", borderRadius: ".05em", transform: "skewX(-28deg)", boxShadow: ink ? `0 0 0 .045em ${INK}` : undefined }} />;
  return <span key={k} style={{ position: "relative", display: "inline-block" }}>{up ? "O" : "o"}{acc(-.17)}{acc(.06)}</span>;
});

export const RomaniaTour: React.FC = () => {
  const t = useCurrentFrame() / FPS + CUT;   // song time
  const [h] = useState(() => delayRender("assets"));
  React.useEffect(() => {
    Promise.all([new FontFace("LG", `url(${staticFile("usa/LuckiestGuy.woff2")})`).load().then((f) => document.fonts.add(f)),
      new FontFace("PH", `url(${staticFile("usa/PatrickHand.woff2")})`).load().then((f) => document.fonts.add(f)),
      new Promise((ok) => { const im = new Image(); im.onload = im.onerror = ok; im.src = staticFile(PL); })])
      .then(() => continueRender(h)).catch(() => continueRender(h));
  }, [h]);

  // index of the state being sung (-1 before the first name)
  let cur = -1; for (let k = 0; k < POP.length; k++) if (t >= POP[k]) cur = k;
  const id = cur >= 0 ? ORDER[cur] : null;

  // camera: a slow push in the intro, then held on the whole country with a gentle drift toward the state being sung
  const drift = (k: number) => k < 0 ? 0 : (S[ORDER[k]].anchor[0] - VIEW.x) * .05;
  let dx = drift(cur); if (cur >= 1) dx = lerp(drift(cur - 1), drift(cur), ease(cl01((t - POP[cur]) / .8)));
  const dxEnd = ease(cl01((t - END_T) / .8));
  const cam: Cam = { x: VIEW.x + dx * (1 - dxEnd), y: VIEW.y, z: VIEW.z * (t < SUNG[0] ? lerp(.94, 1, ease(cl01((t - CUT) / (SUNG[0] - CUT)))) : 1 + .012 * Math.sin(t * .5)) };
  const inv = 1 / cam.z;
  const tf = `translate(${FOCUS[0]},${FOCUS[1]}) scale(${cam.z}) translate(${-cam.x},${-cam.y})`;

  // a popped state: lifted, enlarged around its centre (small states more), satellite inside, tint, glowing rim
  const popOf = (k: number) => {
    const sid = ORDER[k], s = S[sid], up = cl01((t - POP[k]) / .28), down = k < ORDER.length - 1 ? cl01((t - POP[k + 1]) / .3) : cl01((t - END_T) / .35);
    const amt = back(up) * (1 - ease(down));
    if (amt <= 0.001) return null;
    const size = Math.max(s.bbox[2] - s.bbox[0], s.bbox[3] - s.bbox[1]) * cam.z;
    const sc = 1 + (Math.max(1.4, Math.min(4.5, 240 / size)) - 1) * amt, lift = 40 * inv * amt, [ax, ay] = s.anchor;
    return <g key={sid} transform={`translate(${ax},${ay - lift}) scale(${sc}) translate(${-ax},${-ay})`}>
      <path d={s.d} fill="rgba(0,0,0,.75)" transform={`translate(${8 * inv / sc},${26 * inv / sc})`} filter="url(#soft)" opacity={amt} />
      <clipPath id={`pc-${sid}`}><path d={s.d} /></clipPath>
      <g clipPath={`url(#pc-${sid})`}>
        <image href={staticFile(PL)} x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} preserveAspectRatio="none" />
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
  // opening: the country painted as its flag (blue, yellow, red, vertical), dissolving as the first county comes up
  const flagA = cl01((t - CUT) / .25) * (1 - ease(cl01((t - (SUNG[0] - .45)) / .4)));
  const F = LB, fw = F[2] - F[0], fh = F[3] - F[1], bw = fw / 3;
  const flag = flagA > 0 && <g opacity={.9 * flagA}>
    <clipPath id="land"><path d={M.usaLand} /></clipPath>
    <g clipPath="url(#land)">
      {["#002B7F", "#FCD116", "#CE1126"].map((c, k) => <rect key={c} x={F[0] - (k ? 0 : 20) + k * bw} y={F[1] - 20} width={bw + (k === 1 ? .5 : 20)} height={fh + 40} fill={c} />)}
    </g>
  </g>;

  return <AbsoluteFill style={{ background: "#02051A" }}>
    <svg width={W} height={H} style={{ position: "absolute" }}>
      <defs>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={4 * inv} /></filter>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={9 * inv} /></filter>
      </defs>
      <g transform={tf}>
        <image href={staticFile(PL)} x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} preserveAspectRatio="none" />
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
      {label("ROMANIA", 140, "#fff")}<div style={{ fontFamily: "PH", fontSize: 62, color: "#fff", marginTop: 8, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>41 counties + Bucharest, one song</div></div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1350, textAlign: "center", transform: `scale(${nameIn})` }}>
      {label(hu(S[id].name.toUpperCase(), true), Math.min(140, 1450 / Math.max(6, S[id].name.length)), pal(id))}
      <div style={{ fontFamily: "PH", fontSize: 58, color: "#fff", marginTop: 6, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>{hu(S[id].sub)}</div>
    </div>}
    {t >= END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", transform: `scale(${back(cl01((t - END_T) / .3))})` }}>
      <div style={{ fontFamily: "PH", fontSize: 72, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>Which county</div>{label("ARE YOU FROM?", 118, "#FFB547")}</div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1620, textAlign: "center" }}>
      <span style={{ fontFamily: "LG", fontSize: 50, color: "#fff", background: "rgba(0,0,0,.5)", border: "2px solid rgba(255,255,255,.5)", padding: "8px 28px 2px", borderRadius: 40, letterSpacing: 2 }}>{cur + 1} / 42</span>
    </div>}
  </AbsoluteFill>;
};
