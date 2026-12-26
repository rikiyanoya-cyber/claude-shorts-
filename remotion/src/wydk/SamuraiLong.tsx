// "Your Life as a Samurai": the full long-form episode (1920x1080, 30 fps, about 10 minutes).
// Pictures tell the story; between them sit the showpieces made by code: Blender scenes (sword, armour, coins, map...)
// from scripts/wydk/long_samurai/scenes.py and the paper scenes below. Timing comes from plan.py -> samurai_tl.json.
// Owner material (pictures, voice) and rendered frames stay in public/samurailong/ and are not committed.
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import TL from "./samurai_tl.json";
import { W, H, INK, CREAM, AMBER, prog, back, ease } from "./rolongGraphics";
import { K, Seal, useSamuraiAssets } from "./samuraiGraphics";

type Shot = { n: number; a: number; b: number; k: string; id: string; m: any };
const S = TL.shots as Shot[]; export const SL_END = TL.end;
const cl = (x: number) => Math.max(0, Math.min(1, x));
const GOLD = "linear-gradient(180deg, #FFF0BF 8%, #F0C15C 42%, #B97A22 62%, #F6D585 92%)";
const say = (n: number, i: number) => (TL.w as any)[n][i] as number;   // seconds in the shot when word i of row n is said

// ---------- type: gold letters with a dark edge, and a black lacquer plate with a gold rim
const Gold: React.FC<{ s: number; children: React.ReactNode; sw?: number }> = ({ s, children, sw = .1 }) => <div style={{ position: "relative", fontFamily: "LG", fontSize: s, lineHeight: 1.05, whiteSpace: "nowrap", display: "inline-block" }}>
  <span style={{ position: "absolute", left: 0, top: 0, color: "#1A0F05", WebkitTextStroke: `${s * sw * 1.7}px #1A0F05`, textShadow: `0 ${s * .07}px ${s * .16}px rgba(0,0,0,.65)` }}>{children}</span>
  <span style={{ position: "relative", background: GOLD, WebkitBackgroundClip: "text", color: "transparent" }}>{children}</span></div>;
const Plate: React.FC<{ x: number; y: number; k: number; d?: number; s?: number; children: React.ReactNode; sub?: React.ReactNode; al?: "center" | "left" }> = ({ x, y, k, d = 99, s = 72, children, sub, al = "center" }) => {
  if (k < 0 || k > d) return null; const u = prog(k, 0, .28), o = Math.min(1, k / .1) * Math.min(1, (d - k) / .12 + .001);
  return <div style={{ position: "absolute", left: x, top: y, transform: `translate(${al === "center" ? "-50%" : "0"},-50%) translateY(${(1 - u) * 26}px)`, opacity: o }}>
    <div style={{ background: "linear-gradient(180deg, #2A2523, #0D0B0B 55%, #171313)", border: "4px solid #D9A548", outline: "6px solid #120E0D", borderRadius: 12, padding: `${s * .2}px ${s * .42}px ${s * .1}px`, textAlign: "center", boxShadow: "0 16px 34px rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.16)" }}>
      <div style={{ fontFamily: "LG", fontSize: s, lineHeight: 1.05, whiteSpace: "nowrap", background: GOLD, WebkitBackgroundClip: "text", color: "transparent" }}>{children}</div>
      {sub && <div style={{ fontFamily: "PH", fontSize: Math.max(48, s * .62), lineHeight: 1.1, color: CREAM, whiteSpace: "nowrap", paddingBottom: 6 }}>{sub}</div>}</div></div>;
};

// ---------- a picture: one slow camera move, or a close-up of a part of it
const Pic: React.FC<{ id: string; m: any; u: number; d: number }> = ({ id, m, u, d }) => {
  const e = u / Math.max(d, .1), g = Math.min(.085, .02 * d + .012); let f = [.5, .5, 1.015], t = [.5, .5, 1.015 + g];
  if (m === "out") [f, t] = [t, f]; else if (m === "l") { f = [.475, .5, 1.075]; t = [.525, .5, 1.075]; } else if (m === "r") { f = [.525, .5, 1.075]; t = [.475, .5, 1.075]; }
  else if (m === "punch") { const p = 1 + .14 * ease(cl(u / .22)) + .02 * e; f = t = [.5, .42, p]; }
  else if (m === "bw") f = t = [.5, .5, 1.03];
  else if (Array.isArray(m)) { if (Array.isArray(m[0])) [f, t] = m; else { f = m; t = [m[0], m[1], m[2] * (1 + g * .7)]; } }
  const q = Array.isArray(m) && Array.isArray(m[0]) ? ease(e) : e, z = f[2] + (t[2] - f[2]) * q, h = .5 / z, cx = Math.max(h, Math.min(1 - h, f[0] + (t[0] - f[0]) * q)), cy = Math.max(h, Math.min(1 - h, f[1] + (t[1] - f[1]) * q));
  return <AbsoluteFill><Img src={staticFile(`samurailong/p/${id}.jpg`)} style={{ position: "absolute", filter: m === "bw" ? "grayscale(1) contrast(1.05) brightness(.8)" : undefined, width: W, height: H, transformOrigin: "0 0", transform: `translate(${W / 2 - cx * W * z}px, ${H / 2 - cy * H * z}px) scale(${z})` }} />
    {m === "bw" && <Seal k={u} a={.25} x={W / 2} y={520} t="NOT YOU" s={165} r={-9} bg="rgba(245,236,212,.88)" />}</AbsoluteFill>;
};

// ---------- Blender scenes: frame sequence, then a slow push on the last frame
const FR = (TL as any).frames as Record<string, number>, POS = (TL as any).pos as Record<string, Record<string, Record<string, [number, number]>>>;
const Scene: React.FC<{ id: string; k: number; d: number; from?: number }> = ({ id, k, d, from = 0 }) => {
  const n = FR[id], i = Math.min(n, 1 + from + Math.floor(k * 30 + .01)), over = Math.max(0, k - (n - from) / 30), z = 1 + .012 * over;
  if (id === "lords") return <AbsoluteFill style={{ transform: `scale(${z})` }}><Img src={staticFile(`samurailong/r/${id}/${String(i).padStart(4, "0")}.jpg`)} style={{ width: W, height: H, filter: "brightness(1.35) saturate(1.1)" }} /><AbsoluteFill style={{ background: `linear-gradient(rgba(9,9,8,${cl((k - 1) / 1)}) 2.5%, rgba(9,9,8,0) 6%)` }} /></AbsoluteFill>;
  return <AbsoluteFill style={{ transform: `scale(${z})` }}><Img src={staticFile(`samurailong/r/${id}/${String(i).padStart(4, "0")}.jpg`)} style={{ width: W, height: H, filter: id === "walk" ? "brightness(1.35) saturate(1.1)" : undefined }} /></AbsoluteFill>;
};
const pos = (id: string, k: number, l: string): [number, number] => { const i = String(Math.min(FR[id], 1 + Math.floor(k * 30 + .01))), p = POS[id][i][l]; return [p[0] * W, p[1] * H]; };
const Lead: React.FC<{ from: [number, number]; to: [number, number]; k: number }> = ({ from, to, k }) => { const u = prog(k, 0, .3); return u <= 0 ? null : <svg width={W} height={H} style={{ position: "absolute" }}>
  <path d={`M${from[0]} ${from[1]} L${from[0] + (to[0] - from[0]) * u} ${from[1] + (to[1] - from[1]) * u}`} stroke="#120E0D" strokeWidth={9} /><path d={`M${from[0]} ${from[1]} L${from[0] + (to[0] - from[0]) * u} ${from[1] + (to[1] - from[1]) * u}`} stroke="#F0C15C" strokeWidth={4} /><circle cx={from[0]} cy={from[1]} r={11} fill="#F0C15C" stroke="#120E0D" strokeWidth={4} /></svg>; };
const Title: React.FC<{ k: number; past?: boolean }> = ({ k, past }) => <div style={{ position: "absolute", right: past ? 0 : 70, left: past ? 0 : undefined, top: past ? 60 : 330, textAlign: past ? "center" : "right" }}>
  <div style={{ opacity: prog(k, .1, .3), transform: `translateY(${(1 - prog(k, .1, .4)) * 30}px)` }}><Gold s={past ? 92 : 104}>{past ? "THAT WAS YOUR LIFE AS A SAMURAI" : "YOUR LIFE"}</Gold></div>
  {!past && <><div style={{ opacity: prog(k, 1.25, .2) }}><Gold s={86}>AS A</Gold></div><div style={{ opacity: Math.min(1, prog(k, 1.75, .15) * 2), transformOrigin: "100% 50%", transform: `scale(${1 + .5 * (1 - prog(k, 1.75, .22))})` }}><Gold s={206}>SAMURAI</Gold></div></>}</div>;
const Three: React.FC<{ s: Shot; k: number; d: number }> = ({ s, k, d }) => { const id = s.id;
  const over = (() => { switch (id) {
    case "title": return <Title k={k} />;
    case "lords": { const c = Math.round(260 * cl((k - 3.0) / 2.2)); return <><Plate x={110} y={190} al="left" k={k - say(17, 4)} s={96}>1 SHOGUN</Plate><Plate x={110} y={370} al="left" k={k - say(17, 8)} s={96} sub="called daimyo">≈{c} LORDS</Plate></>; }
    case "line": return <><Plate x={960} y={92} k={k - .9} s={62}>UPPER SAMURAI: ABOUT 1 IN 4</Plate><Plate x={960} y={890} k={k - say(20, 5)} s={62}>LOWER SAMURAI: ABOUT 3 IN 4</Plate></>;
    case "bill": { const it: [string, number, number, string, string][] = [["blade", 1480, 215, "THE BLADE", "2 ryo"], ["carve", 990, 185, "CARVING", "2 ryo 1 bu"], ["letters", 480, 215, "ENGRAVED LETTERS", "1 bu 2 shu"], ["saya", 1420, 850, "POLISH + SCABBARD", "3 bu 2 shu"]];
      return <>{it.map(([l, x, y, t, p], i) => { const a = 1.35 + i * .42, q0 = pos(id, k, l), q: [number, number] = [q0[0], q0[1] + (l === "blade" ? 24 : l === "saya" ? 0 : -14)]; return <React.Fragment key={l}><Lead k={k - a} from={q} to={[x, y + (y < 500 ? 70 : -70)]} /><Plate k={k - a - .1} x={x} y={y} s={48} sub={p}>{t}</Plate></React.Fragment>; })}<Plate x={490} y={840} k={k - say(50, 6)} s={92} sub="Edo, 1840: one short sword">5½ RYO</Plate></>; }
    case "ryo": return <Plate x={700} y={120} k={k - .5} s={78} sub="the lowest-paid samurai">3 RYO A YEAR + RICE</Plate>;
    case "eldest": { const v = [53, 55, 53, 51, 48], nm = ["AKITA", "AIZU", "KAGA", "HAGI", "SAGA"]; return <>{v.map((p, i) => { const q = pos(id, k, "d" + i); return <Plate key={i} x={q[0]} y={q[1] - 62} k={k - .4 - i * .12} s={44} sub={k > 2.7 + i * .12 ? `${p}%` : "…"}>{nm[i]}</Plate>; })}<Plate x={960} y={905} k={k - say(57, 5)} s={62}>ELDEST SON TOOK OVER: ABOUT HALF</Plate></>; }
    case "debt": return <><Plate x={pos(id, k, "inc")[0]} y={905} k={k - .6} s={58}>1 YEAR'S INCOME</Plate><Plate x={pos(id, k, "owe")[0]} y={905} k={k - 1.8} s={58}>WHAT THEY OWED</Plate><Plate x={620} y={100} k={k - .3} s={54}>THE INOYAMA BOOKS, 1842</Plate></>;
    case "sale": return <Plate x={1330} y={190} k={k - say(74, 3)} s={118}>{Math.round(88 * prog(k, say(74, 3), .7))} THINGS SOLD</Plate>;
    case "walk": return <><Plate x={690} y={110} k={k - .2} s={82}>THE BUSINESS TRIP (ON FOOT)</Plate>{(() => { const q = pos(id, k, "edo"); return q[0] < 2200 ? <Plate x={Math.min(1780, q[0])} y={q[1] - 60} k={k - 1.4} s={52}>EDO</Plate> : null; })()}</>;
    case "rice": return <><Plate x={960} y={120} k={k - .15} d={1.6} s={84}>BROWN RICE</Plate><Plate x={960} y={120} k={k - 1.8} d={.78} s={84}>POLISHING…</Plate><Plate x={960} y={120} k={k - 2.62} s={84} sub="most of the vitamin B1 is gone">WHITE RICE</Plate></>;
    case "coins": return <><Plate x={pos(id, k, "you")[0]} y={330} k={k - .9} s={76} sub="your family, per month">≈2–3 YEN</Plate><Plate x={pos(id, k, "pol")[0]} y={250} k={k - 3.05} s={76} sub="a policeman, per month">7–8 YEN</Plate></>;
    case "swords": return s.n === 118 ? <Title k={k - .1} past /> : null;
  } return null; })();
  return <AbsoluteFill style={{ background: "#000" }}><Scene id={id} k={s.n === 118 ? 9 : k} d={d} />{s.n === 118 && <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.35), rgba(0,0,0,0) 40%)" }} />}{over}</AbsoluteFill>;
};

// ---------- paper scenes on the writing desk
const Desk: React.FC<{ z?: number; children: React.ReactNode }> = ({ z = 1, children }) => <AbsoluteFill style={{ background: "#1a0d05" }}><AbsoluteFill style={{ transform: `scale(${z})` }}><Img src={staticFile("samurailong/r/desk/0001.jpg")} style={{ position: "absolute", width: W, height: H }} />{children}</AbsoluteFill></AbsoluteFill>;
const Sheet: React.FC<{ x: number; y: number; w: number; h: number; r?: number; u?: number; children: React.ReactNode; bg?: string }> = ({ x, y, w, h, r = 0, u = 1, children, bg = "#EFE3C4" }) => { const id = `w${x}${y}${w}`; return <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${r + (1 - u) * 7}deg) scale(${1 + .55 * (1 - u)})`, opacity: Math.min(1, u * 3), boxShadow: `${8 + 60 * (1 - u)}px ${14 + 90 * (1 - u)}px ${26 + 60 * (1 - u)}px rgba(0,0,0,.62)`, background: bg }}>
  <svg width={w} height={h} style={{ position: "absolute" }}><filter id={id}><feTurbulence type="fractalNoise" baseFrequency=".012 .3" numOctaves={3} seed={4} /><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .32  0 0 0 0 .14  0 0 0 .55 -.2" /></filter><rect width={w} height={h} filter={`url(#${id})`} opacity={.55} /></svg>
  <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 45% 40%, rgba(255,250,232,.35), rgba(120,82,30,.22))" }} />{children}</div>; };
const Memo: React.FC<{ k: number; r: number; x: number; y: number; jp: string; year: string; en: string[]; st: string; sa: number }> = ({ k, r, x, y, jp, year, en, st, sa }) => k < 0 ? null : <Sheet x={x} y={y} w={1120} h={800} r={r} u={prog(k, 0, .24)}>
  <div style={{ position: "absolute", left: 64, top: 52, fontFamily: "LG", fontSize: 158, color: "#241710", lineHeight: 1 }}>{year}</div><div style={{ position: "absolute", right: 66, top: 56, display: "flex", height: 690 }}><K s={jp.length > 3 ? 158 : 200} c="#1C1310" v>{jp}</K></div>
  <div style={{ position: "absolute", left: 66, top: 262, fontFamily: "PH", fontSize: 82, color: "#2E2118", lineHeight: 1.12 }}>{en.map((e) => <div key={e}>{e}</div>)}</div><Seal k={k} a={sa} x={400} y={630} t={st} s={118} r={-7} /></Sheet>;
const rr = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const Paper: React.FC<{ s: Shot; k: number; d: number }> = ({ s, k, d }) => { const z = 1.02 + .035 * k / d;
  if (s.id === "docs1") return <Desk z={z}><Memo k={k + .02} x={940} y={545} r={-3} jp="版籍奉還" year="1869" en={["Your lord hands", "back his domain"]} st="RETURNED" sa={say(101, 6) - .1} /><Memo k={k - say(101, 7) + .1} x={990} y={540} r={2.4} jp="廃藩置県" year="1871" en={["The domains"]} st="ABOLISHED" sa={say(101, 11) - say(101, 7) + .1} /></Desk>;
  if (s.id === "docs2") return <Desk z={z}><Memo k={k + .02} x={950} y={545} r={-2} jp="徴兵令" year="1873" en={["Army jobs:", "open to everyone"]} st="DRAFTED" sa={.75} /></Desk>;
  if (s.id === "docs3") return <Desk z={z}><Memo k={k + .1} x={970} y={545} r={2} jp="切腹" year="1873" en={["Seppuku sentences", "and revenge"]} st="CANCELLED" sa={.42} /></Desk>;
  if (s.id === "ledger") { const n = Math.round(100 * prog(k, .05, .9)), y = Math.round(270 * prog(k, 1.4, 1.5)); return <Desk z={z}><Sheet x={965} y={545} w={1200} h={860} r={-1.2} u={prog(k + .15, 0, .24)}>
    <div style={{ position: "absolute", right: 60, top: 66, height: 740, display: "flex" }}><K s={196} c="#1C1310" v>敵討帳</K></div><div style={{ position: "absolute", left: 70, top: 62, fontFamily: "LG", fontSize: 66, color: "#241710" }}>THE REVENGE REGISTER</div>
    <div style={{ position: "absolute", left: 66, top: 190, fontFamily: "PH", fontSize: 66, color: "#5A4326" }}>completed, on record</div><div style={{ position: "absolute", left: 60, top: 268, fontFamily: "LG", fontSize: 250, color: "#A62D1F", lineHeight: 1 }}>{n}{n >= 100 ? "+" : ""}</div>
    <div style={{ position: "absolute", left: 66, top: 565, opacity: prog(k, 1.3, .25), fontFamily: "PH", fontSize: 88, color: "#241710" }}>in about {y} years</div><Seal k={k} a={3.0} x={480} y={745} t="PERMIT REQUIRED" s={64} r={-4} /></Sheet></Desk>; }
  // the diary: 47 stamps in half a year, then an empty seventh month (only the count is claimed, not the dates)
  const n = Math.round(47 * prog(k, say(85, 14) - .7, 1.7)), j = prog(k, say(85, 21) - .1, .3), zero = prog(k, say(85, 24), .2);
  return <Desk z={z}><Sheet x={960} y={540} w={1500} h={900} u={prog(k + .1, 0, .3)}><div style={{ position: "absolute", left: 742, width: 16, top: 0, bottom: 0, background: "linear-gradient(90deg, rgba(90,60,20,0), rgba(70,45,15,.6), rgba(90,60,20,0))" }} />
    <div style={{ position: "absolute", left: 60, top: 44, fontFamily: "PH", fontSize: 62, color: "#241710" }}>Edo diary, 1860</div><div style={{ position: "absolute", left: 60, top: 116, fontFamily: "PH", fontSize: 52, color: "#7A5C2C" }}>days at work, half a year</div>
    {Array.from({ length: n }, (_, i) => <div key={i} style={{ position: "absolute", left: 58 + (i % 8) * 81, top: 204 + Math.floor(i / 8) * 82, width: 66, height: 66, borderRadius: "50%", border: "6px solid #B2301F", color: "#B2301F", fontFamily: "YS", fontSize: 43, lineHeight: "54px", textAlign: "center", opacity: .78 + .22 * rr(i, 3), transform: `translate(${(rr(i, 1) - .5) * 9}px, ${(rr(i, 2) - .5) * 9}px) rotate(${(rr(i, 7) - .5) * 34}deg)` }}>出</div>)}
    {n > 0 && <div style={{ position: "absolute", left: 60, top: 712 }}><Gold s={150}>{n} DAYS</Gold></div>}
    <div style={{ opacity: j }}><div style={{ position: "absolute", left: 800, top: 40 }}><K s={128} c="#1C1310">七月</K></div><div style={{ position: "absolute", left: 1090, top: 72, fontFamily: "PH", fontSize: 58, color: "#241710" }}>the 7th month</div>
      <svg width={660} height={460} style={{ position: "absolute", left: 800, top: 222 }}>{Array.from({ length: 30 }, (_, i) => <circle key={i} cx={42 + (i % 7) * 90} cy={42 + Math.floor(i / 7) * 88} r={33} fill="none" stroke="#B79C63" strokeWidth={4} strokeDasharray="9 8" />)}</svg></div>
    {zero > 0 && <div style={{ position: "absolute", left: 985, top: 712, transform: `scale(${1 + .8 * (1 - zero)})`, opacity: Math.min(1, zero * 2) }}><Gold s={150}>0 DAYS</Gold></div>}</Sheet></Desk>;
};

// ---------- chapter change: two gold sliding doors meet and open again
const Doors: React.FC<{ t: number }> = ({ t }) => { for (const c of (TL.ch as number[]).slice(1)) { const q = t - (c - .1); if (q < -.75 || q > .5) continue; const u = q < -.35 ? ease(cl((q + .75) / .36)) : q < 0 ? 1 : 1 - ease(cl(q / .48)), x = 960 * (1 - u) + 14 * (1 - u);
  return <>{[-1, 1].map((s) => <div key={s} style={{ position: "absolute", left: s < 0 ? -x : 960 + x, top: 0, width: 960, height: H, transform: s > 0 ? "scaleX(-1)" : undefined, boxShadow: "0 0 60px 14px rgba(0,0,0,.6)" }}><Img src={staticFile("samurailong/r/door/0001.jpg")} style={{ width: 960, height: H }} /></div>)}</>; } return null; };
const View: React.FC<{ s: Shot; t: number }> = ({ s, t }) => { const k = t - s.a, d = s.b - s.a; return s.k === "p" ? <Pic id={s.id} m={s.m} u={k} d={d} /> : s.k === "3" ? <Three s={s} k={k} d={d} /> : <Paper s={s} k={k} d={d} />; };
// ---------- captions: one line at the bottom, words as spoken (captions.py)
const Caption: React.FC<{ t: number }> = ({ t }) => { const c = (TL.caps as { a: number; b: number; t: string }[]).find((x) => t >= x.a && t < x.b);
  return c ? <div style={{ position: "absolute", left: 0, right: 0, top: 972, height: 92, display: "flex", justifyContent: "center", alignItems: "center" }}><span style={{ fontFamily: "PH", fontSize: 62, lineHeight: 1, color: "#FFFDF4", background: "rgba(14,12,11,.84)", padding: "11px 30px 15px", borderRadius: 16, whiteSpace: "nowrap" }}>{c.t}</span></div> : null; };
export const SamuraiLong: React.FC = () => {
  const t = useCurrentFrame() / 30, ok = useSamuraiAssets(); if (!ok) return <AbsoluteFill style={{ background: INK }} />;
  const i = Math.max(0, S.findIndex((s) => t < s.b)), s = t >= SL_END ? S[S.length - 1] : S[i], p = S[i - 1];
  // same picture family (a -> b, or full -> close-up) cuts hard; everything else gets a very short dissolve
  const soft = p && s.k === "p" && p.k === "p" && p.id !== s.id && t - s.a < .13 && !(p.id.slice(0, 3) === s.id.slice(0, 3)), L = (TL.labels as any[]).filter((l) => t >= l.a && t < l.b);
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
    {soft && <View s={p} t={p.b - .01} />}<AbsoluteFill style={{ opacity: soft ? (t - s.a + .034) / .16 : 1 }}><View s={s} t={t} /></AbsoluteFill>
    {L.map((l) => <Plate key={l.t} x={l.x} y={l.y} s={l.s} k={t - l.a}>{l.t}</Plate>)}
    <Doors t={t} />
    <Caption t={t} />
    <AbsoluteFill style={{ background: "#000", opacity: cl((t - (SL_END - .9)) / .7) }} />
  </AbsoluteFill>;
};
