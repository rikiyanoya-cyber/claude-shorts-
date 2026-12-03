// 朗読チャンネル #1「毎朝7時半の電話」(1920x1080, 30 fps, about 15:45).
// Owner 2026-12-03: a story, so almost no effects — one slow camera drift per picture, soft dissolves between pictures,
// big readable Japanese captions for viewers in their 60s-70s, quiet chapter titles. No BGM here (the owner adds it).
// Timing: roudoku1_timeline.json (voice files laid out in script order; captions split at the narration's pauses).
// Pictures in public/roudoku1/ (owner material, not committed).
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from "remotion";
import TL from "./roudoku1_timeline.json";
import NS from "./nsjp_faces.json";

const W = 1920, H = 1080, FPS = 30;
export const RD1_END = TL.end;
type Cap = { a: number; b: number; t: string; who?: string };
// owner 2026-12-03: one caption colour per character (the narration is Sumiko)
const COL: Record<string, string> = { sumiko: "#FFFDF5", mari: "#FFC9A6", misaki: "#B9E2FF", kenta: "#C9EFB4", kazuko: "#E6CCFF" };
const CAPS = TL.caps as Cap[], CHAPS = TL.chapters as Cap[];
const SHOTS = (TL.shots as { a: number; k: string }[]).map((s, i, arr) => ({ ...s, b: i + 1 < arr.length ? arr[i + 1].a : RD1_END }));
const MEMORY = new Set(["C15", "C24", "C58", "C61"]);   // flashbacks: softer and paler
const FADE = 1.0;
const ease = Easing.inOut(Easing.cubic);
const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

const Pic: React.FC<{ k: string; u: number; d: number; i: number }> = ({ k, u, d, i }) => {
  const e = ease(Math.min(1, Math.max(0, u / (d + FADE)))), a = Math.min(.08, .02 + .003 * d);
  const z = i % 2 ? 1.0 + a * (1 - e) : 1.0 + a * e;
  const dx = ((i % 3) - 1) * 30 * e;
  const mem = MEMORY.has(k);
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={staticFile(`roudoku1/${k}.jpg`)} style={{ width: W, height: H, objectFit: "cover", transform: `translateX(${dx}px) scale(${z})`,
      filter: mem ? "sepia(.35) saturate(.7) brightness(1.05) blur(1.2px)" : undefined }} />
    {mem && <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(255,250,235,0) 55%, rgba(255,250,235,.55) 100%)" }} />}
  </AbsoluteFill>;
};

const Caption: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPS.find((x) => x.a <= t && t < x.b + .15); if (!c) return null;
  const al = Math.min(1, (t - c.a) / .15) * Math.min(1, (c.b + .15 - t) / .15);
  const n = c.t.length, s = n <= 18 ? 64 : n <= 26 ? 58 : 52;
  return <div style={{ position: "absolute", left: 140, right: 140, bottom: 70, textAlign: "center", opacity: al }}>
    <span style={{ fontFamily: "JP", fontWeight: 700, fontSize: s, lineHeight: 1.35, color: COL[c.who ?? "sumiko"], WebkitTextStroke: "10px rgba(30,24,18,.92)", paintOrder: "stroke fill",
      textShadow: "0 4px 12px rgba(0,0,0,.45)", letterSpacing: 2 }}>{c.t}</span>
  </div>;
};

const Chapter: React.FC<{ t: number }> = ({ t }) => {
  const c = CHAPS.find((x) => x.a - .4 <= t && t < x.a + 3.6); if (!c) return null;
  const k = t - (c.a - .4), al = Math.min(1, k / .6) * Math.min(1, (4 - k) / .8);
  const [num, title] = c.t.split("　");
  return <AbsoluteFill style={{ background: `rgba(20,16,12,${.42 * al})`, alignItems: "center", justifyContent: "center", opacity: al }}>
    <div style={{ fontFamily: "JP", fontSize: 54, color: "#F2E6C8", letterSpacing: 12, WebkitTextStroke: "6px rgba(30,24,18,.9)", paintOrder: "stroke fill" }}>{num}</div>
    <div style={{ marginTop: 18, fontFamily: "JP", fontSize: 92, color: "#FFFDF5", letterSpacing: 8, WebkitTextStroke: "10px rgba(30,24,18,.9)", paintOrder: "stroke fill" }}>{title}</div>
  </AbsoluteFill>;
};

const Note: React.FC<{ t: number }> = ({ t }) => {   // fiction notice at the start and the end; PR label during the PR corner
  const start = t > .8 && t < 6.5 ? Math.min(1, (t - .8) / .5) * Math.min(1, (6.5 - t) / .6) : 0, pr = t >= TL.pr - .3;
  return <>
    {start > 0 && <div style={{ position: "absolute", right: 40, top: 32, fontFamily: "JP", fontSize: 30, color: "#FFFDF5", background: "rgba(20,16,12,.55)", padding: "6px 18px", borderRadius: 10, opacity: start }}>この物語はフィクションです</div>}
    {pr && <div style={{ position: "absolute", left: 40, top: 32, fontFamily: "JP", fontSize: 40, color: "#1E1812", background: "#F2E6C8", padding: "6px 22px", borderRadius: 10, border: "4px solid #1E1812" }}>PR・広告を含みます</div>}
  </>;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender("rd-fonts"));
  // Hiragino Kaku Gothic is Apple's and not available here; Noto Sans JP Bold (open licence, the closest look) is used instead
  React.useEffect(() => { Promise.all((NS as { f: string; r: string }[]).map((x) => new FontFace("JP", `url(${staticFile(`roudoku1/nsjp/${x.f}`)})`, { weight: "700", unicodeRange: x.r }).load()))
    .then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); }).catch(() => continueRender(h)); }, [h]);
};

export const Roudoku1: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / FPS;
  const i = Math.max(0, SHOTS.findIndex((s) => s.a <= t && t < s.b)), s = SHOTS[i];
  const p = (t - s.a) / FADE;
  const cur = <Pic k={s.k} u={t - s.a} d={s.b - s.a} i={i} />;
  // old-TV switch on at the start (a white dot opens into a line, then the picture) and switch off at the end (owner 2026-12-03)
  const ON = .75, q = t - (RD1_END - 1.3);
  let sx = 1, sy = 1, glow = 0, dot = 0;
  if (t < ON) { const u = t / ON; sx = u < .35 ? .002 : Math.min(1, (u - .35) / .3); sy = u < .65 ? .004 : Math.min(1, Math.pow((u - .65) / .35, .6)); glow = 1 - Math.max(0, (u - .65) / .35); dot = u < .35 ? Math.min(1, u / .12) : 0; }
  else if (q > 0) { sy = q < .22 ? Math.max(.004, 1 - Math.pow(q / .22, .6)) : .004; sx = q < .22 ? 1 : q < .42 ? Math.max(.002, 1 - (q - .22) / .2) : .002; glow = Math.min(1, q / .12); dot = q > .42 ? Math.max(0, 1 - (q - .42) / .6) : 0; }
  const tv: React.CSSProperties = sx === 1 && sy === 1 && glow === 0 ? {} : { transform: `scale(${sx}, ${sy})`, filter: `brightness(${1 + 3 * glow}) saturate(${1 - .8 * glow})`, opacity: (t < ON && t / ON < .35) || q > .42 ? 0 : 1 };
  return <AbsoluteFill style={{ background: "#000" }}>
    {dot > 0 && <div style={{ position: "absolute", left: W / 2, top: H / 2, width: 12, height: 12, transform: "translate(-50%,-50%)", borderRadius: 99, background: "#fff", boxShadow: "0 0 40px 14px rgba(220,230,255,.9)", opacity: dot, zIndex: 5 }} />}
    <AbsoluteFill style={{ ...tv, background: "#14100C" }}>
    {i > 0 && p < 1 ? <>
      <Pic k={SHOTS[i - 1].k} u={t - SHOTS[i - 1].a} d={SHOTS[i - 1].b - SHOTS[i - 1].a} i={i - 1} />
      <AbsoluteFill style={{ opacity: interpolate(p, [0, 1], [0, 1], { ...cl, easing: ease }) }}>{cur}</AbsoluteFill></> : cur}
    <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,0) 68%, rgba(20,16,12,.45))" }} />
    <Chapter t={t} />
    <Caption t={t} />
    <Note t={t} />
    </AbsoluteFill>
  </AbsoluteFill>;
};
