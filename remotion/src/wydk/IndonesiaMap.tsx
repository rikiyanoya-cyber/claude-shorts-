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
const C = M.cities as Record<string, Pt>;

// point and heading at fraction f along a polyline
const along = (pts: Pt[], f: number): [number, number, number] => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let L = seg.reduce((a, b) => a + b, 0) * cl01(f);
  for (let i = 0; i < seg.length; i++) {
    if (L <= seg[i] || i === seg.length - 1) {
      const u = seg[i] ? Math.min(1, L / seg[i]) : 0, [a, b] = [pts[i], pts[i + 1]];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])];
    }
    L -= seg[i];
  }
  return [pts[0][0], pts[0][1], 0];
};
const polyLen = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
// a gently bowed route from Jakarta to a town, as points
const bow = (to: Pt, k: number): Pt[] => {
  const a = C.Jakarta, mx = (a[0] + to[0]) / 2, my = (a[1] + to[1]) / 2, dx = to[0] - a[0], dy = to[1] - a[1];
  const cx = mx - dy * .18 * k, cy = my + dx * .18 * k;
  return Array.from({ length: 21 }, (_, i) => { const u = i / 20; return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * cx + u * u * to[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * cy + u * u * to[1]] as Pt; });
};
const TOWNS = ["Serang", "Lampung", "Bandung", "Tasikmalaya", "Cirebon", "Purwokerto", "Cilacap", "Pekalongan", "Semarang", "Yogyakarta", "Solo", "Madiun", "Kediri", "Surabaya", "Malang"];
const FAN = TOWNS.map((n, i) => ({ n, pts: bow(C[n], i % 2 ? .7 : -.7), d: .045 * ((i * 7) % TOWNS.length) }));

const Car: React.FC<{ x: number; y: number; r: number; s: number }> = ({ x, y, r, s }) => {
  const flip = Math.cos(r) < 0;
  return <g transform={`translate(${x},${y}) rotate(${(r * 180) / Math.PI + (flip ? 180 : 0)}) scale(${flip ? -s : s},${s})`}>
    <rect x={-20} y={-40} width={40} height={14} rx={4} fill={AMBER} stroke={INK} strokeWidth={4} />
    <rect x={-8} y={-46} width={18} height={10} rx={3} fill={BRICK} stroke={INK} strokeWidth={4} />
    <path d="M-34,0 L-34,-14 Q-30,-26 -16,-26 L14,-26 Q26,-26 32,-14 L36,-12 L36,0 Z" fill="#F7F4EC" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M-12,-22 L-12,-12 L4,-12 L4,-22 Z M8,-22 L8,-12 L24,-12 Q22,-20 16,-22 Z" fill="#9FC3D6" stroke={INK} strokeWidth={3} />
    <circle cx={-20} cy={1} r={8} fill={INK} /><circle cx={22} cy={1} r={8} fill={INK} />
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

export const HomeMap: React.FC<{ t: number }> = ({ t }) => {
  // camera: tight on Jakarta-Tegal, then out to all of Java on "So does everyone." (local 2.10)
  const zo = ease(cl01((t - 2.02) / .55));
  const zA = 2.35, cA: Pt = [(C.Jakarta[0] + C.Tegal[0]) / 2, 930];
  const zB = 1.18, cB: Pt = [575, 945];
  const z = zA + (zB - zA) * zo, cx = cA[0] + (cB[0] - cA[0]) * zo, cy = cA[1] + (cB[1] - cA[1]) * zo;
  const push = 1 + .03 * t / MAP_LEN;
  const tf = `translate(${W / 2},${H * .52}) scale(${z * push}) translate(${-cx},${-cy})`;
  const inv = 1 / (z * push);   // keeps strokes, pins and the car the same size on screen while zooming
  const road = M.road as Pt[], fRoad = ease(cl01((t - .1) / 1.25));
  const [carX, carY, carR] = along(road, fRoad);
  const roadLen = polyLen(road);
  // sea waves, fixed to the screen
  const waves = Array.from({ length: 34 }, (_, i) => [(i * 211) % 1000 + 40, 160 + ((i * 397) % 1650)] as Pt);
  return <AbsoluteFill style={{ background: SEA }}>
    <svg width={W} height={H} style={{ position: "absolute" }}>
      {waves.map(([x, y], i) => <path key={i} d={`M${x},${y} q14,-12 28,0 q14,12 28,0`} fill="none" stroke="#7F9994" strokeWidth={5} strokeLinecap="round" opacity={.55} />)}
      <g transform={tf}>
        {M.shapes.map((d, i) => <path key={i} d={d} fill={CREAM} stroke={INK} strokeWidth={7 * inv} strokeLinejoin="round" />)}
        {/* everyone: routes fan out of Jakarta */}
        {FAN.map(({ pts, d }, i) => {
          const f = ease(cl01((t - 2.12 - d * .55) / .7)); if (f <= 0) return null;
          const L = polyLen(pts), [x, y] = along(pts, f);
          return <g key={i}>
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={15 * inv} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * f} ${L}`} />
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={AMBER} strokeWidth={8 * inv} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * f} ${L}`} />
            {f < 1 && <g transform={`translate(${x},${y}) scale(${inv * .75}) translate(${-x},${-y})`}><Car x={x} y={y - 4} r={along(pts, f)[2]} s={1} /></g>}
          </g>;
        })}
        {/* your road */}
        <polyline points={road.map((p) => p.join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={22 * inv} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${roadLen * fRoad} ${roadLen}`} />
        <polyline points={road.map((p) => p.join(",")).join(" ")} fill="none" stroke={BRICK} strokeWidth={12 * inv} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${roadLen * fRoad} ${roadLen}`} />
        <g transform={`translate(${C.Jakarta[0]},${C.Jakarta[1]}) scale(${inv}) translate(${-C.Jakarta[0]},${-C.Jakarta[1]})`}>
          <Pin p={C.Jakarta} label="JAKARTA" pop={cl01(t / .3)} big side="up" />
        </g>
        <g transform={`translate(${C.Tegal[0]},${C.Tegal[1]}) scale(${inv}) translate(${-C.Tegal[0]},${-C.Tegal[1]})`}>
          <Pin p={C.Tegal} label="TEGAL" pop={cl01((t - 1.25) / .3)} big side="down" />
        </g>
        {t < 2.3 && <g transform={`translate(${carX},${carY}) scale(${inv * 2}) translate(${-carX},${-carY})`} opacity={1 - cl01((t - 2.1) / .2)}>
          <Car x={carX} y={carY - 4} r={carR} s={1} />
        </g>}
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
