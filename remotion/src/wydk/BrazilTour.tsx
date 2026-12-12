// The Life Atlas, middle row "states x song": Brazil's 26 states + the Federal District, from Brasilia round the country to Bahia.
// Same build as UsaTour / HungaryTour: real satellite map (NASA Blue Marble via GIBS, public domain) reprojected to the map's
// equal-area conic, glowing white borders, a held camera, each county popping up as its name is sung; opens on the flag.
// Data: src/wydk/brazil_map.json (scripts/wydk/brazil/make_brazil_map.mjs), public/brazil/plate.jpg (plate_grid.mjs + make_plate.py).
import React, { useState } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import M from "./brazil_map.json";
import { INK, back, ease } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
type Pt = [number, number];
type St = { name: string; capital: string; sub: string; cap: Pt; anchor: Pt; bbox: number[]; d: string; color: number };
const S = M.states as unknown as Record<string, St>;
const cl01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const ORDER = [
  "DF", "GO", "MG", "RJ", "ES", "SP", "PR", "SC", "RS", "MS", "MT", "RO", "AC", "AM", "RR", "PA", "AP", "TO", "MA", "PI", "CE", "RN", "PB", "PE", "AL", "SE", "BA",
];
const PAL = ["#9B6BFF", "#FF6FB5", "#3FD0C9", "#FFB547", "#5FA8FF", "#A6E35A"];
// when each name is sung in Brazil_Names_Samba.mp3 (ElevenLabs forced alignment against the lyrics; the vocal starts at 6.62 s)
const SUNG = [6.62, 8.54, 9.82, 10.74, 12.54, 13.74, 14.68, 15.58, 18.3, 20.26, 22.08, 22.88, 23.42, 23.94, 24.92, 26.56, 28.4, 29.0, 29.3, 31.12, 32.22, 33.14, 34.72, 35.64, 37.54, 38.58, 39.5];
// the video starts 3 s before the first name (the flag opening) and stops as the last hit dies away
const CUT = 3.62;
export const BRAZIL_END = 43.8 - CUT;
const LEAD = .1;                                   // the pop starts just before the syllable
const POP = SUNG.map((s) => s - LEAD);
const END_T = SUNG[SUNG.length - 1] + .9;        // finale card

// camera (world units of brazil_map.json): the whole country, held
type Cam = { x: number; y: number; z: number };
const fit = (b: number[], fw: number, fh: number): Cam => ({ z: Math.min(fw / (b[2] - b[0]), fh / (b[3] - b[1])), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 });
const LB = M.landBox as number[];
const VIEW = fit(LB, 860, 960);
const FOCUS: Pt = [540, 700];
const PLATE = { x: -1150, y: -1150, w: 2300, h: 2750 };
const PL = "brazil/plate.jpg";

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

// cover: the flag-painted country, closer in, no text (the series' song-cover background)
export const BrazilTour: React.FC<{ cover?: boolean }> = ({ cover = false }) => {
  const t = cover ? SUNG[0] - 1.2 : useCurrentFrame() / FPS + CUT;   // song time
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
  const cam: Cam = { x: VIEW.x + dx * (1 - dxEnd), y: VIEW.y, z: (cover ? 1.12 : 1) * VIEW.z * (t < SUNG[0] ? lerp(.94, 1, ease(cl01((t - CUT) / (SUNG[0] - CUT)))) : 1 + .012 * Math.sin(t * .5)) };
  const inv = 1 / cam.z;
  const tf = `translate(${cover ? 500 : FOCUS[0]},${cover ? 720 : FOCUS[1]}) scale(${cam.z}) translate(${-cam.x},${-cam.y})`;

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
  // opening: the country painted as its flag (green field, yellow rhombus, blue globe with the white band), dissolving as the first state comes up
  const flagA = cl01((t - CUT) / .25) * (1 - ease(cl01((t - (SUNG[0] - .45)) / .4)));
  const F = LB, fw = F[2] - F[0], fh = F[3] - F[1], cx = (F[0] + F[2]) / 2, cy = (F[1] + F[3]) / 2, r = Math.min(fw, fh) * .25;
  const flag = flagA > 0 && <g opacity={.9 * flagA}>
    <clipPath id="land"><path d={M.usaLand} /></clipPath>
    <clipPath id="globe"><circle cx={cx} cy={cy} r={r} /></clipPath>
    <g clipPath="url(#land)">
      <rect x={F[0] - 40} y={F[1] - 40} width={fw + 80} height={fh + 80} fill="#009C3B" />
      <polygon points={`${F[0] + fw * .06},${cy} ${cx},${F[1] + fh * .08} ${F[2] - fw * .06},${cy} ${cx},${F[3] - fh * .08}`} fill="#FFDF00" />
      <circle cx={cx} cy={cy} r={r} fill="#002776" />
      <g clipPath="url(#globe)"><circle cx={cx - r * .9} cy={cy + r * 2.2} r={r * 2.45} fill="none" stroke="#fff" strokeWidth={r * .2} /></g>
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
    {!cover && <div style={{ position: "absolute", left: 0, right: 0, top: 1180, height: 740, background: "linear-gradient(rgba(4,10,24,0), rgba(4,10,24,.55) 35%, rgba(4,10,24,.7))" }} />}
    {!cover && intro > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", transform: `scale(${back(intro)})`, opacity: intro }}>
      {label("BRAZIL", 150, "#fff")}<div style={{ fontFamily: "PH", fontSize: 62, color: "#fff", marginTop: 8, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>26 states + the Federal District, one song</div></div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1350, textAlign: "center", transform: `scale(${nameIn})` }}>
      {label(hu(S[id].name.toUpperCase(), true), Math.min(140, 1450 / Math.max(6, S[id].name.length)), pal(id))}
      <div style={{ fontFamily: "PH", fontSize: 58, color: "#fff", marginTop: 6, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>{hu(S[id].sub)}</div>
    </div>}
    {t >= END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", transform: `scale(${back(cl01((t - END_T) / .3))})` }}>
      <div style={{ fontFamily: "PH", fontSize: 72, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>Which state</div>{label("ARE YOU FROM?", 118, "#FFB547")}</div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1620, textAlign: "center" }}>
      <span style={{ fontFamily: "LG", fontSize: 50, color: "#fff", background: "rgba(0,0,0,.5)", border: "2px solid rgba(255,255,255,.5)", padding: "8px 28px 2px", borderRadius: 40, letterSpacing: 2 }}>{cur + 1} / 27</span>
    </div>}
  </AbsoluteFill>;
};

export const BrazilTourCover: React.FC = () => <BrazilTour cover />;
