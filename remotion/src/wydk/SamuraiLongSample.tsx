// Silent sample of the code-made scenes of "Your Life as a Samurai" (long-form), with the narration as captions.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { INK, CREAM } from "./rolongGraphics";
import { useSamuraiAssets, Lords, TheLine, SwordBill, Eldest, Merger, Debt, Sold, Walk, Diary, Rice, Permit, Memos, Bond } from "./samuraiGraphics";

type S = { d: number; g: (k: number, d: number) => React.ReactNode; c: [number, string][] };
const S: S[] = [
  { d: 8.6, g: (k) => <Lords k={k} />, c: [[0, "At the top, one shogun. Below him, about two hundred and sixty lords, called daimyo."], [5.8, "Your father works for one of them."]] },
  { d: 14.4, g: (k) => <TheLine k={k} />, c: [[0, "And inside that lord's domain runs a line. Upper samurai above it. Lower samurai below."], [6.2, "In the Nakatsu domain, about three in four were below it."], [9.0, "In two hundred and fifty years, three to five men got across."]] },
  { d: 9.8, g: (k) => <SwordBill k={k} />, c: [[0, "In 1840, one Edo swordsmith charged five and a half ryo for a short sword."], [5.6, "The lowest-paid samurai earned three ryo a year, plus rice."]] },
  { d: 5.6, g: (k) => <Eldest k={k} />, c: [[0, "In five domains studied, the eldest son took over only about half the time."]] },
  { d: 6.8, g: (k) => <Merger k={k} />, c: [[0, "They have a name and a salary, but no heir."], [3.2, "You have a pulse."]] },
  { d: 10.4, g: (k) => <Debt k={k} />, c: [[0, "In 1842, their debt was about twice their yearly income. Most of it at eighteen percent."], [6.3, "Interest alone ate a third of what came in."]] },
  { d: 5.6, g: (k) => <Sold k={k} />, c: [[0, "So they sold eighty-eight things. A sword. Armour. The wife's wedding kimono."]] },
  { d: 5.0, g: (k, d) => <Walk k={k} d={d} />, c: [[0, "Almost everyone walks the whole way."]] },
  { d: 9.4, g: (k) => <Diary k={k} />, c: [[0, "One samurai kept a diary of his trip in 1860."], [2.2, "In half a year, he went to work forty-seven days."], [6.3, "In the seventh month, not once."]] },
  { d: 6.6, g: (k) => <Rice k={k} />, c: [[0, "It was the white rice."], [1.7, "The luxury food had the vitamin polished right off it."]] },
  { d: 11.4, g: (k) => <Permit k={k} />, c: [[0, "Revenge? There is paperwork for that. You needed permission, and your name in a register."], [6.2, "Successful cases on record: a little over a hundred, in about two hundred and seventy years."]] },
  { d: 15.0, g: (k) => <Memos k={k} />, c: [[0, "1869: your lord hands back his domain."], [2.8, "1871: the domains are abolished."], [5.5, "1873: the new army drafts ordinary men."], [9.1, "Revenge killings and seppuku sentences: cancelled by memo."], [12.1, "And in 1876, no more swords in public."]] },
  { d: 7.0, g: (k) => <Bond k={k} />, c: [[0, "For a small house, it paid about two or three yen a month."], [3.5, "A policeman earned seven or eight."]] },
];
export const SLS_END = S.reduce((a, s) => a + s.d, 0);
export const SamuraiLongSample: React.FC = () => {
  const t = useCurrentFrame() / 30; const ok = useSamuraiAssets(); let a = 0, i = 0;
  while (i < S.length - 1 && t >= a + S[i].d) a += S[i++].d;
  if (!ok) return <AbsoluteFill style={{ background: INK }} />;
  const k = t - a, cap = [...S[i].c].reverse().find((c) => k >= c[0])?.[1];
  return <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>{S[i].g(k, S[i].d)}
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 22, textAlign: "center" }}><span style={{ fontFamily: "PH", fontSize: 50, color: CREAM, background: "rgba(19,27,26,.86)", padding: "8px 28px 10px", borderRadius: 16 }}>{cap}</span></div>
  </AbsoluteFill>;
};
