// The Life Atlas, middle row "states x song": Russia's 83 internationally recognised federal subjects, west to east.
// Same build as the other tours (NASA Blue Marble via GIBS, public domain, reprojected; glowing borders; each subject pops
// up as its name is sung; opens on the flag). Russia is too wide for one held shot, so the camera holds on one region at a
// time (north-west and centre, south and Volga, Urals and Siberia, Far East) and glides to the next in the song's gaps.
// Borders: Natural Earth admin-0 with Crimea as Ukraine; Crimea and Sevastopol are not among the subjects.
// Data: src/wydk/russia_map.json (scripts/wydk/russia/make_russia_map.mjs), public/russia/plate.jpg (plate_grid.mjs + make_plate.py).
import React, { useState } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import M from "./russia_map.json";
import { INK, back, ease } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
type Pt = [number, number];
type St = { name: string; capital: string; sub: string; main: number[]; cap: Pt; anchor: Pt; bbox: number[]; d: string; color: number };
const S = M.states as unknown as Record<string, St>;
const cl01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const ORDER: string[] = ["KGD", "LEN", "SPE", "PSK", "NGR", "KR", "MUR", "ARK", "NEN", "KO", "VLG", "TVE", "SMO", "BRY", "KLU", "MOS", "MOW", "YAR", "KOS", "IVA", "VLA", "RYA", "TUL", "ORL", "KRS", "BEL", "VOR", "LIP", "TAM", "ROS", "KDA", "AD", "STA", "KC", "KB", "SE", "IN", "CE", "DA", "KL", "AST", "VGG", "SAR", "PNZ", "MO", "NIZ", "CU", "ME", "KIR", "UD", "TA", "ULY", "SAM", "ORE", "BA", "PER", "SVE", "CHE", "KGN", "TYU", "KHM", "YAN", "OMS", "NVS", "TOM", "KEM", "ALT", "AL", "KK", "TY", "KYA", "IRK", "BU", "ZAB", "SA", "AMU", "YEV", "KHA", "PRI", "SAK", "MAG", "KAM", "CHU"];
const PAL = ["#9B6BFF", "#FF6FB5", "#3FD0C9", "#FFB547", "#5FA8FF", "#A6E35A"];
// when each name is sung in Names_Across_the_North.mp3 (ElevenLabs forced alignment against the lyrics; the vocal starts at 4.18 s)
const SUNG = [4.18, 5.44, 5.94, 7.06, 7.46, 7.96, 8.98, 9.76, 10.48, 11.2, 11.6, 12.14, 12.62, 13.46, 13.98, 14.72, 15.72, 16.72, 17.7, 18.28, 19.16, 19.94, 20.48, 21.02, 21.7, 21.96, 22.72, 23.48, 23.98, 25.22, 25.68, 26.28, 27.14, 27.96, 29.2, 30.72, 31.8, 33.18, 33.74, 34.48, 35.26, 36.22, 37.22, 37.72, 38.08, 38.74, 39.94, 40.74, 41.26, 41.8, 42.7, 43.32, 43.98, 44.88, 48.24, 49.74, 50.44, 51.2, 52.74, 53.48, 54.16, 55.74, 56.34, 57.0, 57.96, 58.22, 59.26, 59.98, 61.18, 62.24, 63.14, 64.04, 64.48, 65.22, 66.24, 69.28, 69.72, 71.18, 73.2, 74.22, 75.22, 76.2, 77.18];
// the video starts 1.2 s into the song (the intro swells from near silence) and stops after the last name, before the long outro
const CUT = 1.2;
const SONG_END = 80.6;
export const RUSSIA_END = SONG_END - CUT;
const LEAD = .1;                                   // the pop starts just before the syllable
const POP = SUNG.map((s) => s - LEAD);
const END_T = SUNG[SUNG.length - 1] + 1.0;        // finale card

// cameras (world units of russia_map.json): the whole country for the flag and the finale; one held shot per region
type Cam = { x: number; y: number; z: number };
const fit = (b: number[], fw: number, fh: number): Cam => ({ z: Math.min(fw / (b[2] - b[0]), fh / (b[3] - b[1])), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 });
const LB = M.landBox as number[];
const box = (ids: string[]) => ids.map((id) => S[id].main).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
const WHOLE = fit(LB, 1040, 1300);
const GROUPS = [0, 29, 54, 75, 83];                // first index of each region
const REG = GROUPS.slice(0, -1).map((g, i) => fit(box(ORDER.slice(g, GROUPS[i + 1])), 860, 1000));
const regOf = (k: number) => GROUPS.findIndex((g, i) => k >= g && k < GROUPS[i + 1]);
const FOCUS: Pt = [540, 690];
const PLATE = { x: -2100, y: -2200, w: 3700, h: 3800 };
const PL = "russia/plate.jpg";
// camera keys: [start of the move, its length, target]
const MOVES: [number, number, Cam][] = [
  [SUNG[0] - 1.0, .95, REG[0]],
  ...[1, 2, 3].map((r): [number, number, Cam] => { const k = GROUPS[r]; const len = Math.min(1.2, SUNG[k] - SUNG[k - 1] - .25); return [SUNG[k] - .1 - len, len, REG[r]]; }),
];

const pal = (id: string) => PAL[S[id].color];
const label = (txt: React.ReactNode, size: number, fill: string, sw = 10) => <div style={{ fontFamily: "LG", fontSize: size, color: fill, WebkitTextStroke: `${sw}px ${INK}`,
  paintOrder: "stroke fill", lineHeight: 1.05, textShadow: "0 6px 18px rgba(0,0,0,.65)" }}>{txt}</div>;

export const RussiaTour: React.FC = () => {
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

  // camera: whole country with a slow push, then region by region, back out to the whole country for the finale
  const camAt = (): Cam => {
    let c: Cam = { ...WHOLE, z: WHOLE.z * lerp(.95, 1, ease(cl01((t - CUT) / 3))) };
    for (const [t0, len, to] of MOVES) { const u = ease(cl01((t - t0) / len)); if (u > 0) c = { x: lerp(c.x, to.x, u), y: lerp(c.y, to.y, u), z: Math.exp(lerp(Math.log(c.z), Math.log(to.z), u)) }; }
    const fin = ease(cl01((t - END_T) / 1.1)); if (fin > 0) c = { x: lerp(c.x, WHOLE.x, fin), y: lerp(c.y, WHOLE.y, fin), z: Math.exp(lerp(Math.log(c.z), Math.log(WHOLE.z), fin)) };
    // inside a region, lean a little toward the name being sung (eased, so no jumps)
    const lean = (k: number) => { if (k < 0) return [0, 0]; const r = REG[regOf(k)], [ax, ay] = S[ORDER[k]].anchor; return [(ax - r.x) * .45, (ay - r.y) * .35]; };
    if (cur >= 0 && t < END_T + 1.1) {
      const same = cur > 0 && regOf(cur - 1) === regOf(cur), u = ease(cl01((t - POP[cur]) / .8)), [x1, y1] = lean(cur), [x0, y0] = same ? lean(cur - 1) : [0, 0];
      const w = (1 - ease(cl01((t - END_T) / 1.1))) * (same ? 1 : u);
      c = { ...c, x: c.x + lerp(x0, x1, same ? u : 1) * w, y: c.y + lerp(y0, y1, same ? u : 1) * w };
    }
    return { ...c, z: c.z * (1 + .01 * Math.sin(t * .5)) };
  };
  const cam = camAt();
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
  const intro = cl01((t - CUT - .2) / .4) * (1 - cl01((t - (SUNG[0] - .7)) / .3));
  // opening: the country painted as its flag (white, blue, red), dissolving as the camera moves to the first region
  const flagA = cl01((t - CUT) / .3) * (1 - ease(cl01((t - (SUNG[0] - .9)) / .5)));
  const F = LB, fw = F[2] - F[0], fh = F[3] - F[1], bh = fh / 3;
  const flag = flagA > 0 && <g opacity={.9 * flagA}>
    <clipPath id="land"><path d={M.usaLand} /></clipPath>
    <g clipPath="url(#land)">
      {["#FFFFFF", "#0039A6", "#D52B1E"].map((c, k) => <rect key={c} x={F[0] - 20} y={F[1] - (k ? 0 : 20) + k * bh} width={fw + 40} height={bh + (k === 1 ? .5 : 20)} fill={c} />)}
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
      {label("RUSSIA", 150, "#fff")}<div style={{ fontFamily: "PH", fontSize: 62, color: "#fff", marginTop: 8, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>83 regions, one song</div></div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1350, textAlign: "center", transform: `scale(${nameIn})` }}>
      {label(S[id].name.toUpperCase(), Math.min(140, 1450 / Math.max(6, S[id].name.length)), pal(id))}
      <div style={{ fontFamily: "PH", fontSize: 58, color: "#fff", marginTop: 6, textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>{S[id].sub}</div>
    </div>}
    {t >= END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", transform: `scale(${back(cl01((t - END_T) / .3))})` }}>
      <div style={{ fontFamily: "PH", fontSize: 72, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>Which region</div>{label("ARE YOU FROM?", 118, "#FFB547")}</div>}
    {id && t < END_T && <div style={{ position: "absolute", left: 0, right: 0, top: 1620, textAlign: "center" }}>
      <span style={{ fontFamily: "LG", fontSize: 50, color: "#fff", background: "rgba(0,0,0,.5)", border: "2px solid rgba(255,255,255,.5)", padding: "8px 28px 2px", borderRadius: 40, letterSpacing: 2 }}>{cur + 1} / 83</span>
    </div>}
  </AbsoluteFill>;
};
