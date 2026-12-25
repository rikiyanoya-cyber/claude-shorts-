// Code-made graphics for the long-form "Your Life as a Samurai" (1920x1080, 30 fps).
// Owner 2026-12-25: not everything is a generated picture. Code draws maps, money, numbers, lettering and documents;
// pictures are kept for people acting. Every number is from the research notes (samurai-longform-research*.md).
import React from "react";
import { AbsoluteFill, staticFile, delayRender, continueRender } from "remotion";
import { geoMercator, geoPath, geoContains } from "d3-geo";
import FACES from "./samurai_faces.json";
import { W, H, INK, CREAM, AMBER, TEAL, TEALD, SAGE, BRICK, prog, back, fmt, Lab, Big, Coin } from "./rolongGraphics";

export const PAPER = "#F1E6CB", PAPER2 = "#E3D3AE", INDIGO = "#2C4A5E", SEAL = "#B23A2A";
const rnd = (i: number, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (x: number) => Math.max(0, Math.min(1, x));

// ---------- loading: fonts (Luckiest Guy, Patrick Hand, Yuji Syuku brush) and the map of Japan
let JP: any = null;
export const useSamuraiAssets = () => {
  const [ok, setOk] = React.useState(!!JP); const [h] = React.useState(() => delayRender("samurai assets"));
  React.useEffect(() => {
    const f = (n: string, u: string, d: any = {}) => new FontFace(n, `url(${staticFile(u)})`, d).load().then((x) => document.fonts.add(x));
    Promise.all([f("LG", "rolong/LuckiestGuy.woff2"), f("PH", "rolong/PatrickHand.woff2"),
      ...(FACES as string[][]).map(([u, r]) => f("YS", "samurailong/" + u, { unicodeRange: r })),
      fetch(staticFile("samurailong/japan.json")).then((r) => r.json()).then((d) => { JP = prepJapan(d); })])
      .then(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok;
};
export const K: React.FC<{ s: number; c?: string; v?: boolean; children: React.ReactNode; style?: React.CSSProperties }> = ({ s, c = INK, v, children, style }) =>
  <div style={{ fontFamily: "YS", fontSize: s, color: c, lineHeight: 1.1, writingMode: v ? "vertical-rl" : undefined, ...style }}>{children}</div>;
const At: React.FC<{ x: number; y: number; w?: number; r?: number; o?: number; sc?: number; children: React.ReactNode; al?: "left" | "center" | "right" }> = ({ x, y, w, r = 0, o = 1, sc = 1, children, al = "center" }) =>
  <div style={{ position: "absolute", left: w && al === "center" ? x - w / 2 : x, top: y, width: w, textAlign: al, opacity: o, transform: `rotate(${r}deg) scale(${sc})` }}>{children}</div>;

// ---------- washi paper with fibres, and a soft edge
export const Paper: React.FC<{ children?: React.ReactNode; dark?: boolean }> = ({ children, dark }) =>
  <AbsoluteFill style={{ background: dark ? `radial-gradient(circle at 50% 42%, #2B5049, ${TEALD})` : `radial-gradient(circle at 50% 42%, #F6EDD6, ${PAPER} 55%, ${PAPER2})` }}>
    <svg width={W} height={H} style={{ position: "absolute" }}>{Array.from({ length: 150 }, (_, i) => { const x = rnd(i) * W, y = rnd(i, 2) * H, a = rnd(i, 3) * 6.28, l = 18 + rnd(i, 4) * 60;
      return <path key={i} d={`M${x} ${y} q${Math.cos(a) * l * .5 + 9} ${Math.sin(a) * l * .5 - 7} ${Math.cos(a) * l} ${Math.sin(a) * l}`} stroke={dark ? CREAM : "#8A6F3E"} strokeWidth={1.6} fill="none" opacity={dark ? .06 : .16} />; })}</svg>
    {children}
  </AbsoluteFill>;
export const Head: React.FC<{ k: number; children: React.ReactNode; s?: number }> = ({ k, children, s = 84 }) =>
  <At x={W / 2} y={58} w={1800} o={prog(k, .05, .3)}><Big s={s} c={AMBER} sw={11}>{children}</Big></At>;
// a red seal stamped at time a
export const Seal: React.FC<{ k: number; a: number; x: number; y: number; t: string; s?: number; r?: number; jp?: boolean; bg?: string }> = ({ k, a, x, y, t, s = 90, r = -10, jp, bg = "rgba(178,58,42,.07)" }) => {
  const u = clamp((k - a) / .16); if (k < a) return null;
  return <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${r}deg) scale(${2.1 - 1.1 * u})`, opacity: u * .94, border: `${s * .1}px solid ${SEAL}`, borderRadius: jp ? "50%" : s * .16,
    padding: jp ? s * .22 : `${s * .1}px ${s * .28}px`, color: SEAL, fontFamily: jp ? "YS" : "LG", fontSize: s, lineHeight: 1, whiteSpace: "nowrap", background: bg }}>{t}</div>;
};

// ---------- little figures in the series look: white round head, no nose, one pale-golden crescent strand on the hero
export const Mini: React.FC<{ x: number; y: number; s?: number; c?: string; hero?: boolean; face?: "ok" | "sick" | "flat" | "ill"; walk?: number; hat?: boolean; swords?: boolean; o?: number }> =
  ({ x, y, s = 1, c = INDIGO, hero, face = "ok", walk = 0, hat, swords = true, o = 1 }) => {
  const st = Math.sin(walk * 9) * 5, bob = Math.abs(Math.cos(walk * 9)) * 2.4, hc = face === "ill" ? "#C9D8C4" : "#FBFBF7";
  return <g transform={`translate(${x} ${y - bob * s}) scale(${s})`} opacity={o} stroke={INK} strokeLinejoin="round" strokeLinecap="round">
    <path d={`M-6 30 L${-6 + st} 43 M6 30 L${6 - st} 43`} strokeWidth={6} />
    {swords && <><path d="M-36 30 L10 17 M-29 35 L8 23" strokeWidth={5.4} /><path d="M10 17 L23 13 M8 23 L18 20" strokeWidth={5} stroke="#B9822F" /></>}
    <path d="M-12 1 Q-20 16 -17 33 L17 33 Q20 16 12 1 Z" fill={c} strokeWidth={3.4} /><path d="M-6 1 L3 14 L8 1" fill={CREAM} strokeWidth={2.4} /><path d="M-17 20 L17 20" strokeWidth={5} />{swords && <><path d="M12 19 L24 14.5 M10 24 L19 21.5" strokeWidth={6} /><path d="M13 18.6 L23 15" strokeWidth={2.4} stroke="#D9A24A" /></>}<path d="M-13 7 L-17 19 M13 7 L15 17" strokeWidth={5} />
    <circle cy={-16} r={19} fill={hc} strokeWidth={3.4} />
    <g fill="#fff" strokeWidth={2.2}><circle cx={-7} cy={-17} r={5.6} /><circle cx={7} cy={-17} r={5.6} /></g>
    <g fill={INK} stroke="none"><circle cx={-6} cy={-16.5} r={2} /><circle cx={8} cy={-16.5} r={2} /></g>
    <path d={face === "sick" ? "M-5 -4 Q0 -9 5 -4" : face === "flat" ? "M-4 -6 L4 -6" : "M-5 -7 Q0 -3 5 -7"} fill="none" strokeWidth={2.4} />
    {hero && <path d="M1 -34 Q-9 -43 0 -50 Q-2 -41 5 -35 Z" fill="#F0D48A" strokeWidth={1.8} />}
    {hat && <path d="M-27 -25 Q0 -49 27 -25 Z" fill="#D9BC78" strokeWidth={3.2} />}
  </g>;
};
// a straw rice bale
export const Bale: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) =>
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth={4} opacity={o}><path d="M-52 -28 L52 -28 Q66 0 52 28 L-52 28 Q-66 0 -52 -28 Z" fill="#DDBB6E" strokeLinejoin="round" />
    <ellipse cx={52} rx={13} ry={28} fill="#F0DDA6" />{[-34, -8, 18].map((q) => <path key={q} d={`M${q} -28 Q${q + 9} 0 ${q} 28`} fill="none" stroke="#8D6A2C" strokeWidth={5} />)}</g>;
const Koban: React.FC<{ x: number; y: number; s?: number; o?: number; c?: string; l?: string }> = ({ x, y, s = 1, o = 1, c = AMBER, l = "#B47A24" }) =>
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><ellipse rx={34} ry={56} fill={c} stroke={INK} strokeWidth={5} /><path d="M-18 -26 L18 -26 M-20 -8 L20 -8 M-20 10 L20 10 M-18 28 L18 28" stroke={l} strokeWidth={4} /></g>;

// ---------- Japan: four main islands, projected once; about 260 lords scattered over the prefectures (positions are schematic)
type Japan = { land: string; edges: string; ezo: string; kaga: string; dots: [number, number][]; p: (c: [number, number]) => [number, number] };
const prepJapan = (d: any): Japan => {
  const nm = (f: any) => f.properties.name, main = d.features.filter((f: any) => !["Okinawa"].includes(nm(f)));
  const hon = { type: "FeatureCollection", features: main.filter((f: any) => !nm(f).startsWith("Hokkaid")) } as any;
  // drop far islets so that the map fits the main islands
  hon.features = hon.features.map((f: any) => ({ ...f, geometry: f.geometry.type === "Polygon" ? f.geometry : { ...f.geometry, coordinates: f.geometry.coordinates.filter((p: any) => p[0][0][1] > 30.9 && p[0][0][0] < 142.3 && p[0][0][0] > 129 && !(p[0][0][1] < 34.62 && p[0][0][0] > 138.9)) } }));
  const pr = geoMercator().rotate([0, 0, 0]).fitExtent([[430, 40], [1560, 930]], { type: "FeatureCollection", features: hon.features } as any), path = geoPath(pr);
  const dots: [number, number][] = [];
  hon.features.forEach((f: any, i: number) => { const b = path.bounds(f), n = 5 + Math.round(rnd(i, 9) * 1.6); let c = 0;
    for (let j = 0; c < n && j < 400; j++) { const q: [number, number] = [b[0][0] + rnd(i * 50 + j, 5) * (b[1][0] - b[0][0]), b[0][1] + rnd(i * 50 + j, 6) * (b[1][1] - b[0][1])];
      if (dots.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 12) && geoContains(f, pr.invert!(q) as any)) { dots.push(q); c++; } } });
  return { land: path(hon) ?? "", edges: path(hon) ?? "", ezo: main.filter((f: any) => nm(f).startsWith("Hokkaid")).map((f: any) => path(f)).join(""), kaga: hon.features.filter((f: any) => nm(f) === "Ishikawa").map((f: any) => path(f)).join(""), dots, p: (c) => pr(c) as [number, number] };
};
export const JapanMap: React.FC<{ z?: number; at?: [number, number]; children?: React.ReactNode }> = ({ z = 1, at = [960, 590], children }) => {
  if (!JP) return null; const j = JP as Japan;
  return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #A9BFBA, #86A19C)" }}>
    <svg width={W} height={H}><g opacity={.3} stroke={CREAM} strokeWidth={4} fill="none">{Array.from({ length: 34 }, (_, i) => { const x = rnd(i, 21) * W, y = rnd(i, 22) * H; return <path key={i} d={`M${x} ${y} q14 -13 28 0 q14 -13 28 0`} />; })}</g>
      <g transform={`translate(${W / 2} ${H / 2 + 50}) scale(${z}) translate(${-(960 + (at[0] - 960) * clamp((z - 1) / 1.2))} ${-(590 + (at[1] - 590) * clamp((z - 1) / 1.2))})`}>
        <path d={j.land} transform="translate(9 11)" fill={INK} opacity={.35} /><path d={j.ezo} fill="#C9C6AE" stroke={INK} strokeWidth={3 / z} />
        <path d={j.land} fill={PAPER} stroke={INK} strokeWidth={7 / z} strokeLinejoin="round" /><path d={j.land} fill={PAPER} stroke="#C9B88F" strokeWidth={1.6 / z} />
        {children}</g></svg>
  </AbsoluteFill>;
};

// 017-018: one shogun, about 260 lords, then into the one your father serves
export const Lords: React.FC<{ k: number; cut?: number }> = ({ k, cut = 5.9 }) => {
  if (!JP) return null; const j = JP as Japan, edo = j.p([139.75, 35.68]), home = j.p([133.6, 34.85]) as [number, number], n = Math.floor(j.dots.length * prog(k, 1.7, 2.6)), u = prog(k, cut, 1.0);
  return <><JapanMap z={1 + 2.4 * u} at={home}>
    {j.dots.slice(0, n).map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={7 / (1 + u)} fill={BRICK} stroke={INK} strokeWidth={2} opacity={1 - .45 * u} />)}
    <g transform={`translate(${edo[0]} ${edo[1]}) scale(${back(prog(k, .3, .4)) || 0})`}><circle r={24} fill={AMBER} stroke={INK} strokeWidth={6} /><path d="M-11 6 L-11 -7 L-5 0 L0 -11 L5 0 L11 -7 L11 6 Z" fill={INK} /></g>
    {u > 0 && <><circle cx={home[0]} cy={home[1]} r={12 * back(u)} fill={AMBER} stroke={INK} strokeWidth={3} /><g opacity={prog(k, cut + .6, .3)}><Mini x={home[0]} y={home[1] - 42} s={1.05} c={SAGE} face="flat" /></g></>}
  </JapanMap>
    {u < .5 && <><At x={150} y={170} al="left" o={prog(k, .5, .3)}><Big s={92} sw={10}>1 SHOGUN</Big></At>
      <At x={150} y={290} al="left" o={prog(k, 1.8, .3)}><Big s={92} c={CREAM} sw={10}>≈{fmt(260 * prog(k, 1.8, 2.5))} LORDS</Big></At></>}
    {u > .5 && <At x={W / 2} y={110} w={1500} o={prog(k, cut + .7, .3)}><Big s={92} sw={10}>YOUR FATHER'S BOSS</Big></At>}
  </>;
};

// 019-020: the line inside a domain (Nakatsu: about 1 in 4 above it; 3-5 men crossed in 250 years)
export const TheLine: React.FC<{ k: number; cut?: number }> = ({ k, cut = 6.2 }) => {
  const y = 455, u = prog(k, .4, .7), up = 6, lo = 18, cr = prog(k, cut + 4.4, 1.3), yr = Math.round(250 * prog(k, cut + 2.6, 2.2));
  return <Paper><svg width={W} height={H} style={{ position: "absolute" }}>
    {Array.from({ length: up }, (_, i) => <Mini key={i} x={650 + i * 175} y={y - 92} s={1.9} c={BRICK} o={prog(k, 1.6 + i * .06, .25)} />)}
    {Array.from({ length: lo }, (_, i) => { const m = i === 4; const q = m ? cr : 0; return <Mini key={i} x={650 + (i % 9) * 110} y={y + 105 + Math.floor(i / 9) * 160 - q * 190 - Math.sin(q * 3.14) * 30} walk={m && cr > 0 && cr < 1 ? k : 0} s={1.7} hero={i === 13} c={i === 13 ? TEAL : INDIGO} face={i === 13 ? "sick" : "flat"} o={prog(k, 2.7 + i * .04, .25)} />; })}
    <path d={`M80 ${y + 6} Q 700 ${y - 16} ${80 + 1760 * u} ${y + 4}`} stroke={INK} strokeWidth={24} strokeLinecap="round" fill="none" opacity={u > 0 ? 1 : 0} />
  </svg>
    <Head k={k} s={76}>THE LINE</Head>
    <At x={90} y={y - 238} al="left" o={prog(k, 1.6, .3)}><K s={140}>上士</K><Lab s={52}>upper samurai</Lab></At>
    <At x={90} y={y + 60} al="left" o={prog(k, 2.7, .3)}><K s={140}>下士</K><Lab s={52}>lower samurai</Lab></At>
    {k > cut + .3 && <><At x={1615} y={y - 185} al="left" o={prog(k, cut + .3, .3)}><Lab s={64}>about</Lab><Big s={86} c={CREAM}>1 IN 4</Big></At>
      <At x={1615} y={y + 90} al="left" o={prog(k, cut + .9, .3)}><Lab s={64}>about</Lab><Big s={86} c={CREAM}>3 IN 4</Big></At></>}
    {k > cut + 2.5 && <At x={W / 2} y={842} w={1700} o={prog(k, cut + 2.5, .3)}><Big s={74} sw={9} c={AMBER}>{yr} YEARS: {cr > .2 ? "3–5 MEN GOT ACROSS" : "…"}</Big></At>}
  </Paper>;
};

// 044-045: the real 1840 bill (Chounsai Tsunatoshi): 2 ryo + 2 ryo 1 bu + 1 bu 2 shu + 3 bu 2 shu = 5 ryo 2 bu
export const SwordBill: React.FC<{ k: number; cut?: number }> = ({ k, cut = 5.6 }) => {
  const rows: [string, string, string][] = [["刀身", "the blade", "2 ryo"], ["彫物", "carving on it", "2 ryo 1 bu"], ["梵字", "Sanskrit letters", "1 bu 2 shu"], ["研・鞘", "polish, scabbard", "3 bu 2 shu"]];
  const s = prog(k, cut, .6);
  return <Paper dark><div style={{ position: "absolute", left: 210 - 60 * s, top: 60, width: 950, height: 890, background: PAPER, border: `6px solid ${INK}`, boxShadow: "16px 18px 0 rgba(0,0,0,.4)", transform: `rotate(-1.6deg) translateY(${(1 - prog(k, 0, .4)) * 900}px)` }}>
    <svg width={950} height={150} style={{ position: "absolute", top: 22 }}><path d="M205 98 Q450 52 700 62 L730 73 Q450 76 208 116 Z" fill="#D9DEDC" stroke={INK} strokeWidth={5} strokeLinejoin="round" /><path d="M205 90 L140 102 L144 122 L209 118 Z" fill="#8C8F8B" stroke={INK} strokeWidth={5} /></svg>
    <div style={{ position: "absolute", top: 158, left: 54, right: 54 }}>
      {rows.map(([a, b, c], i) => { const o = prog(k, .5 + i * .6, .25); return <div key={i} style={{ display: "flex", alignItems: "center", height: 116, borderBottom: `4px dashed #A88F5C`, opacity: o, transform: `translateX(${(1 - o) * -30}px)` }}>
        <K s={70} style={{ width: 235 }}>{a}</K><Lab s={56} style={{ flex: 1 }}>{b}</Lab><Lab s={64}>{c}</Lab></div>; })}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 30, opacity: prog(k, 3.1, .25) }}><K s={86}>合計</K><Big s={104} sw={10}>5½ RYO</Big></div></div>
  </div>
    <Seal k={k} a={3.7} x={890 - 60 * s} y={870} t="済" s={96} jp />
    {s < .3 && k > 1.4 && <At x={1545} y={330} w={640} o={prog(k, 1.4, .3) * (1 - s * 3)}><Lab s={66} c={CREAM}>One short sword,</Lab><Lab s={66} c={CREAM}>Edo, 1840.</Lab><div style={{ height: 30 }} /><Lab s={66} c={AMBER}>The decoration cost</Lab><Lab s={66} c={AMBER}>more than the blade.</Lab></At>}
    {s > .3 && <><svg width={W} height={H} style={{ position: "absolute" }}>{[0, 1, 2].map((i) => <Koban key={i} x={1370 + i * 125} y={410} s={1.35 * back(prog(k, cut + .5 + i * .22, .3))} />)}
      {[0, 1, 2].map((i) => <g key={"g" + i} opacity={prog(k, cut + 2.1, .3)}><ellipse cx={1370 + (i % 3) * 125} cy={620} rx={i === 2 ? 23 : 46} ry={76} fill="none" stroke={CREAM} strokeWidth={5} strokeDasharray="12 10" /></g>)}</svg>
      <At x={1495} y={150} w={760} o={prog(k, cut + .4, .3)}><Lab s={62} c={CREAM}>lowest samurai pay, one year</Lab><Big s={86}>3 RYO + RICE</Big></At>
      <At x={1495} y={740} w={700} o={prog(k, cut + 2.1, .3)}><Lab s={66} c={CREAM}>still missing: 2½ ryo</Lab></At></>}
  </Paper>;
};

// 050: how often the eldest son took over, five domains, 18th century (Tsubouchi 2001)
export const Eldest: React.FC<{ k: number }> = ({ k }) => {
  const d: [string, string, number][] = [["秋田", "Akita", 52.9], ["会津", "Aizu", 54.8], ["加賀", "Kaga", 52.9], ["萩", "Hagi", 50.8], ["佐賀", "Saga", 47.7]];
  return <Paper><Head k={k}>THE ELDEST SON TOOK OVER</Head>
    <svg width={W} height={H} style={{ position: "absolute" }}>{d.map((r, i) => { const x = 330 + i * 315, u = prog(k, .4 + i * .22, .8), h = 470, y0 = 790, f = h * r[2] / 100 * u;
      return <g key={i} opacity={prog(k, .2 + i * .12, .25)}><path d={`M${x - 120} ${y0 - h} L${x} ${y0 - h - 78} L${x + 120} ${y0 - h} Z`} fill="#51615F" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <rect x={x - 96} y={y0 - h} width={192} height={h} fill="#FBF6E6" stroke={INK} strokeWidth={7} /><rect x={x - 92} y={y0 - f} width={184} height={f} fill={AMBER} />
        <rect x={x - 96} y={y0 - h} width={192} height={h} fill="none" stroke={INK} strokeWidth={7} /></g>; })}
      <path d="M190 555 L1730 555" stroke={SEAL} strokeWidth={7} strokeDasharray="22 16" opacity={prog(k, 2.0, .3)} /></svg>
    {d.map((r, i) => <React.Fragment key={i}><At x={330 + i * 315} y={598} w={300} o={prog(k, .7 + i * .22, .3)}><Big s={74} c={CREAM} sw={9}>{Math.round(r[2])}%</Big></At>
      <At x={330 + i * 315} y={804} w={300} o={prog(k, .2 + i * .12, .25)}><K s={74}>{r[0]}</K><Lab s={48}>{r[1]}</Lab></At></React.Fragment>)}
    <At x={1745} y={522} al="left" o={prog(k, 2.0, .3)}><Lab s={58} c={SEAL}>half</Lab></At>
  </Paper>;
};

// 053: the merger
export const Merger: React.FC<{ k: number }> = ({ k }) => {
  const b = prog(k, 3.7, .35), p = Math.max(0, k - 4.1), card = (x: number, t: string, o: number, ch: React.ReactNode, s = 1) => <div style={{ position: "absolute", left: x, top: 300, width: 470, height: 520, background: "#FBF6E6", border: `7px solid ${INK}`, borderRadius: 24, boxShadow: "12px 14px 0 rgba(19,27,26,.45)", textAlign: "center", paddingTop: 34, opacity: Math.min(1, o * 2), transform: `scale(${back(o) * s})` }}><Big s={62} c={CREAM} sw={9}>{t}</Big>{ch}</div>;
  const li = (ok: boolean, t: string, a: number) => <div style={{ opacity: prog(k, a, .25), display: "flex", alignItems: "center", gap: 22, padding: "13px 0 0 52px" }}><svg width={54} height={54} viewBox="0 0 54 54"><path d={ok ? "M8 28 L22 42 L46 12" : "M10 10 L44 44 M44 10 L10 44"} stroke={ok ? "#3F7A5E" : SEAL} strokeWidth={10} fill="none" strokeLinecap="round" /></svg><Lab s={68}>{t}</Lab></div>;
  const ecg = "M20 90 L110 90 L132 60 L152 118 L182 14 L212 146 L238 90 L410 90";
  return <Paper><Head k={k}>THE MERGER</Head>
    {card(190, "THEIR HOUSE", prog(k, .15, .35), <div style={{ marginTop: 40 }}>{li(true, "a name", .6)}{li(true, "a salary", 1.2)}{li(false, "an heir", 2.2)}</div>)}
    {card(740, "YOU", prog(k, 3.2, .35), <><svg width={430} height={170} style={{ marginTop: 80 }}><path d={ecg} fill="none" stroke={SEAL} strokeWidth={11} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(p / .8)} /></svg><div style={{ opacity: b }}><Lab s={68}>a pulse</Lab></div></>)}
    {card(1290, "DEAL", prog(k, 4.9, .3), <div style={{ marginTop: 26 }}><svg width={420} height={330}><Mini x={210} y={185} s={3.3} hero c={BRICK} /></svg></div>)}
    <At x={700} y={480} w={100} o={prog(k, 3.1, .2)}><Big s={130} c={CREAM}>+</Big></At><At x={1250} y={480} w={100} o={prog(k, 4.8, .2)}><Big s={130} c={CREAM}>=</Big></At>
    <Seal k={k} a={5.5} x={1590} y={790} t="APPROVED" s={62} />
  </Paper>;
};

// 067-068: the Inoyama debt, 1842: about twice a year's income, mostly 18%; interest took about a third
export const Debt: React.FC<{ k: number; cut?: number }> = ({ k, cut = 6.3 }) => {
  const bite = prog(k, cut + .7, 1.1), a2 = k >= cut; const pos = Array.from({ length: 12 }, (_, i) => [610 + (i % 4) * 235, 410 + Math.floor(i / 4) * 145]);
  if (a2) return <Paper><Head k={k - cut}>WHERE THE RICE WENT</Head><svg width={W} height={H} style={{ position: "absolute" }}>
    {pos.map(([x, y], i) => { const g = i % 4 === 3 || i === 2 ? clamp(bite * 1.8 - (i / 15)) : 0; return <Bale key={i} x={x + g * 560} y={y - g * 60} s={1.6 * (1 - .35 * g)} o={1 - clamp(g * 1.6 - .55)} />; })}
    <Mini x={330} y={630} s={5} hero face={bite > .5 ? "sick" : "flat"} c={TEAL} /></svg>
    <At x={1630} y={400} w={560} o={prog(k, cut + 1.0, .3)}><Big s={190} c={AMBER}>1/3</Big><Lab s={70}>gone to interest</Lab></At></Paper>;
  const r = prog(k, 1.4, 1.5), n = Math.round(24 * r);
  return <Paper><Head k={k}>THE INOYAMA BOOKS, 1842</Head><svg width={W} height={H} style={{ position: "absolute" }}>
    {Array.from({ length: 12 }, (_, i) => <Koban key={i} x={560 + (i % 12) * 92} y={350} s={1.12 * back(prog(k, .3 + i * .05, .25))} />)}
    {Array.from({ length: n }, (_, i) => <g key={i}><Koban c="#B9553F" l="#7E3022" x={560 + (i % 12) * 92} y={595 + Math.floor(i / 12) * 142} s={1.12} /></g>)}</svg>
    <At x={90} y={305} al="left" o={prog(k, .2, .3)}><Lab s={74}>one year's</Lab><Lab s={74}>income</Lab></At><At x={90} y={600} al="left" o={prog(k, 1.3, .3)}><Lab s={74} c={SEAL}>what they</Lab><Lab s={74} c={SEAL}>owed</Lab></At>
    <Seal k={k} a={4.2} x={1560} y={850} t="18% A YEAR" s={86} r={-7} /></Paper>;
};

// 069: 88 lots sold
const KN = "〇一二三四五六七八九", lot = (n: number) => (n > 9 ? (n >= 20 ? KN[Math.floor(n / 10)] : "") + "十" : "") + (n % 10 ? KN[n % 10] : "");
export const Sold: React.FC<{ k: number }> = ({ k }) => {
  const n = Math.round(88 * prog(k, .4, 4.2));
  return <Paper><At x={W / 2} y={36} w={1700}><Big s={104} sw={11}>{n} THINGS SOLD</Big></At>
    {Array.from({ length: 88 }, (_, i) => { const x = 120 + (i % 16) * 112, y = 190 + Math.floor(i / 16) * 126, on = i < n, big = [["刀", 21], ["鎧", 40], ["婚礼", 58]].find((q) => q[1] === i);
      return <div key={i} style={{ position: "absolute", left: x - 48, top: y, width: 96, height: 108, background: big ? AMBER : on ? "#D3C6A3" : "#FBF6E6", border: `5px solid ${INK}`, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", opacity: on && !big ? .7 : 1 }}>
        <K s={big ? ((big[0] as string).length > 1 ? 42 : 66) : [50, 42, 31][lot(i + 1).length - 1]} v={!big}>{big ? big[0] : lot(i + 1)}</K>{on && <svg width={96} height={108} style={{ position: "absolute" }}><path d="M12 14 L84 94" stroke={SEAL} strokeWidth={9} strokeLinecap="round" /></svg>}</div>; })}
    {([["a sword", 1.7], ["armour", 2.5], ["the wife's wedding kimono", 3.4]] as [string, number][]).map(([t, a], i) => <Seal key={i} k={k} a={a} x={[420, 1330, 1240][i]} y={[430, 425, 838][i]} t={t.toUpperCase()} s={70} bg="#FBF1DC" r={[-6, 4, -4][i]} />)}
  </Paper>;
};

// 084: the walk to Edo
export const Walk: React.FC<{ k: number; d: number }> = ({ k, d }) => {
  if (!JP) return null; const j = JP as Japan, pts = [[133.6, 34.85], [135.0, 34.8], [135.75, 34.98], [136.9, 35.15], [138.4, 34.98], [139.1, 35.25], [139.75, 35.68]].map((c) => j.p(c as [number, number]));
  const at = (u: number): [number, number] => { u = clamp(u) * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(u)), f = u - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
  const lead = .08 + 1.05 * clamp((k - .2) / (d - .6)), N = 9;
  return <><JapanMap z={2.1} at={[(pts[0][0] + pts[6][0]) / 2, (pts[0][1] + pts[6][1]) / 2]}>
    <path d={"M" + pts.map((p) => p.join(" ")).join("L")} fill="none" stroke={BRICK} strokeWidth={5} strokeDasharray="3 11" strokeLinecap="round" />
    <circle cx={pts[6][0]} cy={pts[6][1]} r={13} fill={AMBER} stroke={INK} strokeWidth={4} /><circle cx={pts[0][0]} cy={pts[0][1]} r={9} fill={CREAM} stroke={INK} strokeWidth={4} />
    {Array.from({ length: N }, (_, i) => { const u = lead - i * .045; if (u < 0) return null; const p = at(u), end = u > 1;
      return end ? null : i === 2 ? <g key={i} transform={`translate(${p[0]} ${p[1] - 21})`}><path d="M-25 -13 L25 -13" stroke={INK} strokeWidth={4} /><rect x={-13} y={-13} width={26} height={24} rx={3} fill={BRICK} stroke={INK} strokeWidth={2.6} /><rect x={-7} y={-8} width={14} height={11} fill={CREAM} stroke={INK} strokeWidth={1.8} /></g>
        : <Mini key={i} x={p[0]} y={p[1] - 21} s={.56} hat={i !== N - 1} hero={i === N - 1} c={i === N - 1 ? TEAL : INDIGO} face="flat" walk={k + i * .37} />; })}
  </JapanMap><At x={W / 2} y={70} w={1600} o={prog(k, .1, .3)}><Big s={96} sw={11}>BUSINESS TRIP (ON FOOT)</Big></At>
    <At x={1590} y={350} al="left" o={prog(k, .3, .3)}><K s={110} c={INK}>江戸</K><Lab s={56}>Edo</Lab></At></>;
};

// 086: Sakai Banshiro, 1860: 47 days at work in half a year, none in July (which days is not claimed: only the count)
export const Diary: React.FC<{ k: number }> = ({ k }) => {
  const n = Math.round(47 * prog(k, 2.3, 3.0)), j = prog(k, 6.4, .35);
  return <Paper dark><div style={{ position: "absolute", left: 130, top: 70, width: 1660, height: 850, background: `linear-gradient(90deg, #FBF6E6, #F3E8CC 48%, #CDBB90 50%, #F3E8CC 52%, #FBF6E6)`, border: `7px solid ${INK}`, borderRadius: 14, boxShadow: "16px 20px 0 rgba(0,0,0,.4)", transform: `scale(${.9 + .1 * back(prog(k, 0, .4))})` }}>
    <At x={60} y={34} al="left" o={prog(k, .3, .3)}><Lab s={66}>Diary, Edo, 1860</Lab></At><At x={60} y={112} al="left" o={prog(k, 2.0, .3)}><Lab s={54} c="#7A6334">days at work, half a year</Lab></At>
    {Array.from({ length: n }, (_, i) => <div key={i} style={{ position: "absolute", left: 66 + (i % 8) * 88, top: 205 + Math.floor(i / 8) * 86, width: 66, height: 66, borderRadius: "50%", border: `6px solid ${SEAL}`, color: SEAL, fontFamily: "YS", fontSize: 42, display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${(rnd(i, 7) - .5) * 26}deg)` }}>出</div>)}
    <At x={600} y={735} al="left" o={prog(k, 2.3, .3)}><Big s={104} sw={10}>{n}</Big></At>
    <div style={{ opacity: j }}><At x={1245} y={34} w={600}><K s={120}>七月</K><Lab s={62}>the 7th month</Lab></At>
      <svg width={620} height={420} style={{ position: "absolute", left: 935, top: 265 }}>{Array.from({ length: 30 }, (_, i) => <rect key={i} x={12 + (i % 7) * 85} y={8 + Math.floor(i / 7) * 82} width={70} height={66} rx={8} fill="none" stroke="#B9A574" strokeWidth={4} />)}</svg></div>
    <div style={{ position: "absolute", left: 1245, top: 700, transform: `translateX(-50%) scale(${back(prog(k, 7.2, .3))})`, opacity: prog(k, 7.2, .1) }}><Big s={120} c={AMBER} sw={11}>0</Big></div>
  </div></Paper>;
};

// 090: the grain loses its bran, and the vitamin with it
export const Rice: React.FC<{ k: number }> = ({ k }) => {
  const u = prog(k, 2.2, 2.4), g = "M-300 40 Q-290 -170 0 -190 Q300 -180 330 10 Q320 190 20 200 Q-290 210 -300 40 Z", dots = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, rx = 322, ry = 208; return [Math.cos(a) * rx + 14, Math.sin(a) * ry + 4, a]; });
  return <Paper><Head k={k}>{k < 2.2 ? "BROWN RICE" : u < 1 ? "POLISHING…" : "WHITE RICE"}</Head><svg width={W} height={H} style={{ position: "absolute" }}><g transform={`translate(790 550) rotate(${-8 + Math.sin(k * (u > 0 && u < 1 ? 26 : 0)) * 1.3}) scale(${1.18 * back(prog(k, .1, .4))})`}>
    <path d={g} transform="translate(14 18)" fill={INK} opacity={.25} /><path d={g} fill="#FFFDF4" stroke={INK} strokeWidth={9} transform="scale(.93)" />
    <path d="M-190 60 Q-60 110 110 92" fill="none" stroke="#D8D2BC" strokeWidth={9} strokeLinecap="round" />
    <path d={g} fill="none" stroke={INK} strokeWidth={52} pathLength={1} strokeDasharray={`${1 - u} 2`} opacity={u < 1 ? 1 : 0} /><path d={g} fill="none" stroke="#A8743A" strokeWidth={36} pathLength={1} strokeDasharray={`${Math.max(0, 1 - u - .004)} 2`} opacity={u < 1 ? 1 : 0} />
    {dots.map(([x, y, a], i) => { const start = ((1 - i / 26) + .52) % 1, f = clamp((u - start * .85) * 4); return <g key={i} transform={`translate(${x + Math.cos(a) * f * 330} ${y + Math.sin(a) * f * 220 + f * f * 220})`} opacity={1 - clamp(f * 1.6 - .6)}><circle r={21} fill={AMBER} stroke={INK} strokeWidth={5} /><text y={9} textAnchor="middle" fontFamily="PH" fontSize={26} fill={INK}>B1</text></g>; })}
  </g></svg>
    <At x={1580} y={350} w={560} o={prog(k, .7, .3)}><Lab s={76}>vitamin B1</Lab><div style={{ position: "relative", width: 360, height: 74, margin: "22px auto", border: `7px solid ${INK}`, borderRadius: 18, background: "#FBF6E6", overflow: "hidden" }}><div style={{ width: `${100 - 88 * u}%`, height: "100%", background: u > .7 ? SEAL : AMBER }} /></div><Lab s={60} c={SEAL} style={{ opacity: prog(k, 4.8, .3) }}>most of it is gone</Lab></At>
  </Paper>;
};

// 093-094: revenge by permit
export const Permit: React.FC<{ k: number; cut?: number }> = ({ k, cut = 6.2 }) => {
  if (k >= cut) { const q = k - cut, y = Math.round(270 * prog(q, .9, 2.4)), n = Math.round(100 * prog(q, .3, 2.6));
    return <Paper><Head k={q}>REVENGES COMPLETED</Head><At x={W / 2} y={190} w={1500}><Big s={270} c={AMBER} sw={16}>{n}{n >= 100 ? "+" : ""}</Big></At>
      <svg width={W} height={H} style={{ position: "absolute" }}><path d="M210 640 L1710 640" stroke={INK} strokeWidth={14} strokeLinecap="round" /><path d={`M210 640 L${210 + 1500 * y / 270} 640`} stroke={BRICK} strokeWidth={14} strokeLinecap="round" />{Array.from({ length: 28 }, (_, i) => <path key={i} d={`M${210 + i * 55.55} 618 L${210 + i * 55.55} 662`} stroke={INK} strokeWidth={5} />)}<Mini x={210 + 1500 * y / 270} y={560} s={1.7} c={BRICK} walk={q < 3.4 ? k : 0} hat /></svg>
      <At x={W / 2} y={710} w={1600} o={prog(q, .8, .3)}><Lab s={92}>in about {y} years</Lab></At><At x={W / 2} y={820} w={1600} o={prog(q, 4.0, .3)}><Lab s={64} c={SEAL}>in the whole country</Lab></At></Paper>; }
  const row = (y: number, a: number, l: string, v: string, tick?: boolean) => <><At x={70} y={y} al="left"><Lab s={56} c="#7A6334">{l}</Lab></At><div style={{ position: "absolute", left: 430, right: 70, top: y + 66, borderBottom: `4px solid ${INK}` }} /><At x={452} y={y - 4} al="left"><Lab s={64} c={INDIGO}><span style={{ clipPath: `inset(-20px ${100 - 100 * prog(k, a, .5)}% -20px 0)`, display: "inline-block" }}>{v}</span></Lab></At></>;
  return <Paper dark><div style={{ position: "absolute", left: 390, top: 40, width: 1140, height: 900, background: PAPER, border: `7px solid ${INK}`, boxShadow: "16px 20px 0 rgba(0,0,0,.4)", transform: `translateY(${(1 - prog(k, 0, .4)) * 1000}px) rotate(-1.2deg)` }}>
    <At x={570} y={36} w={1100}><K s={124}>敵討帳</K><div style={{ height: 14 }} /><Big s={70} sw={9}>REVENGE APPLICATION</Big></At>
    {row(350, .9, "Name:", "You")}{row(470, 1.4, "Target:", "He knows who he is")}{row(590, 2.2, "Relation:", "He killed my father")}{row(710, 3.0, "Reason:", "See above")}</div>
    <Seal k={k} a={4.3} x={1290} y={850} t="PERMITTED" s={92} r={-9} /></Paper>;
};

// 101-105: a pile of memos ends the samurai
export const Memos: React.FC<{ k: number; at?: number[] }> = ({ k, at = [.2, 2.9, 5.6, 9.2, 12.2] }) => {
  const m: [string, string, string, string][] = [["1869", "版籍奉還", "Your lord hands back his domain", "RETURNED"], ["1871", "廃藩置県", "Domains", "ABOLISHED"], ["1873", "徴兵令", "Army jobs: now open to everyone", "DRAFTED"], ["1873", "切腹", "Seppuku sentences and revenge", "CANCELLED"], ["1876", "廃刀令", "Swords in public", "BANNED"]];
  return <Paper dark>{m.map(([y, jp, en, st], i) => { const a = at[i]; if (k < a) return null; const u = prog(k, a, .28), r = [-5, 4, -2.5, 3.2, -1.2][i], x = [-90, 80, -40, 60, 0][i];
    return <div key={i} style={{ position: "absolute", left: 330 + x, top: 90 + i * 8, width: 1260, height: 800, background: i % 2 ? "#F7EFDA" : PAPER, border: `7px solid ${INK}`, boxShadow: "14px 16px 0 rgba(0,0,0,.35)", transform: `translateY(${(1 - u) * -1100}px) rotate(${r}deg)` }}>
      <At x={70} y={44} al="left"><Big s={150} sw={13}>{y}</Big></At><At x={1000} y={50} w={300}><div style={{ display: "flex", justifyContent: "flex-end" }}><K s={jp.length > 3 ? 128 : 158} v>{jp}</K></div></At>
      <At x={70} y={300} w={760} al="left"><Lab s={92}>{en}</Lab></At><Seal k={k} a={a + .75} x={470} y={680} t={st} s={118} r={-7} /></div>; })}</Paper>;
};

// 108: a small bond against a policeman's pay, per month
export const Bond: React.FC<{ k: number }> = ({ k }) => {
  const yen = (x: number, n: number, a: number, half = 0) => Array.from({ length: n }, (_, i) => { const u = prog(k, a + i * .13, .25); return <g key={x + "-" + i} opacity={i >= n - half ? .45 * u : u} transform={`translate(${x} ${770 - i * 52 - (1 - u) * 120})`}><ellipse rx={130} ry={36} cy={22} fill="#8F9A98" stroke={INK} strokeWidth={6} /><ellipse rx={130} ry={36} fill="#DCE3E0" stroke={INK} strokeWidth={6} /></g>; });
  return <Paper><Head k={k}>PER MONTH</Head><svg width={W} height={H} style={{ position: "absolute" }}>{yen(790, 3, .7, 1)}{yen(1530, 8, 2.7, 1)}
    <Mini x={420} y={660} s={5} hero c={TEAL} swords={false} face="sick" /><g opacity={prog(k, 2.4, .3)}><Mini x={1160} y={660} s={5} c="#22303F" swords={false} /><g transform="translate(10 -48)"><path d="M1052 520 Q1150 455 1248 520 L1240 545 L1060 545 Z M1050 545 L1262 545 L1240 562 L1058 562 Z" fill="#22303F" stroke={INK} strokeWidth={8} strokeLinejoin="round" /><circle cx={1150} cy={513} r={13} fill={AMBER} stroke={INK} strokeWidth={5} /></g></g></svg>
    <At x={790} y={510} w={460} o={prog(k, 1.1, .3)}><Big s={96}>≈2–3 YEN</Big></At><At x={1530} y={252} w={460} o={prog(k, 3.8, .3)}><Big s={96} c={CREAM}>7–8 YEN</Big></At>
    <At x={600} y={885} w={620} o={prog(k, .5, .3)}><Lab s={66}>your family's bond</Lab></At><At x={1340} y={885} w={620} o={prog(k, 2.5, .3)}><Lab s={66}>a policeman</Lab></At></Paper>;
};
