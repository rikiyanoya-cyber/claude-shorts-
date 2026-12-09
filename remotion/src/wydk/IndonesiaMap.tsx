// The World You Don't Know: Indonesia, the Lebaran homecoming map (narration 89.92-93.38).
// "You drive your kids home to Tegal." draws the north-coast road Jakarta -> Tegal with your car on it;
// "So does everyone." pulls out to all of Java and routes fan out of Jakarta to every town.
// Geometry: Natural Earth 10m (world-atlas), projected by /home/user/wydk/indonesia/map/make_map.mjs.
import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import M from "./indonesia_map.json";
import { INK, CREAM, AMBER, BRICK, SEA, ease, back } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
export const MAP_LEN = 3.46;
type Pt = [number, number];
const cl01 = (v: number) => Math.max(0, Math.min(1, v));
const C = M.cities as unknown as Record<string, Pt>;

// Catmull-Rom through the given points, sampled densely, so routes bend smoothly instead of zig-zagging
const smooth = (pts: Pt[], n = 14): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map((j) => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3)) as Pt); }
  }
  out.push(pts[pts.length - 1]);
  return out;
};
const cum = (pts: Pt[]) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; };
type Route = { pts: Pt[]; c: number[]; L: number };
const route = (raw: Pt[]): Route => { const pts = smooth(raw), c = cum(pts); return { pts, c, L: c[c.length - 1] }; };
// point and heading at fraction f; and the part of the route up to f
const at = (r: Route, f: number): [number, number, number] => {
  const L = r.L * cl01(f); let i = 1; while (i < r.pts.length - 1 && r.c[i] < L) i++;
  const a = r.pts[i - 1], b = r.pts[i], u = (L - r.c[i - 1]) / Math.max(1e-6, r.c[i] - r.c[i - 1]);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])];
};
const upTo = (r: Route, f: number) => { if (f <= 0) return ""; const L = r.L * cl01(f), out: string[] = [];
  for (let i = 0; i < r.pts.length && r.c[i] <= L; i++) out.push(r.pts[i].join(","));
  const [x, y] = at(r, f); out.push(`${x},${y}`); return out.join(" "); };

const MINE = route(M.road as unknown as Pt[]);
const CORR = M.corridors as unknown as Record<string, Pt[]>;
const LANES = [{ r: route(CORR.north), n: 9, d: 0 }, { r: route(CORR.south), n: 9, d: .1 }, { r: route(CORR.west), n: 4, d: .2 }];

// side-view family car, luggage on the roof, two kids in the back window; stays upright and only tilts a little with the road
const Car: React.FC<{ x: number; y: number; r: number; s: number }> = ({ x, y, r, s }) => {
  const left = Math.cos(r) < 0, tilt = Math.max(-10, Math.min(10, ((left ? r - Math.PI * Math.sign(r || 1) : r) * 180) / Math.PI));
  return <g transform={`translate(${x},${y}) rotate(${tilt}) scale(${left ? -s : s},${s})`}>
    <ellipse cx={2} cy={5} rx={50} ry={7} fill="rgba(19,27,26,.28)" />
    <rect x={-14} y={-70} width={24} height={17} rx={4} fill={AMBER} stroke={INK} strokeWidth={4.5} />
    <rect x={12} y={-66} width={17} height={13} rx={3} fill={BRICK} stroke={INK} strokeWidth={4.5} />
    <path d="M-16,-56 L30,-56" stroke={INK} strokeWidth={4} strokeLinecap="round" />
    <path d="M-48,-6 L-48,-22 Q-47,-30 -37,-31 L-25,-32 L-13,-49 Q-9,-55 -1,-55 L22,-55 Q30,-55 34,-49 L43,-34 Q51,-32 51,-23 L51,-6 Q51,0 45,0 L-42,0 Q-48,0 -48,-6 Z" fill="#F7F4EC" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <rect x={-46} y={-21} width={95} height={6} fill={BRICK} />
    <path d="M-9,-48 L3,-48 L3,-35 L-18,-35 Z" fill="#8EC1D4" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
    <path d="M8,-48 L22,-48 Q27,-48 30,-43 L35,-35 L8,-35 Z" fill="#8EC1D4" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
    <circle cx={-6} cy={-40} r={6} fill="#F7F4EC" stroke={INK} strokeWidth={2.5} /><circle cx={-4} cy={-41} r={1.6} fill={INK} />
    <circle cx={18} cy={-40} r={7} fill="#F7F4EC" stroke={INK} strokeWidth={2.5} /><circle cx={21} cy={-41} r={1.8} fill={INK} />
    <circle cx={47} cy={-17} r={3.5} fill={AMBER} stroke={INK} strokeWidth={2} />
    {[-28, 30].map((cx) => <g key={cx}><circle cx={cx} cy={0} r={11.5} fill={INK} /><circle cx={cx} cy={0} r={4.5} fill="#C9C2AE" /></g>)}
  </g>;
};

const Pin: React.FC<{ p: Pt; label: string; pop: number; big?: boolean; side?: "up" | "down" }> = ({ p, label, pop, big, side = "up" }) => {
  if (pop <= 0) return null;
  const s = back(pop), fs = big ? 64 : 46, dy = side === "up" ? -(big ? 62 : 48) : big ? 108 : 86;
  return <g transform={`translate(${p[0]},${p[1]}) scale(${s})`}>
    <circle r={big ? 20 : 15} fill={big ? BRICK : AMBER} stroke={INK} strokeWidth={6} />
    <text y={dy} textAnchor="middle" fontFamily="LG" fontSize={fs} fill={CREAM} stroke={INK} strokeWidth={big ? 14 : 11} paintOrder="stroke" strokeLinejoin="round">{label}</text>
  </g>;
};
// keeps an element at a fixed on-screen size while the map zooms
const Fix: React.FC<{ p: Pt; k: number; children: React.ReactNode }> = ({ p, k, children }) =>
  <g transform={`translate(${p[0]},${p[1]}) scale(${k}) translate(${-p[0]},${-p[1]})`}>{children}</g>;

export const HomeMap: React.FC<{ t: number }> = ({ t }) => {
  // camera: tight on Jakarta-Tegal, then out to all of Java on "So does everyone." (local 2.10)
  const zo = ease(cl01((t - 2.02) / .55));
  const zA = 2.35, cA: Pt = [(C.Jakarta[0] + C.Tegal[0]) / 2, 930];
  const zB = 1.18, cB: Pt = [575, 945];
  const z = zA + (zB - zA) * zo, cx = cA[0] + (cB[0] - cA[0]) * zo, cy = cA[1] + (cB[1] - cA[1]) * zo;
  const push = 1 + .03 * t / MAP_LEN;
  const tf = `translate(${W / 2},${H * .52}) scale(${z * push}) translate(${-cx},${-cy})`;
  const inv = 1 / (z * push);
  const fMine = ease(cl01((t - .1) / 1.25));
  const [carX, carY, carR] = at(MINE, fMine);
  const waves = Array.from({ length: 34 }, (_, i) => [(i * 211) % 1000 + 40, 160 + ((i * 397) % 1650)] as Pt);
  const line = (pts: string, w: number, c: string, dash?: string) => pts && <polyline points={pts} fill="none" stroke={c} strokeWidth={w * inv} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />;
  return <AbsoluteFill style={{ background: SEA }}>
    <svg width={W} height={H} style={{ position: "absolute" }}>
      {waves.map(([x, y], i) => <path key={i} d={`M${x},${y} q14,-12 28,0 q14,12 28,0`} fill="none" stroke="#7F9994" strokeWidth={5} strokeLinecap="round" opacity={.55} />)}
      <g transform={tf}>
        {M.shapes.map((d, i) => <path key={i} d={d} fill={CREAM} stroke={INK} strokeWidth={7 * inv} strokeLinejoin="round" />)}
        {/* everyone: three roads out of Jakarta fill with cars */}
        {LANES.map(({ r, d }, i) => { const f = ease(cl01((t - 2.1 - d) / .6)), p = upTo(r, f);
          return <g key={i}>{line(p, 20, INK)}{line(p, 12, AMBER)}</g>; })}
        {/* your road */}
        {line(upTo(MINE, fMine), 24, INK)}{line(upTo(MINE, fMine), 14, BRICK)}
        {line(upTo(MINE, fMine), 3, CREAM, `${10 * inv} ${12 * inv}`)}
        {LANES.flatMap(({ r, n, d }, i) => { const f = ease(cl01((t - 2.1 - d) / .6));
          return Array.from({ length: n }, (_, j) => { const g = ((t - 2.1) * .16 + j / n) % 1; if (t < 2.1 || g > f - .02) return null;
            const [x, y, a] = at(r, g); return <Fix key={`${i}-${j}`} p={[x, y]} k={inv * .42}><Car x={x} y={y - 3} r={a} s={1} /></Fix>; }); })}
        <Fix p={C.Jakarta} k={inv}><Pin p={C.Jakarta} label="JAKARTA" pop={cl01(t / .3)} big side="up" /></Fix>
        <Fix p={C.Tegal} k={inv * (1 - .4 * zo)}><Pin p={C.Tegal} label="TEGAL" pop={cl01((t - 1.25) / .3)} big side="down" /></Fix>
        {t < 2.3 && <g opacity={1 - cl01((t - 2.1) / .2)}><Fix p={[carX, carY]} k={inv * 1.25}><Car x={carX} y={carY - 6} r={carR} s={1} /></Fix></g>}
      </g>
    </svg>
  </AbsoluteFill>;
};

// standalone check of the shot
export const IndonesiaMapTest: React.FC = () => {
  const [h] = React.useState(() => delayRender("lg-font"));
  React.useEffect(() => { new FontFace("LG", `url(${staticFile("greece/LuckiestGuy.woff2")})`).load().then((f) => { document.fonts.add(f); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
  return <HomeMap t={useCurrentFrame() / FPS} />;
};
