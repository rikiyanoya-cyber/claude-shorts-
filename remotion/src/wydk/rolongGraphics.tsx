// Code-made graphics for "Stay or Leave?" (Romania long-form). Owner 2026-12-02: use code for information —
// maps with people moving, charts, tables, icon grids — and keep the story in the pictures.
// Map data: Natural Earth 1:50m (world-atlas, public domain) via d3-geo, as in world-shorts.
import React from "react";
import { AbsoluteFill, interpolate, Easing, staticFile, delayRender, continueRender } from "remotion";
import { geoConicConformal, geoPath, geoCentroid, geoGraticule10, geoOrthographic } from "d3-geo";
import { feature } from "topojson-client";

export const W = 1920, H = 1080;
export const INK = "#131B1A", CREAM = "#EFE4C8", AMBER = "#E8A94A", TEAL = "#22413B", TEALD = "#0E1C1E", SAGE = "#788779", BRICK = "#9C4A38", SEA = "#9DB3AF", PALE = "#C7CFB2";
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
export const ease = Easing.bezier(.42, 0, .25, 1);
export const prog = (k: number, a: number, d: number) => interpolate(k, [a, a + d], [0, 1], { ...cl, easing: ease });
export const back = (u: number) => { u = Math.max(0, Math.min(1, u)); const k = 1.7; return 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2; };
export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

// ---------- world data, loaded once
let WORLD: any = null;
export const useWorld = () => {
  const [w, setW] = React.useState<any>(WORLD);
  const [h] = React.useState(() => (WORLD ? null : delayRender("world")));
  React.useEffect(() => {
    if (WORLD) { setW(WORLD); if (h !== null) continueRender(h); return; }
    fetch(staticFile("rolong/world50.json")).then((r) => r.json()).then((d) => { WORLD = feature(d, d.objects.countries); setW(WORLD); if (h !== null) continueRender(h); });
  }, [h]);
  return w;
};

// ---------- type
export const Lab: React.FC<{ s: number; c?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ s, c = INK, children, style }) =>
  <div style={{ fontFamily: "PH", fontSize: s, color: c, lineHeight: 1.12, ...style }}>{children}</div>;
export const Big: React.FC<{ s: number; c?: string; children: React.ReactNode; sw?: number }> = ({ s, c = AMBER, children, sw = 9 }) =>
  <div style={{ fontFamily: "LG", fontSize: s, color: c, WebkitTextStroke: `${sw}px ${INK}`, paintOrder: "stroke fill", textShadow: "6px 8px 0 rgba(19,27,26,.55)", lineHeight: 1.05 }}>{children}</div>;
export const Roll: React.FC<{ k: number; to: number; from?: number; d?: number; s: number; pre?: string; suf?: string; c?: string }> = ({ k, to, from = 0, d = 1.5, s, pre = "", suf = "", c }) => {
  const u = interpolate(k, [0, d], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) }), land = k > d ? 1 + .07 * Math.exp(-(k - d) * 9) * Math.sin((k - d) * 30) : 1;
  return <div style={{ transform: `scale(${land})`, display: "inline-block" }}><Big s={s} c={c}>{pre}{fmt(from + (to - from) * u)}{suf}</Big></div>;
};
export const CardBox: React.FC<{ k: number; dur: number; x: number; y: number; w: number; children: React.ReactNode; pad?: string }> = ({ k, dur, x, y, w, children, pad = "22px 0 24px" }) => {
  if (k < 0 || k >= dur) return null;
  const al = Math.min(1, k / .12) * Math.min(1, (dur - k) / .18), sc = back(k / .3);
  return <div style={{ position: "absolute", left: x, top: y, width: w, padding: pad, background: CREAM, border: `6px solid ${INK}`, borderRadius: 26,
    boxShadow: "12px 14px 0 rgba(19,27,26,.6)", textAlign: "center", opacity: al, transform: `scale(${sc}) rotate(${(1 - Math.min(1, k / .3)) * -2}deg)` }}>{children}</div>;
};
const Src: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  <div style={{ position: "absolute", right: 48, bottom: 34, fontFamily: "PH", fontSize: 42, color: CREAM, background: "rgba(19,27,26,.55)", padding: "4px 18px", borderRadius: 12 }}>{children}</div>;
const Title: React.FC<{ k: number; children: React.ReactNode; c?: string; band?: boolean }> = ({ k, children, c = CREAM, band }) =>
  <div style={{ position: "absolute", left: 0, right: 0, top: band ? 0 : 70, padding: band ? "52px 0 34px" : 0, textAlign: "center", opacity: prog(k, .1, .4),
    background: band ? "linear-gradient(rgba(14,28,30,.82), rgba(14,28,30,.55) 70%, rgba(14,28,30,0))" : "none", transform: `translateY(${(1 - prog(k, .1, .4)) * -20}px)` }}><Big s={Math.min(76, Math.floor(1700 / Math.max(1, String(children).length) / .62))} c={c} sw={7}>{children}</Big></div>;

// ---------- a little person and a coin (map travellers)
export const Person: React.FC<{ x: number; y: number; s?: number; c?: string }> = ({ x, y, s = 1, c = CREAM }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-9 14 Q-9 -2 0 -2 Q9 -2 9 14 Z" fill={c} stroke={INK} strokeWidth={3} />
    <circle cx={0} cy={-9} r={7} fill={c} stroke={INK} strokeWidth={3} />
  </g>
);
export const Coin: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><circle r={10} fill={AMBER} stroke={INK} strokeWidth={3} /><circle r={5} fill="none" stroke="#B9822F" strokeWidth={2} /></g>
);

// ---------- the flow map: Europe (or wider), Romania lit, people / coins moving along arcs
export type Flow = { to: string; from?: string; w?: number; a: number; kind?: "people" | "coins"; dir?: "out" | "in"; fade?: number; thin?: number };
type View = "europe" | "eurasia" | "world";
const VIEWS: Record<View, { rot: number; center: [number, number]; scale: number; par: [number, number] }> = {
  europe: { rot: -12, center: [0, 50], scale: 1500, par: [35, 65] },
  eurasia: { rot: -50, center: [0, 40], scale: 760, par: [25, 55] },
  world: { rot: 35, center: [0, 42], scale: 640, par: [20, 60] },
};
const EU = new Set(["040", "056", "100", "191", "196", "203", "208", "233", "246", "250", "276", "300", "348", "372", "380", "428", "440", "442", "470", "528", "616", "620", "642", "703", "705", "724", "752"]);
const OVERRIDE: Record<string, [number, number]> = { "250": [2.4, 46.6], "840": [-77, 39], "826": [-1.6, 52.6], "380": [12.5, 42.8], "724": [-3.7, 40.3], "578": [9, 61] };
export const FlowMap: React.FC<{ k: number; dur: number; view?: View; flows: Flow[]; tintEU?: number; title?: string; source?: string; zoom?: [number, number]; children?: React.ReactNode; lit?: string[] }> =
  ({ k, dur, view = "europe", flows, tintEU, title, source, zoom = [1, 1.04], children, lit = [] }) => {
  const world = useWorld(); if (!world) return null;
  const v = VIEWS[view], z = zoom[0] + (zoom[1] - zoom[0]) * prog(k, 0, dur);
  const proj = geoConicConformal().rotate([v.rot, 0]).center(v.center).parallels(v.par).scale(v.scale * z).translate([W / 2, H / 2 + 30]);
  const path = geoPath(proj);
  const byId: Record<string, any> = {}; for (const f of world.features) byId[f.id] = f;
  const pt = (id: string) => proj(OVERRIDE[id] ?? (geoCentroid(byId[id]) as [number, number])) as [number, number];
  const ro = pt("642"), glow = .5 + .5 * Math.sin(k * 4);
  return (
    <AbsoluteFill style={{ background: SEA }}>
      <svg width={W} height={H}>
        <defs><filter id="bl"><feGaussianBlur stdDeviation={10} /></filter></defs>
        <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="#B9CBC7" strokeWidth={1.5} />
        {world.features.map((f: any) => {
          const d = path(f); if (!d) return null;
          let fill = CREAM;
          if (tintEU !== undefined && EU.has(f.id)) fill = k > tintEU ? PALE : CREAM;
          if (lit.includes(f.id)) fill = "#F3D49A";
          if (f.id === "642") fill = AMBER;
          return <path key={f.id + (f.properties?.name ?? "")} d={d} fill={fill} stroke={INK} strokeWidth={f.id === "642" ? 4 : 1.6} />;
        })}
        <path d={path(byId["642"]) ?? ""} fill="none" stroke={AMBER} strokeWidth={12 + 8 * glow} opacity={.35} filter="url(#bl)" />
        {flows.map((fl, i) => {
          const p0 = fl.from ? pt(fl.from) : ro, p1 = pt(fl.to), inward = fl.dir === "in";
          const A = inward ? p1 : p0, B = inward ? p0 : p1;
          const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
          const c: [number, number] = [mx + dy * .22 * (i % 2 ? 1 : -1) * .9 - 0, my - Math.abs(dx) * .18 - 40];
          const grow = prog(k, fl.a, .9), u = grow;
          const q = (s: number): [number, number] => [(1 - s) ** 2 * A[0] + 2 * (1 - s) * s * c[0] + s * s * B[0], (1 - s) ** 2 * A[1] + 2 * (1 - s) * s * c[1] + s * s * B[1]];
          const N = 40, pts = Array.from({ length: N + 1 }, (_, j) => q(j / N * u));
          const thin = fl.thin !== undefined ? 1 - .7 * prog(k, fl.thin, .8) : 1;
          const w = (6 + 10 * (fl.w ?? 1)) * thin, op = fl.fade !== undefined ? 1 - prog(k, fl.fade, .6) : 1;
          const n = Math.round(3 + 5 * (fl.w ?? 1) * thin), speed = 260 / Math.max(200, L);
          return <g key={i} opacity={op}>
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={w + 6} strokeLinecap="round" opacity={.85} />
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={fl.kind === "coins" ? AMBER : CREAM} strokeWidth={w} strokeLinecap="round" />
            {u >= 1 && Array.from({ length: n }, (_, j) => { const s = ((k - fl.a - .9) * speed + j / n) % 1; const [x, y] = q(s);
              return fl.kind === "coins" ? <Coin key={j} x={x} y={y} s={1.1} /> : <Person key={j} x={x} y={y} s={1.05} c={CREAM} />; })}
          </g>;
        })}
        {children}
      </svg>
      {title && <Title k={k} band>{title}</Title>}
      {source && <Src>{source}</Src>}
    </AbsoluteFill>
  );
};
export const useProj = (view: View, z = 1) => {
  const v = VIEWS[view];
  return geoConicConformal().rotate([v.rot, 0]).center(v.center).parallels(v.par).scale(v.scale * z).translate([W / 2, H / 2 + 30]);
};

// a year slider along the bottom (2002 -> 2007 -> 2014)
export const YearSlider: React.FC<{ k: number; from: number; to: number; at?: number }> = ({ k, from, to, at = .2 }) => {
  const years = [2002, 2007, 2014], x0 = 460, x1 = 1460, X = (y: number) => x0 + (x1 - x0) * (y - 2002) / 12;
  const y = from + (to - from) * prog(k, at, 1.0);
  return <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, pointerEvents: "none" }}>
    <svg width={W} height={H}>
      <rect x={x0 - 60} y={930} width={x1 - x0 + 120} height={110} rx={30} fill={CREAM} stroke={INK} strokeWidth={6} />
      <line x1={x0} y1={985} x2={x1} y2={985} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      {years.map((yy) => <g key={yy}><circle cx={X(yy)} cy={985} r={12} fill={yy <= y + .01 ? AMBER : CREAM} stroke={INK} strokeWidth={5} />
        <text x={X(yy)} y={958} textAnchor="middle" fontFamily="PH" fontSize={34} fill={INK}>{yy}</text></g>)}
      <circle cx={X(y)} cy={985} r={22} fill={AMBER} stroke={INK} strokeWidth={6} />
    </svg>
  </div>;
};

// ---------- bars (horizontal), values roll and bars grow
export type Bar = { label: string; v: number; c?: string; text?: string };
export const Bars: React.FC<{ k: number; dur: number; title: string; bars: Bar[]; max?: number; source?: string; unit?: (v: number) => string; note?: string; bg?: string }> =
  ({ k, dur, title, bars, max, source, unit = fmt, note, bg = TEAL }) => {
  const M = max ?? Math.max(...bars.map((b) => b.v)), x0 = 560, wMax = 880, top = 300, gap = Math.min(170, 520 / bars.length);
  return <AbsoluteFill style={{ background: bg }}>
    <Title k={k}>{title}</Title>
    {bars.map((b, i) => { const u = prog(k, .35 + i * .35, .9), wv = wMax * b.v / M * u, y = top + i * gap;
      return <div key={i}>
        <div style={{ position: "absolute", left: 80, top: y + 6, width: 450, textAlign: "right" }}><Lab s={48} c={CREAM}>{b.label}</Lab></div>
        <div style={{ position: "absolute", left: x0, top: y, width: Math.max(8, wv), height: 82, background: b.c ?? CREAM, border: `6px solid ${INK}`, borderRadius: 16, boxShadow: "8px 10px 0 rgba(0,0,0,.35)" }} />
        <div style={{ position: "absolute", left: x0 + Math.max(8, wv) + 26, top: y - 6, opacity: prog(k, .6 + i * .35, .3) }}><Big s={76} c={b.c ?? CREAM} sw={7}>{b.text ?? unit(b.v * u)}</Big></div>
      </div>; })}
    {note && <div style={{ position: "absolute", left: 0, right: 0, bottom: 120, textAlign: "center", opacity: prog(k, 1.6, .4) }}><Lab s={64} c={CREAM}>{note}</Lab></div>}
    {source && <Src>{source}</Src>}
  </AbsoluteFill>;
};

// ---------- icon grid: n icons, the first `hi` light up one by one
export const IconGrid: React.FC<{ k: number; dur: number; title: string; n: number; hi: number; cols: number; icon: "person" | "house"; hiColor?: string; label?: string; source?: string; dimHi?: boolean }> =
  ({ k, dur, title, n, hi, cols, icon, hiColor = AMBER, label, source, dimHi }) => {
  const rows = Math.ceil(n / cols), cell = Math.min(1500 / cols, 560 / rows), x0 = (W - cell * cols) / 2, y0 = 250;
  const lit = Math.floor(hi * prog(k, .6, Math.min(2.2, dur * .45)));
  return <AbsoluteFill style={{ background: TEAL }}>
    <Title k={k}>{title}</Title>
    <svg width={W} height={H}>
      {Array.from({ length: n }, (_, i) => { const cx = x0 + (i % cols + .5) * cell, cy = y0 + (Math.floor(i / cols) + .5) * cell, on = i < lit;
        const c = on ? (dimHi ? "#7E8A86" : hiColor) : CREAM, s = cell / 60, pop = on ? 1 + .25 * Math.max(0, 1 - (k - (.6 + (i / hi) * Math.min(2.2, dur * .45))) * 4) : 1;
        return icon === "person" ? <Person key={i} x={cx} y={cy + 6 * s} s={s * 1.5 * pop} c={c} /> :
          <g key={i} transform={`translate(${cx} ${cy}) scale(${s * .9 * pop})`}><path d="M-16 4 L0 -12 L16 4 L16 18 L-16 18 Z" fill={c} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" /></g>; })}
    </svg>
    {label && <div style={{ position: "absolute", left: 0, right: 0, top: y0 + rows * cell + 30, textAlign: "center", opacity: prog(k, 1.2, .4) }}><Lab s={72} c={CREAM}>{label}</Lab></div>}
    {source && <Src>{source}</Src>}
  </AbsoluteFill>;
};

// ---------- two columns "then -> now"
export const ThenNow: React.FC<{ k: number; dur: number; title: string; a: [string, number]; b: [string, number]; unit: (v: number) => string; source?: string; note?: string }> =
  ({ k, dur, title, a, b, unit, source, note }) => {
  const M = Math.max(a[1], b[1]), base = 880, hMax = 520;
  const col = (x: number, lab: string, v: number, d: number, c: string) => { const u = prog(k, d, 1.0), h = hMax * v / M * u;
    return <div><div style={{ position: "absolute", left: x, top: base - h, width: 300, height: h, background: c, border: `6px solid ${INK}`, borderRadius: 18, boxShadow: "8px 10px 0 rgba(0,0,0,.35)" }} />
      <div style={{ position: "absolute", left: x - 100, width: 500, top: base - h - 120, textAlign: "center", opacity: prog(k, d + .3, .3) }}><Big s={86} c={c} sw={7}>{unit(v * u)}</Big></div>
      <div style={{ position: "absolute", left: x - 100, width: 500, top: base + 20, textAlign: "center" }}><Lab s={50} c={CREAM}>{lab}</Lab></div></div>; };
  return <AbsoluteFill style={{ background: TEAL }}>
    <Title k={k}>{title}</Title>
    {col(560, a[0], a[1], .4, CREAM)}{col(1060, b[0], b[1], 1.2, AMBER)}
    <svg width={W} height={H} style={{ position: "absolute" }}><path d={`M 900 ${560} Q 960 ${470} 1030 ${520}`} fill="none" stroke={CREAM} strokeWidth={10} strokeLinecap="round" opacity={prog(k, 1.0, .4)} />
      <polygon points="1040,500 1046,540 1010,528" fill={CREAM} opacity={prog(k, 1.0, .4)} /></svg>
    {note && <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, textAlign: "center", opacity: prog(k, 1.8, .4) }}><Lab s={62} c={CREAM}>{note}</Lab></div>}
    {source && <Src>{source}</Src>}
  </AbsoluteFill>;
};

// ---------- the scoreboard (overlay) and the intro with the two status panels
export const Score: React.FC<{ leave: number; stay: number; flash?: number; label?: string; big?: boolean; top?: number }> = ({ leave, stay, flash = 0, label, big, top }) => {
  const s = big ? 1.6 : 1, pop = 1 + .25 * flash;
  return <div style={{ position: "absolute", left: "50%", top: top ?? (big ? 330 : 28), transform: `translateX(-50%) scale(${s})`, transformOrigin: "50% 0" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "10px 30px", background: CREAM, border: `5px solid ${INK}`, borderRadius: 22, boxShadow: "8px 10px 0 rgba(19,27,26,.55)" }}>
      <Lab s={34}>LEAVE</Lab><div style={{ transform: `scale(${pop})` }}><Big s={60} sw={6}>{leave}</Big></div>
      <Lab s={40}>—</Lab><div style={{ transform: `scale(${pop})` }}><Big s={60} c={SAGE} sw={6}>{stay}</Big></div><Lab s={34}>STAY</Lab>
    </div>
    {label && <div style={{ textAlign: "center", marginTop: 10 }}><Big s={52} c={CREAM} sw={6}>{label}</Big></div>}
  </div>;
};
export const ScoreIntro: React.FC<{ k: number; dur: number }> = ({ k }) => {
  const panel = (x: number, who: string, where: string, pay: string, rent: string, d: number, c: string) => (
    <div style={{ position: "absolute", left: x, top: 520, width: 700, padding: "26px 30px", background: CREAM, border: `6px solid ${INK}`, borderRadius: 26, boxShadow: "12px 14px 0 rgba(0,0,0,.4)",
      opacity: prog(k, d, .3), transform: `translateY(${(1 - prog(k, d, .4)) * 40}px)` }}>
      <Big s={64} c={c} sw={6}>{who}</Big><Lab s={36} style={{ marginBottom: 14 }}>{where}</Lab>
      <div style={{ display: "flex", justifyContent: "space-between" }}><Lab s={40}>Take-home pay</Lab><Lab s={40}><b>{pay}</b></Lab></div>
      <div style={{ display: "flex", justifyContent: "space-between" }}><Lab s={40}>Rent</Lab><Lab s={40}><b>{rent}</b></Lab></div>
    </div>);
  return <AbsoluteFill style={{ background: TEAL }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${back(prog(k, .1, .5))})`, transformOrigin: "50% 20%" }}><Score leave={0} stay={0} big top={110} /></div>
    {panel(180, "ANDREI", "GERMANY AVERAGE", "≈ €3,045 / mo", "≈ €555 (50 m²)", .9, AMBER)}
    {panel(1040, "IOANA", "ROMANIA AVERAGE", "5,717 lei ≈ €1,070", "€0 (she owns it)", 1.3, SAGE)}
    <Src>Eurostat 2025 · INS Sept 2026 · BBSR 2025 · characters are fictional</Src>
  </AbsoluteFill>;
};

// ---------- a full-frame title (round names, "dor")
export const BigTitle: React.FC<{ k: number; dur: number; top: string; main: string; sub?: string; bg?: string; c?: string }> = ({ k, top, main, sub, bg = TEALD, c = AMBER }) =>
  <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
    <div style={{ opacity: prog(k, .1, .4) }}><Lab s={56} c={CREAM}>{top}</Lab></div>
    <div style={{ transform: `scale(${back(prog(k, .25, .5))})` }}><Big s={170} c={c}>{main}</Big></div>
    {sub && <div style={{ opacity: prog(k, 1.0, .5), marginTop: 18 }}><Lab s={50} c={CREAM}>{sub}</Lab></div>}
  </AbsoluteFill>;

// ---------- the closing globe: spins and almost stops on Hungary
export const GlobeStop: React.FC<{ k: number; dur: number; lon: number; lat: number; id: string }> = ({ k, dur, lon, lat, id }) => {
  const world = useWorld(); if (!world) return null;
  const u = prog(k, 0, dur * .8), L = lon - 520 * (1 - u) ** 2, R = 380 + 140 * u;
  const proj = geoOrthographic().scale(R).translate([W / 2, H / 2 + 30]).rotate([-L, -lat + 18 * (1 - u)]).clipAngle(90), path = geoPath(proj);
  const near = u > .85, blink = near && Math.floor(k * 4) % 2 === 0;
  return <AbsoluteFill style={{ background: TEALD }}>
    <svg width={W} height={H}>
      <path d={path({ type: "Sphere" } as any) ?? ""} fill={TEAL} stroke={INK} strokeWidth={8} />
      <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="#2F5A52" strokeWidth={1.4} opacity={.6} />
      {world.features.map((f: any) => { const d = path(f); return d ? <path key={f.id + f.properties?.name} d={d} fill={f.id === id && near ? (blink ? AMBER : "#F3D49A") : f.id === "642" ? "#E3C58F" : "#C9BE9F"} stroke={INK} strokeWidth={1.3} /> : null; })}
    </svg>
  </AbsoluteFill>;
};

// ---------- the ending: the wheel stops on Hungary, then the camera flies down into Hungary (Budapest pinned)
export const HungaryEnd: React.FC<{ k: number }> = ({ k }) => {
  const world = useWorld(); if (!world) return null;
  const lon = 19.4, lat = 47.1, S1 = 4.4, Z0 = 5.0, Z1 = 8.2;
  const u = prog(k, 0, S1), L = lon - 520 * (1 - u) ** 2;
  const zu = interpolate(k, [Z0, Z1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const R = Math.exp(Math.log(520) + (Math.log(9000) - Math.log(520)) * zu) * (1 + .01 * Math.max(0, k - Z1));
  const proj = geoOrthographic().scale(R).translate([W / 2, H / 2 + 30]).rotate([-L, -lat + 18 * (1 - u)]).clipAngle(90), path = geoPath(proj);
  const stopped = k > S1, blink = stopped && k < Z0 && Math.floor(k * 5) % 2 === 0;
  const bp = proj([19.04, 47.5]) as [number, number], pin = prog(k, Z1 - .3, .4), card = k - (Z1 - .1);
  return <AbsoluteFill style={{ background: TEALD }}>
    <svg width={W} height={H}>
      <path d={path({ type: "Sphere" } as any) ?? ""} fill={zu > .6 ? SEA : TEAL} stroke={INK} strokeWidth={8} />
      <path d={path(geoGraticule10()) ?? ""} fill="none" stroke={zu > .6 ? "#B9CBC7" : "#2F5A52"} strokeWidth={1.4} opacity={.6} />
      {world.features.map((f: any) => { const d = path(f); if (!d) return null;
        const fill = f.id === "348" ? (stopped ? (blink ? "#F3D49A" : AMBER) : "#C9BE9F") : f.id === "642" ? "#E3C58F" : zu > .6 ? CREAM : "#C9BE9F";
        return <path key={f.id + f.properties?.name} d={d} fill={fill} stroke={INK} strokeWidth={f.id === "348" ? 2 + 4 * zu : 1.3 + 1.5 * zu} />; })}
      {pin > 0 && <g transform={`translate(${bp[0]} ${bp[1]}) scale(${back(pin)})`}><circle r={16} fill={BRICK} stroke={INK} strokeWidth={5} /><circle r={5} fill={CREAM} /></g>}
      {pin > 0 && <text x={bp[0] + 30} y={bp[1] + 12} fontFamily="PH" fontSize={44} fill={INK} opacity={pin}>Budapest</text>}
    </svg>
    <CardBox k={card} dur={99} x={1240} y={120} w={560}><Lab s={48}>NEXT</Lab><Big s={118}>HUNGARY</Big></CardBox>
  </AbsoluteFill>;
};
