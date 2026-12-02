// "Stay or Leave?" — Romania long-form, full episode (English, 1920x1080, 30 fps, about 8 minutes).
// Owner 2026-12-02: camera moves stay gentle (not many); code is used heavily where it explains — maps with people
// moving, charts, tables, icon grids, the scoreboard — and the story is told by the 93 pictures.
// Timing: rolong_timeline.json = the assembled 6-voice narration with breathing pauses before each round.
// Shots per narration line are listed in PLAN; a line's time is shared evenly by its shots.
// Assets in public/rolong/ (owner pictures c01..c93, opening plates, 3D board frames) are not committed.
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, delayRender, continueRender } from "remotion";
import TL from "./rolong_timeline.json";
import { W, H, INK, CREAM, AMBER, TEAL, SAGE, BRICK, prog, back, ease, fmt, Lab, Big, Roll, CardBox, FlowMap, YearSlider, Bars, IconGrid, ThenNow,
  Score, ScoreIntro, BigTitle, GlobeStop, HungaryEnd, Person, useProj } from "./rolongGraphics";

const FPS = 30;
const L = TL.lines as [number, number, string, string][];
export const RL_END = TL.end;
const PAUSE: Record<number, number> = { 21: .5, 26: .5, 34: .5, 39: 1.0, 47: .5, 55: .5, 62: .5, 65: .5, 69: .5 };   // 2026-12-02 owner: no long gaps between topics
const lineStart = (i: number) => i === 0 ? 0 : L[i][0] - (PAUSE[i] ?? 0) - .12;

// cut number for each picture key (the order of the delivered pictures)
const KEYS = "hook1 hook2 hook2b border1 border1b border2 bus1 bus1b bus_hug bus_window bus2 doctor doctor2 gate gate2 bench1 bench1b bench2 bench2b square street1 street1b street2 summer summer2 spain1 spain2 train street3 street4 table table_fingers table_point table_gma table_ioana2 table_trophy table_shrug table_proud table_boxes wh1 wh2 wh3 hosp1 hosp2 flat1 flat2 flat3 house1 house2 house3 gma1 gma2 gma2c gma2b italy italy2 italy3 gma_window gma3 gma3b table_phone table_phone2 table_atm door site site2 nepal nepal1b nepal2 table_mother airport shop1 shop2 back1 back2 back3 table_warm table_warm2 table_son son_close school school2 houses houses2 table_all bus_split bus_2024 table_rent table_toast hook3 hook3b table_viewer ioana_view".split(" ");
const NUM = Object.fromEntries(KEYS.map((k, i) => [k, String(i + 1).padStart(2, "0")]));
// the big cartoon reactions get a quick punch-in; the rest drift slowly (one gentle move per picture)
const STAR = new Set(["hook2b", "street2", "spain2", "table_fingers", "table_trophy", "table_boxes", "wh2", "table_atm", "shop2", "table_rent", "table_toast", "nepal1b"]);

type Item = string | { g: string } | { seq: "globe" | "board" | "flat" };
const PLAN: Record<number, Item[]> = {
  0: ["hook1"], 1: ["hook2", "hook2b"], 2: [{ seq: "globe" }], 3: [{ seq: "board" }, { seq: "flat" }],
  4: ["border1", "border1b"], 5: ["border2", { g: "map2002" }], 6: [{ g: "map2007" }, "bus1", "bus1b"], 7: [{ g: "map2014" }, "bus_hug"],
  8: ["bus_window", { g: "pay2008" }], 9: [{ g: "three" }, "bus2"], 10: ["doctor", { g: "mapDoctors" }, "doctor2"],
  11: ["gate", { g: "mapMoney" }, "gate2"], 12: ["bench1", { g: "births" }, "bench1b"], 13: ["bench2", { g: "twist" }, "bench2b"], 14: ["square"],
  15: ["street1", "street1b"], 16: ["street2"], 17: ["summer", "summer2"], 18: [{ g: "mapSpain" }, "spain1", "spain2"], 19: [{ g: "mapGermany" }, "train"],
  20: ["street3", "street4", { g: "scoreIntro" }],
  21: ["table"], 22: ["table_fingers"], 23: ["table_point", { g: "pay66" }], 24: [{ g: "minwage" }, "table_gma", "table_ioana2"], 25: ["table_trophy", { g: "ratio" }, "table_shrug"],
  26: ["table_proud"], 27: ["table_boxes"], 28: ["wh1", { g: "payslip" }], 30: ["wh2"], 31: [{ g: "grads" }], 32: ["wh3", { g: "nine" }], 33: ["hosp1", { g: "doctors" }, "hosp2"],
  34: ["flat1"], 35: [{ g: "homes" }, { g: "mortgage" }], 36: ["flat2", { g: "crowded" }, "flat3"], 37: ["house1"], 38: ["house2", "house3"],
  39: [{ g: "round4" }], 40: ["gma1"], 41: ["gma2", { g: "kids" }, "gma2c"], 42: ["gma2b"], 43: ["italy", "italy2", "italy3"], 44: ["gma_window", { g: "dor" }], 45: ["gma3", "gma3b"], 46: [{ g: "nopoint" }],
  47: ["table_phone"], 48: ["table_phone2", { g: "mapRemit" }], 49: ["table_atm"], 51: ["door"], 52: ["site", { g: "mapNepal" }, "site2"], 53: [{ g: "mapInflow" }, "nepal", "nepal1b"], 54: ["nepal2"],
  55: ["table_mother"], 56: ["airport", { g: "mapReturn" }], 57: ["shop1", "shop2"], 58: ["back1"], 59: ["back2"], 60: ["back3"], 61: ["table_warm", "table_warm2"],
  62: ["table_son", "son_close"], 63: ["school", "school2"], 64: ["houses", "houses2"],
  65: ["table_all", { g: "scoreFinal" }], 66: ["bus_split", { g: "recap" }, "bus_2024"], 67: ["table_rent"], 68: ["table_toast"],
  69: ["hook3", { g: "poll" }, "hook3b"], 70: ["table_viewer"], 71: ["ioana_view"], 72: [{ g: "hungary" }],
};
type Shot = { item: Item; a: number; b: number; idx: number };
const SHOTS: Shot[] = (() => {
  const s: Shot[] = []; const lines = Object.keys(PLAN).map(Number).sort((x, y) => x - y);
  lines.forEach((li, j) => {
    const a = lineStart(li), b = j + 1 < lines.length ? lineStart(lines[j + 1]) : RL_END, items = PLAN[li];
    // graphics get a little more time than pictures (they carry information)
    const wts = items.map((it) => typeof it === "string" ? 1 : 1.35), tot = wts.reduce((p, c) => p + c, 0); let t = a;
    items.forEach((it, k) => { const d = (b - a) * wts[k] / tot; s.push({ item: it, a: t, b: t + d, idx: s.length }); t += d; });
  });
  // the opening keeps the timing of the approved v4 cut
  const fix: [number, number, number][] = [[0, 0, 8.91], [1, 8.91, 10.9], [2, 10.9, 13.42], [3, 13.42, 17.35], [4, 17.35, 21.35], [5, 21.35, 26.22]];
  fix.forEach(([i, a, b]) => { s[i].a = a; s[i].b = b; }); s[6].a = 26.22;
  return s;
})();

// ---------- a picture: one gentle move (slow push or pull, alternating), or a punch-in for the big reactions
const Picture: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  let z: number, x = 0;
  if (STAR.has(k)) { const p = interpolate(u, [0, .18], [0, 1], { extrapolateRight: "clamp" }); z = 1 + .07 * ease(p) + .01 * u / d; }
  else { const e = ease(Math.min(1, u / d)), a = Math.min(.12, Math.max(.05, .016 * d)); z = i % 2 ? 1.01 + a - a * e : 1.01 + a * e; x = (i % 3 - 1) * Math.min((14 + 4 * d) * e, (z - 1) * W / 2 - 2); }
  return <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${z})`, transformOrigin: "50% 45%" }}>
    <Img src={staticFile(`rolong/c${NUM[k]}.jpg`)} style={{ width: W, height: H, objectFit: "cover" }} />
  </AbsoluteFill>;
};
const Seq: React.FC<{ which: "globe" | "board" | "flat"; t: number; a: number }> = ({ which, t, a }) => {
  if (which === "board") { const n = Math.min(121, 1 + Math.floor((t - a) * FPS)); return <Img src={staticFile(`rolong/board/f${String(n).padStart(4, "0")}.jpg`)} style={{ width: W, height: H }} />; }
  const n = Math.min(788, Math.max(402, Math.round(t * FPS))); return <Img src={staticFile(`rolong/plates/f${String(n).padStart(5, "0")}.jpg`)} style={{ width: W, height: H }} />;
};

// ---------- the graphics, by name (k = seconds into the shot, d = its length)
const G: React.FC<{ name: string; k: number; d: number }> = ({ name, k, d }) => {
  switch (name) {
    case "map2002": return <><FlowMap k={k} dur={d} title="2002: NO MORE VISAS" flows={[{ to: "380", a: .8, w: 1.2 }, { to: "724", a: 1.1, w: 1.2 }]} source="moves to Italy and Spain grew more than tenfold" /><YearSlider k={k} from={2002} to={2002} /></>;
    case "map2007": return <><FlowMap k={k} dur={d} title="2007: ROMANIA JOINS THE EU" tintEU={.6} flows={["380", "724", "276", "826", "250", "040", "056"].map((c, i) => ({ to: c, a: .9 + i * .18, w: c === "380" || c === "724" ? 1.4 : .6 }))} source="2007: over half a million moved — the peak" /><YearSlider k={k} from={2002} to={2007} /></>;
    case "map2014": return <><FlowMap k={k} dur={d} title="2014: GERMANY AND THE UK OPEN UP" tintEU={0} flows={[{ to: "380", a: 0, w: 1 }, { to: "724", a: 0, w: .8 }, { to: "276", a: .7, w: 1.6 }, { to: "826", a: 1.0, w: 1.4 }]} /><YearSlider k={k} from={2007} to={2014} /></>;
    case "pay2008": return <Bars k={k} dur={d} title="2008, ADJUSTED FOR PRICES" bars={[{ label: "Germany", v: 100, c: CREAM }, { label: "Romania", v: 29, c: AMBER }]} unit={(v) => `${Math.round(v)}%`} note="A Romanian salary was worth less than a third of a German one" source="Eurostat" />;
    case "three": return <Three k={k} />;
    case "mapDoctors": return <FlowMap k={k} dur={d} view="world" title="THOUSANDS OF DOCTORS LEFT" flows={[{ to: "250", a: .6, w: 1 }, { to: "276", a: .9, w: 1 }, { to: "840", a: 1.2, w: .8 }]} lit={["250", "276", "840"]} />;
    case "mapMoney": return <FlowMap k={k} dur={d} title="THE MONEY FLOWED BACK" flows={["826", "276", "380", "724"].map((c, i) => ({ to: c, a: .5 + i * .25, w: 1, kind: "coins" as const, dir: "in" as const }))} source="billions of euros a year" />;
    case "births": return <Births k={k} />;
    case "twist": return <Twist k={k} />;
    case "mapSpain": return <FlowMap k={k} dur={d} title="2008: THE CRASH" flows={[{ to: "724", a: .4, w: 2.2, thin: 1.6 }]} source="moves to Spain fell by 70%"><Bolt k={k} /></FlowMap>;
    case "mapGermany": return <FlowMap k={k} dur={d} title="SO: GERMANY" flows={[{ to: "724", a: 0, w: .5, fade: .3 }, { from: "724", to: "276", a: .5, w: 1.2 }]} lit={["276"]} />;
    case "scoreIntro": return <ScoreIntro k={k} dur={d} />;
    case "pay66": return <Bars k={k} dur={d} title="ROMANIAN PAY, AS A SHARE OF GERMAN PAY" bars={[{ label: "2008", v: 29, c: CREAM }, { label: "Today", v: 66, c: AMBER }]} max={100} unit={(v) => `${Math.round(v)}%`} note="adjusted for prices" source="Eurostat" />;
    case "minwage": return <ThenNow k={k} dur={d} title="ROMANIA'S MINIMUM WAGE" a={["2007", 115]} b={["July 2026", 825]} unit={(v) => `€${Math.round(v)}`} source="Eurostat, July 2026" />;
    case "ratio": return <Ratio k={k} />;
    case "payslip": return <Payslip k={k} />;
    case "grads": return <IconGrid k={k} dur={d} title="ROMANIAN GRADUATES ABROAD" n={10} hi={5} cols={10} icon="person" dimHi label="about 1 in 2 work below their skills" source="OECD, 2015/16 data" />;
    case "nine": return <IconGrid k={k} dur={d} title="NOT USING THEIR FULL POTENTIAL" n={10} hi={9} cols={10} icon="person" dimHi label="almost 9 in 10 Romanian emigrants say so" source="OECD, 2014 survey, self-reported" />;
    case "doctors": return <Bars k={k} dur={d} title="DOCTORS LEAVING FOR EUROPE, PER YEAR" bars={[{ label: "2012", v: 1532, c: CREAM }, { label: "2021", v: 461, c: SAGE }]} note="2016–2022: doctors' pay more than doubled" source="Zapata et al. 2025" />;
    case "homes": return <IconGrid k={k} dur={d} title="OWN THEIR HOME" n={100} hi={93} cols={20} icon="house" label="93.2% of Romanians own their home" source="Eurostat 2025" />;
    case "mortgage": return <Bars k={k} dur={d} title="STILL PAYING A MORTGAGE" bars={[{ label: "Romania", v: 1.1, c: AMBER, text: "1.1%" }, { label: "EU average", v: 24.8, c: CREAM, text: "24.8%" }]} max={30} note="almost every home is fully paid off" source="Eurostat 2025" />;
    case "crowded": return <Bars k={k} dur={d} title="OVERCROWDED HOMES" bars={[{ label: "Romania", v: 40.4, c: BRICK, text: "40.4%" }]} max={50} note="the highest in the EU" source="Eurostat 2025" />;
    case "round4": return <BigTitle k={k} dur={d} top="ROUND 4" main="FAMILY" sub="This is where the jokes stop." />;
    case "kids": return <Bars k={k} dur={d} title="CHILDREN WITH A PARENT WORKING ABROAD" bars={[{ label: "Official count", v: 50364, c: CREAM }, { label: "National survey", v: 536000, c: AMBER }]} note="one counts paperwork, the other asks families" source="ANPDCA Dec 31, 2025 · Salvați Copiii 2021–22" />;
    case "dor": return <BigTitle k={k} dur={d} top="Romanians have a word for it" main="DOR" sub="the ache of missing someone far away" c={CREAM} />;
    case "nopoint": return <AbsoluteFill style={{ background: TEAL }}><Score leave={1} stay={1} big label="NOBODY GETS THIS POINT" /></AbsoluteFill>;
    case "mapRemit": return <FlowMap k={k} dur={d} title="2024: SENT HOME BY ROMANIANS ABROAD" flows={["826", "276", "380", "724", "250"].map((c, i) => ({ to: c, a: .4 + i * .2, w: c === "276" || c === "380" ? 1.3 : .8, kind: "coins" as const, dir: "in" as const }))} source="BNR">
      <RemitBars k={k} /></FlowMap>;
    case "mapNepal": return <FlowMap k={k} dur={d} view="eurasia" title="ROMANIA NOW HIRES FROM FAR AWAY" flows={[{ to: "524", a: .4, w: 1, dir: "in" }, { to: "144", a: .7, w: .9, dir: "in" }, { to: "524", a: 1.8, w: .7, kind: "coins" }, { to: "144", a: 2.0, w: .6, kind: "coins" }]} lit={["524", "144"]} source="quota 90,000 workers (2026) · €1.7B sent home in 2024 · Labour Ministry / BNR" />;
    case "mapInflow": return <FlowMap k={k} dur={d} view="eurasia" title="2025: ~102,000 MORE MOVED IN THAN OUT" flows={["826", "276", "380", "724", "524", "144", "804", "498"].map((c, i) => ({ to: c, a: .3 + i * .15, w: .7, dir: "in" as const }))} source="INS, provisional, all nationalities" />;
    case "mapReturn": return <FlowMap k={k} dur={d} title="COMING BACK FROM EUROPE" flows={["380", "724", "276", "826", "250"].map((c, i) => ({ to: c, a: .4 + i * .2, w: .9, dir: "in" as const }))} source="≈160,000–200,000 a year · OECD estimate, 2015–17" />;
    case "scoreFinal": return <AbsoluteFill style={{ background: TEAL }}><Score leave={2} stay={2} big label="FAMILY: NO WINNER" /></AbsoluteFill>;
    case "recap": return <Recap k={k} />;
    case "poll": return <Poll k={k} />;
    case "hungary": return <HungaryEnd k={k} />;
  }
  return null;
};

// small dedicated graphics
const Three: React.FC<{ k: number }> = ({ k }) => {
  const items = [["1", "trained people left", "doctor"], ["2", "money flowed back", "coin"], ["3", "the country got older", "cradle"]];
  return <AbsoluteFill style={{ background: TEAL }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center" }}><Big s={80} c={CREAM} sw={7}>THREE THINGS HAPPENED</Big></div>
    {items.map(([n, t, ic], i) => { const u = prog(k, .4 + i * .45, .4); const x = 300 + i * 560;
      return <div key={i} style={{ position: "absolute", left: x - 200, top: 340, width: 400, textAlign: "center", opacity: u, transform: `scale(${back(u)})` }}>
        <svg width={260} height={260} viewBox="-130 -130 260 260"><circle r={118} fill={CREAM} stroke={INK} strokeWidth={8} />
          {ic === "doctor" && <><Person x={0} y={10} s={5} c="#FFFFFF" /><path d="M-18 40 L18 40 M0 22 L0 58" stroke={BRICK} strokeWidth={10} /></>}
          {ic === "coin" && <><circle r={60} fill={AMBER} stroke={INK} strokeWidth={8} /><circle r={34} fill="none" stroke="#B9822F" strokeWidth={6} /></>}
          {ic === "cradle" && <path d="M-70 0 Q0 90 70 0 Z M-80 0 L80 0 M-50 60 L-70 90 M50 60 L70 90" fill={SAGE} stroke={INK} strokeWidth={8} strokeLinejoin="round" />}
        </svg>
        <Big s={72} sw={6}>{n}</Big><Lab s={46} c={CREAM}>{t}</Lab></div>; })}
  </AbsoluteFill>;
};
const Births: React.FC<{ k: number }> = ({ k }) => <AbsoluteFill style={{ background: TEAL }}>
  <div style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center" }}><Big s={76} c={CREAM} sw={7}>THE COUNTRY GOT OLDER</Big></div>
  <div style={{ position: "absolute", left: 230, top: 330, width: 620, textAlign: "center", opacity: prog(k, .4, .4) }}>
    <Lab s={50} c={CREAM}>children per woman</Lab><Big s={170}>{(1.39 * interpolate(k - .5, [0, 1.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })).toFixed(2)}</Big><Lab s={40} c={CREAM}>(2024)</Lab></div>
  <div style={{ position: "absolute", left: 1060, top: 330, width: 660, textAlign: "center", opacity: prog(k, 1.4, .4) }}>
    <Lab s={50} c={CREAM}>more deaths than births</Lab><Roll k={k - 1.5} to={104078} d={1.4} s={150} pre="−" /><Lab s={40} c={CREAM}>(2025)</Lab></div>
  <div style={{ position: "absolute", right: 56, bottom: 40 }}><Lab s={30} c={CREAM}>Eurostat</Lab></div>
</AbsoluteFill>;
const Twist: React.FC<{ k: number }> = ({ k }) => <AbsoluteFill style={{ background: TEAL }}>
  <div style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center" }}><Big s={76} c={CREAM} sw={7}>WHY IS ROMANIA SHRINKING?</Big></div>
  {[["People leaving", .55, CREAM, 600], ["More deaths than births", 1.0, AMBER, 800]].map(([t, wv, c, y], i) => { const u = prog(k, .5 + i * .6, .9);
    return <div key={i}><div style={{ position: "absolute", left: 140, top: (y as number) - 220, width: 560, textAlign: "right" }}><Lab s={48} c={CREAM}>{t as string}</Lab></div>
      <div style={{ position: "absolute", left: 740, top: (y as number) - 240, width: 900 * (wv as number) * u, height: 90, background: c as string, border: `6px solid ${INK}`, borderRadius: 16 }} /></div>; })}
  <div style={{ position: "absolute", left: 740, top: 690, opacity: prog(k, 1.9, .4) }}><Lab s={46} c={AMBER}>↑ the bigger reason today</Lab></div>
</AbsoluteFill>;
const Bolt: React.FC<{ k: number }> = ({ k }) => { const p = useProj("europe"); const [x, y] = p([-4.2, 40.6]) as [number, number]; const u = prog(k, 1.2, .2);
  return <g opacity={u} transform={`translate(${x} ${y}) scale(${back(u) * 1.6})`}><polygon points="-10,-60 18,-60 2,-8 22,-8 -18,60 -6,8 -26,8" fill={AMBER} stroke={INK} strokeWidth={5} strokeLinejoin="round" /></g>; };
const Ratio: React.FC<{ k: number }> = ({ k }) => <AbsoluteFill style={{ background: TEAL }}>
  <div style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center" }}><Big s={76} c={CREAM} sw={7}>HOW MUCH RICHER IF YOU LEFT</Big></div>
  {[["2008", 3, CREAM, .4], ["Today", 1.5, AMBER, 1.3]].map(([y, v, c, a], i) => { const u = prog(k, a as number, .9);
    return <div key={i} style={{ position: "absolute", left: 300, top: 330 + i * 230 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}><div style={{ width: 200 }}><Lab s={56} c={CREAM}>{y as string}</Lab></div>
        <div style={{ width: 360 * (v as number) * u, height: 110, background: c as string, border: `6px solid ${INK}`, borderRadius: 18 }} />
        <div style={{ opacity: prog(k, (a as number) + .5, .3) }}><Big s={96} c={c as string} sw={7}>×{v}</Big></div></div></div>; })}
</AbsoluteFill>;
const Payslip: React.FC<{ k: number }> = ({ k }) => <AbsoluteFill style={{ background: TEAL, alignItems: "center", justifyContent: "center" }}>
  <div style={{ width: 900, padding: "40px 60px", background: "#FBF6EA", border: `6px solid ${INK}`, borderRadius: 20, boxShadow: "14px 16px 0 rgba(0,0,0,.4)", transform: `rotate(-2deg) scale(${back(prog(k, .1, .4))})` }}>
    <Lab s={44}>WAREHOUSE HELPER · GERMANY · MEDIAN</Lab>
    <div style={{ borderTop: `4px dashed ${INK}`, margin: "20px 0" }} />
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><Lab s={50}>per month</Lab><Roll k={k - .4} to={2897} d={1.2} s={110} pre="€" /></div>
    <div style={{ marginTop: 26, display: "inline-block", padding: "8px 26px", border: `7px solid ${BRICK}`, borderRadius: 14, transform: `rotate(-6deg) scale(${back(prog(k, 1.9, .3)) * 1.0})`, opacity: prog(k, 1.9, .15) }}>
      <Big s={70} c={BRICK} sw={0}>BEFORE TAX</Big></div>
    <Lab s={40} style={{ marginTop: 18 }}>German Federal Employment Agency, 2025</Lab>
  </div>
</AbsoluteFill>;
const RemitBars: React.FC<{ k: number }> = ({ k }) => <foreignObject x={1180} y={640} width={700} height={380}>
  <div style={{ background: CREAM, border: `6px solid ${INK}`, borderRadius: 22, padding: "18px 26px", opacity: prog(k, 1.6, .3) }}>
    {[["Sent home", 6.76, AMBER], ["Foreign investment", 5.60, SAGE]].map(([t, v, c], i) => { const u = prog(k, 1.8 + i * .3, .8);
      return <div key={i} style={{ marginBottom: 10 }}><Lab s={36}>{t as string}</Lab><div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 400 * (v as number) / 6.76 * u, height: 46, background: c as string, border: `4px solid ${INK}`, borderRadius: 10 }} /><Big s={48} c={c as string} sw={5}>€{(v as number).toFixed(2)}B</Big></div></div>; })}
  </div></foreignObject>;
const Recap: React.FC<{ k: number }> = ({ k }) => <AbsoluteFill style={{ background: TEAL }}>
  <div style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center" }}><Big s={76} c={CREAM} sw={7}>THE MATH CHANGED</Big></div>
  <div style={{ position: "absolute", left: 160, top: 330, width: 760, textAlign: "center", opacity: prog(k, .3, .4) }}>
    <Lab s={46} c={CREAM}>Romanian pay vs German pay</Lab><Big s={150}>29% → 66%</Big><Lab s={44} c={CREAM}>2008 → today · Eurostat</Lab></div>
  <div style={{ position: "absolute", left: 1000, top: 330, width: 780, textAlign: "center", opacity: prog(k, 1.2, .4) }}>
    <Lab s={46} c={CREAM}>moved to OECD countries, 2024</Lab><Roll k={k - 1.3} to={213000} d={1.2} s={150} c={SAGE} /><Lab s={44} c={CREAM}>lowest since joining the EU · OECD 2026</Lab></div>
</AbsoluteFill>;
const Poll: React.FC<{ k: number }> = ({ k }) => <AbsoluteFill style={{ background: TEAL, alignItems: "center" }}>
  <div style={{ marginTop: 140 }}><Big s={86} c={CREAM} sw={7}>WHAT WOULD IT TAKE?</Big></div>
  <div style={{ display: "flex", gap: 60, marginTop: 90 }}>{["2× PAY", "3× PAY", "NEVER"].map((t, i) =>
    <div key={t} style={{ width: 420, padding: "40px 0", textAlign: "center", background: CREAM, border: `6px solid ${INK}`, borderRadius: 26, boxShadow: "12px 14px 0 rgba(0,0,0,.4)", transform: `scale(${back(prog(k, .4 + i * .3, .4))})` }}>
      <Big s={96} c={i === 2 ? SAGE : AMBER} sw={7}>{t}</Big></div>)}</div>
  <div style={{ marginTop: 70, opacity: prog(k, 1.5, .4) }}><Lab s={54} c={CREAM}>Tell us where you're from — and your number</Lab></div>
</AbsoluteFill>;

// ---------- overlays on pictures: data cards, round titles, the running scoreboard
const at = (i: number, off = 0) => L[i][0] + off;
const CARDS: { a: number; d: number; x: number; y: number; w: number; body: (k: number) => React.ReactNode }[] = [
  { a: 5.75, d: 3.1, x: 110, y: 110, w: 560, body: () => <><Lab s={44}>SAME WORK</Lab><Big s={128}>×2.5 PAY</Big></> },
  { a: 9.3, d: 4.1, x: 90, y: 96, w: 760, body: (k) => <><Roll k={k} to={4.6e6} d={1.8} s={108} /><Lab s={46}>people born in Romania live abroad</Lab><Lab s={38}>UN DESA 2024</Lab></> },
  { a: 15.9, d: 1.4, x: 1300, y: 120, w: 470, body: () => <Big s={120} c={CREAM}>AGAIN.</Big> },
  { a: 18.2, d: 3.1, x: 110, y: 110, w: 600, body: (k) => <><Lab s={48}>ROMANIA</Lab><Roll k={k - .3} to={19e6} d={1.6} s={112} /><Lab s={42}>people</Lab></> },
  { a: 22.5, d: 3.65, x: 1320, y: 150, w: 420, body: () => <Lab s={44}>EASTERN EDGE<br />OF THE EU</Lab> },
  { a: at(15, 2.6), d: 3.2, x: 110, y: 110, w: 620, body: () => <><Lab s={42}>CARS ANDREI HAS DRIVEN HOME IN</Lab><Big s={120}>7</Big></> },
  { a: at(38, 0), d: 3.4, x: 1300, y: 110, w: 480, body: () => <Lab s={46}>NIGHTS A YEAR ANDREI<br />SLEEPS IN IT: <b>14</b></Lab> },
  { a: at(71, .3), d: 3.4, x: 110, y: 110, w: 720, body: () => <><Lab s={46}>GOT A NUMBER WRONG?</Lab><Big s={84}>TELL US</Big></> },
];
const ROUNDS: [number, string, string][] = [[21, "ROUND 1", "MONEY"], [26, "ROUND 2", "WORK"], [34, "ROUND 3", "HOME"], [47, "ROUND 5", "THE MONEY FLOW"], [55, "ROUND 6", "COMING HOME"], [62, "", "THE NEXT GENERATION"], [65, "", "THE VERDICT"]];
const RoundTitle: React.FC<{ t: number }> = ({ t }) => {
  for (const [i, top, main] of ROUNDS) { const a = L[i][0] - (PAUSE[i] ?? 1.2), b = L[i][0] + 1.2;
    if (t >= a && t < b) { const k = t - a, al = Math.min(1, k / .2) * Math.min(1, (b - t) / .3);
      return <AbsoluteFill style={{ background: `rgba(14,28,30,${.55 * al})`, alignItems: "center", justifyContent: "center", textAlign: "center", opacity: al }}>
        {top && <Lab s={60} c={CREAM}>{top}</Lab>}<div style={{ transform: `scale(${back(prog(k, .05, .4))})` }}><Big s={150}>{main}</Big></div></AbsoluteFill>; } }
  return null;
};
// points: L1 after round 1, S1 after round 2, draw r3, none r4, L2 r5, S2 r6
const POINTS: [number, number, number, string?][] = [[at(25, 4.5), 1, 0], [at(33, 9.5), 1, 1], [at(38, 3.0), 1, 1, "DRAW"], [at(54, 2.0), 2, 1], [at(61, 4.0), 2, 2]];
const RunningScore: React.FC<{ t: number }> = ({ t }) => {
  if (t < L[21][0] || t >= L[69][0] - 1.2) return null;
  let l = 0, s = 0, flash = 0, label: string | undefined;
  for (const [a, ll, ss, lab] of POINTS) if (t >= a) { l = ll; s = ss; const d = t - a; flash = Math.max(0, 1 - d * 2.5); if (lab && d < 2) label = lab; }
  return <Score leave={l} stay={s} flash={flash} label={label} />;
};

// ink-pull cut between scenes
const jag = (p: number, k: number) => { const fr = -120 + p * (W + 240), pts: string[] = [];
  for (let y = 0; y <= H; y += 24) pts.push(`${(fr + 18 * Math.sin(y / 23 + k) + 9 * Math.sin(y / 7.3 + 2 * k) + (y - H / 2) * .06).toFixed(1)}px ${y}px`);
  return `polygon(0 0, ${pts.join(",")}, 0 ${H}px)`; };
const ShotView: React.FC<{ s: Shot; t: number }> = ({ s, t }) => {
  const u = t - s.a, d = s.b - s.a, it = s.item;
  if (typeof it === "string") return <>{<Picture k={it} u={u} d={d} i={s.idx} />}{it === "bus_split" && <YearTags k={u} />}</>;
  if ("seq" in it) return <Seq which={it.seq} t={t} a={s.a} />;
  const zz = 1 + .045 * ease(Math.min(1, u / d));   // a slow push so no chart sits still
  return <AbsoluteFill style={{ transform: `scale(${zz})` }}><G name={it.g} k={u} d={d} /></AbsoluteFill>;
};
const YearTags: React.FC<{ k: number }> = ({ k }) => <>
  {[["2008", 300, CREAM], ["2024", 1340, AMBER]].map(([y, x, c], i) => <div key={i} style={{ position: "absolute", left: x as number, top: 130, width: 280, textAlign: "center", padding: "10px 0",
    background: INK, border: `5px solid ${c}`, borderRadius: 20, opacity: prog(k, .2 + i * .5, .3), transform: `scale(${back(prog(k, .2 + i * .5, .35))})` }}><Big s={96} c={c as string} sw={0}>{y}</Big></div>)}
  <div style={{ position: "absolute", left: 957, top: 0, width: 6, height: H, background: INK, opacity: .9 }} /></>;
// who is who: a small name tag the first time each person appears (viewers abroad mixed up the two older women)
const TAGS: [string, string, string][] = [["street1", "ANDREI", "left in 2008"], ["street2", "IOANA", "stayed"], ["table", "GRANDMA", "she raised Andrei's son"], ["flat2", "IOANA'S MOTHER", "lives in the next room"], ["table_son", "ANDREI'S SON", "15, grew up in Germany"]];
const NameTag: React.FC<{ t: number }> = ({ t }) => {
  for (const [key, who, what] of TAGS) { const sh = SHOTS.find((x) => x.item === key); if (!sh) continue; const k = t - sh.a - .4, d = Math.min(3.2, sh.b - sh.a - .5);
    if (k < 0 || k > d) continue; const al = Math.min(1, k / .2) * Math.min(1, (d - k) / .3);
    return <div style={{ position: "absolute", left: 80, bottom: 90, opacity: al, transform: `translateX(${(1 - ease(Math.min(1, k / .3))) * -60}px)` }}>
      <div style={{ background: INK, padding: "10px 26px 12px", borderRadius: 16, border: `5px solid ${AMBER}` }}><Big s={64} c={AMBER} sw={0}>{who}</Big>
        <Lab s={40} c={CREAM}>{what}</Lab></div></div>; }
  return null;
};
const sceneOf = (it: Item) => typeof it === "string" ? it.replace(/[0-9]+$|_.*$/, "") : "g";

const useFonts = () => {
  const [h] = React.useState(() => delayRender("rl-fonts"));
  React.useEffect(() => { Promise.all([new FontFace("LG", `url(${staticFile("rolong/LuckiestGuy.woff2")})`).load(), new FontFace("PH", `url(${staticFile("rolong/PatrickHand.woff2")})`).load()])
    .then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};
const Grain: React.FC<{ f: number }> = ({ f }) => <AbsoluteFill style={{ pointerEvents: "none" }}>
  <svg width={W} height={H}><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} seed={f % 7} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width={W} height={H} filter="url(#g)" opacity={.05} /></svg>
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(10,14,14,.32) 100%)" }} /></AbsoluteFill>;

export const RL_TEASE: [number, number] = [lineStart(15), lineStart(17)];
const TD = RL_TEASE[1] - RL_TEASE[0];
export const RL_TOTAL = RL_END + TD;
export const RomaniaLong: React.FC = () => {
  useFonts();
  const f0 = useCurrentFrame(), t0 = f0 / FPS;
  return <Body t={t0 < TD ? RL_TEASE[0] + t0 : t0 - TD} f={f0} />;
};
const Body: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const k = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[Math.min(k, SHOTS.length - 1)], prev = SHOTS[k - 1];
  const CUT = .3, u = (t - s.a) / CUT;
  let body: React.ReactNode = <ShotView s={s} t={t} />;
  if (k > 0 && prev && u < 1) {
    const p = interpolate(u, [0, 1], [0, 1], { extrapolateRight: "clamp", easing: ease });
    const same = typeof s.item === "string" && typeof prev.item === "string" && sceneOf(s.item) === sceneOf(prev.item);
    if (k === 3) body = <>   {/* whip pan into the globe */}
      <AbsoluteFill style={{ transform: `translateX(${-p * W}px)`, filter: `blur(${Math.sin(p * Math.PI) * 22}px)` }}><ShotView s={prev} t={prev.b - .01} /></AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(1 - p) * W}px)`, filter: `blur(${Math.sin(p * Math.PI) * 22}px)` }}><ShotView s={s} t={t} /></AbsoluteFill></>;
    else if (typeof s.item !== typeof prev.item) body = <ShotView s={s} t={t} />;   // picture <-> graphic: a clean cut, no double image
    else if (same || typeof s.item !== "string" || typeof prev.item !== "string") body = <><ShotView s={prev} t={prev.b - .01} /><AbsoluteFill style={{ opacity: p }}><ShotView s={s} t={t} /></AbsoluteFill></>;
    else body = <><ShotView s={prev} t={prev.b - .01} /><AbsoluteFill style={{ clipPath: jag(p, k) }}><ShotView s={s} t={t} /></AbsoluteFill></>;
  }
  // old-TV switch-off after "See you in the next video." (same move as IAEp2): squeeze to a bright line, then a dot, then black
  const q = t - (TL as any).tvoff;
  const sy = q < 0 ? 1 : q < .22 ? Math.max(.004, 1 - Math.pow(q / .22, .6)) : .004, sx = q < .22 ? 1 : q < .42 ? Math.max(.002, 1 - (q - .22) / .2) : .002;
  const glow = q < 0 ? 0 : Math.min(1, q / .12);
  const tv: React.CSSProperties = q < 0 ? {} : { transform: `scale(${sx}, ${sy})`, filter: `brightness(${1 + 3 * glow}) saturate(${1 - .8 * glow})`, opacity: q > .42 ? 0 : 1 };
  return <AbsoluteFill style={{ backgroundColor: q > 0 ? "#000" : INK, overflow: "hidden" }}>
    {q > 0 && q < 1.1 && <div style={{ position: "absolute", left: 960, top: 540, width: q < .42 ? 1920 * sx : 10, height: q < .42 ? 1080 * sy + 4 : 10, transform: "translate(-50%,-50%)", borderRadius: 999, zIndex: 5,
      background: "#fff", boxShadow: "0 0 40px 12px rgba(200,220,255,.9)", opacity: q < .42 ? Math.min(1, q / .15) : Math.max(0, 1 - (q - .42) / .65) }} />}
    <AbsoluteFill style={tv}>
      {body}
      {CARDS.map((c, i) => <CardBox key={i} k={t - c.a} dur={c.d} x={c.x} y={c.y} w={c.w}>{c.body(t - c.a)}</CardBox>)}
      {typeof s.item === "string" && <RunningScore t={t} />}
      <RoundTitle t={t} />
      <NameTag t={t} />
      <Grain f={f} />
    </AbsoluteFill>
  </AbsoluteFill>;
};
export const RL_SHOTS = SHOTS;
