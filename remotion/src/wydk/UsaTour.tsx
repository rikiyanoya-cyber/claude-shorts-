// The Life Atlas, middle row "states x song": all 50 US states, one per bar, west to east in a serpentine, Alaska and Hawaii last.
// Built on the remotion-maps MapLibre technique (skills repo): local GeoJSON only (no tiles, no key), Turf for bounds and
// the brush reveal, MapLibre's cameraForBounds for the close-up on each state, zoom-out / travel / zoom-in between states.
// Each state is brushed in its colour as its name comes up. Silent timing test: slots follow name length (1.1-1.7 s);
// once the song exists BEATS becomes the sung start times.
// Data: public/usa/usa_geo.json from /home/user/wydk/usa/map/make_usa_geo.mjs (Natural Earth 10m admin-1, public domain).
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import maplibregl from "maplibre-gl/dist/maplibre-gl-csp";
import "maplibre-gl/dist/maplibre-gl.css";
import * as turf from "@turf/turf";
import { INK, CREAM, back, ease } from "./rolongGraphics";

const W = 1080, H = 1920, FPS = 30;
type LL = [number, number];
const cl01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const ORDER = [
  "WA", "OR", "CA", "NV", "AZ", "UT", "ID", "MT", "WY", "CO", "NM", "TX", "OK", "KS", "NE", "SD", "ND", "MN", "IA", "MO", "AR", "LA",
  "MS", "AL", "TN", "KY", "IN", "IL", "WI", "MI", "OH", "WV", "VA", "NC", "SC", "GA", "FL",
  "MD", "DE", "PA", "NJ", "NY", "CT", "RI", "MA", "VT", "NH", "ME", "AK", "HI",
];
const NAMES: Record<string, [string, string]> = {
  WA: ["Washington", "Olympia"], OR: ["Oregon", "Salem"], CA: ["California", "Sacramento"], NV: ["Nevada", "Carson City"], AZ: ["Arizona", "Phoenix"],
  UT: ["Utah", "Salt Lake City"], ID: ["Idaho", "Boise"], MT: ["Montana", "Helena"], WY: ["Wyoming", "Cheyenne"], CO: ["Colorado", "Denver"],
  NM: ["New Mexico", "Santa Fe"], TX: ["Texas", "Austin"], OK: ["Oklahoma", "Oklahoma City"], KS: ["Kansas", "Topeka"], NE: ["Nebraska", "Lincoln"],
  SD: ["South Dakota", "Pierre"], ND: ["North Dakota", "Bismarck"], MN: ["Minnesota", "Saint Paul"], IA: ["Iowa", "Des Moines"], MO: ["Missouri", "Jefferson City"],
  AR: ["Arkansas", "Little Rock"], LA: ["Louisiana", "Baton Rouge"], MS: ["Mississippi", "Jackson"], AL: ["Alabama", "Montgomery"], TN: ["Tennessee", "Nashville"],
  KY: ["Kentucky", "Frankfort"], IN: ["Indiana", "Indianapolis"], IL: ["Illinois", "Springfield"], WI: ["Wisconsin", "Madison"], MI: ["Michigan", "Lansing"],
  OH: ["Ohio", "Columbus"], WV: ["West Virginia", "Charleston"], VA: ["Virginia", "Richmond"], NC: ["North Carolina", "Raleigh"], SC: ["South Carolina", "Columbia"],
  GA: ["Georgia", "Atlanta"], FL: ["Florida", "Tallahassee"], MD: ["Maryland", "Annapolis"], DE: ["Delaware", "Dover"], PA: ["Pennsylvania", "Harrisburg"],
  NJ: ["New Jersey", "Trenton"], NY: ["New York", "Albany"], CT: ["Connecticut", "Hartford"], RI: ["Rhode Island", "Providence"], MA: ["Massachusetts", "Boston"],
  VT: ["Vermont", "Montpelier"], NH: ["New Hampshire", "Concord"], ME: ["Maine", "Augusta"], AK: ["Alaska", "Juneau"], HI: ["Hawaii", "Honolulu"],
};
const PAL = ["#E6A84C", "#CF6E52", "#6FA392", "#7DB0C8", "#AE8AB2", "#B4BE69"];
// when each name is sung in Fifty_States_Song.mp3 (ElevenLabs forced alignment against the lyrics; the vocal starts at 9.46 s)
const SUNG = [9.46, 10.8, 11.72, 12.58, 13.42, 14.1, 15.44, 16.36, 17.02, 17.64, 18.66, 19.92, 20.32, 21.24, 21.6, 22.22, 22.86, 23.52, 29.14, 30.84, 31.68, 33.14, 34.26, 35.66, 36.86, 37.88, 38.56, 39.58, 40.48, 41.78, 42.36, 43.42, 44.54, 45.36, 46.62, 47.8, 51.16, 52.52, 53.82, 54.48, 56.12, 57.1, 57.62, 58.7, 59.7, 61.32, 61.98, 62.98, 63.5, 64.08];
export const SONG_LEN = 70.03;
// each slot starts a short flight before its name so the brush lands on the sung syllable
const BEATS = (() => {
  const fl = SUNG.map((s, k) => Math.min(.5, (k ? s - SUNG[k - 1] : 1) * .45)), st = SUNG.map((s, k) => s - fl[k]);
  return ORDER.map((id, k) => ({ id, st: st[k], d: (k < ORDER.length - 1 ? st[k + 1] : SUNG[k] + 1.4) - st[k], fl: fl[k] }));
})();
const HOOK = BEATS[0].st;
const tourEnd = BEATS[BEATS.length - 1].st + BEATS[BEATS.length - 1].d;
export const USA_END = SONG_LEN;
// a slot longer than this (an instrumental gap) pulls back to the whole map to show progress, then flies on from there
const LONG = 2.6;

// the state sits in the band between the top safe area and the name card
const PAD = { top: 330, bottom: 700, left: 70, right: 70 };
const BOX: Record<string, [number, number, number, number]> = { HI: [-160.3, 18.8, -154.7, 22.3], AK: [-170, 51.5, -140, 71.5] };
type Cam = { x: number; y: number; z: number };   // web-mercator 0..1 centre + zoom

const Card: React.FC<{ y: number; pop: number; children: React.ReactNode; w?: number }> = ({ y, pop, children, w = 900 }) => pop <= 0 ? null :
  <div style={{ position: "absolute", left: (W - w) / 2, width: w, top: y, transform: `scale(${back(pop)})`, transformOrigin: "50% 50%",
    background: CREAM, border: `6px solid ${INK}`, borderRadius: 34, boxShadow: "8px 10px 0 rgba(19,27,26,.55)", padding: "18px 24px 22px", textAlign: "center" }}>{children}</div>;
const big = (txt: string, max: number, c: string) => <div style={{ fontFamily: "LG", fontSize: Math.min(max, 1450 / Math.max(6, txt.length)), color: c, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", lineHeight: 1.08 }}>{txt}</div>;
const hand = (txt: string, s: number) => <div style={{ fontFamily: "PH", fontSize: s, color: INK, lineHeight: 1.1 }}>{txt}</div>;

type Geo = { states: GeoJSON.FeatureCollection; neighbours: GeoJSON.FeatureCollection; land: GeoJSON.FeatureCollection; dc: GeoJSON.Feature;
  stateLines: GeoJSON.FeatureCollection; national: GeoJSON.FeatureCollection; provLines: GeoJSON.FeatureCollection };
type Ready = { map: maplibregl.Map; cams: Cam[]; L48: Cam; ALL: Cam; byId: Record<string, GeoJSON.Feature> };

const timeline = (t: number) => {
  let i = BEATS.findIndex((b) => t >= b.st && t < b.st + b.d);
  if (t >= tourEnd) i = ORDER.length; else if (t < HOOK) i = -1;
  const b = i >= 0 && i < ORDER.length ? BEATS[i] : null;
  return { i, b, lt: b ? t - b.st : 0, fl: b ? b.fl : 0 };
};

export const UsaTour: React.FC = () => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [boot] = useState(() => delayRender("map"));

  useEffect(() => {
    let dead = false;
    (async () => {
      await Promise.all([new FontFace("LG", `url(${staticFile("usa/LuckiestGuy.woff2")})`).load().then((f) => document.fonts.add(f)),
        new FontFace("PH", `url(${staticFile("usa/PatrickHand.woff2")})`).load().then((f) => document.fonts.add(f))]);
      const geo: Geo = await (await fetch(staticFile("usa/usa_geo.json"))).json();
      maplibregl.setWorkerUrl(staticFile("usa/maplibre-gl-csp-worker.js"));
      const map = new maplibregl.Map({ container: ref.current!, style: { version: 8, sources: {}, layers: [] }, center: [-98, 39], zoom: 3,
        interactive: false, attributionControl: false, fadeDuration: 0, canvasContextAttributes: { preserveDrawingBuffer: true } });
      map.on("load", async () => {
        const img = await map.loadImage(staticFile("usa/paper_a.png")); map.addImage("paper", img.data);
        const src = (id: string, data: GeoJSON.GeoJSON, extra = {}) => map.addSource(id, { type: "geojson", data, ...extra });
        src("land", geo.land); src("nb", geo.neighbours); src("dc", geo.dc); src("states", geo.states, { promoteId: "id" });
        src("lines", geo.stateLines); src("nat", geo.national); src("prov", geo.provLines);
        src("wipe", { type: "FeatureCollection", features: [] }); src("cap", { type: "FeatureCollection", features: [] });
        const line = (id: string, source: string, paint: Record<string, unknown>, filter?: unknown) =>
          map.addLayer({ id, type: "line", source, layout: { "line-join": "round", "line-cap": "round" }, paint, ...(filter ? { filter } : {}) } as maplibregl.LayerSpecification);
        // coast ripples like an old printed map, then a soft drop shadow lifting the land off the sea
        line("rip1", "land", { "line-color": "#B9CEC8", "line-width": 58, "line-opacity": .55, "line-blur": 6 });
        line("rip2", "land", { "line-color": "#9DB7B2", "line-width": 40 });
        line("rip3", "land", { "line-color": "#C3D5D0", "line-width": 22, "line-opacity": .8 });
        line("rip4", "land", { "line-color": "#97B2AD", "line-width": 12 });
        map.addLayer({ id: "shadow", type: "fill", source: "land", paint: { "fill-color": "rgba(19,27,26,.28)", "fill-translate": [5, 8], "fill-antialias": false } });
        map.addLayer({ id: "nb", type: "fill", source: "nb", paint: { "fill-color": "#D9D3BA" } });
        map.addLayer({ id: "dc", type: "fill", source: "dc", paint: { "fill-color": "#EADFC2" } });
        map.addLayer({ id: "states", type: "fill", source: "states", paint: { "fill-color": ["case", ["boolean", ["feature-state", "done"], false],
          ["match", ["get", "color"], ...PAL.flatMap((c, k) => [k, c]), "#F1E7CC"] as unknown as maplibregl.ExpressionSpecification, "#F1E7CC"] } });
        map.addLayer({ id: "wipe", type: "fill", source: "wipe", paint: { "fill-color": ["get", "fill"] } });
        // paper tooth over all land, watercolour darkening along every border
        map.addLayer({ id: "paper", type: "fill", source: "land", paint: { "fill-pattern": "paper" } });
        line("wash1", "lines", { "line-color": "rgba(60,40,20,.11)", "line-width": 14, "line-blur": 6 });
        line("wash2", "lines", { "line-color": "rgba(60,40,20,.10)", "line-width": 6, "line-blur": 2 });
        line("prov", "prov", { "line-color": "#9A9A85", "line-width": 1.6 });
        line("lines", "lines", { "line-color": INK, "line-width": 2.4, "line-opacity": .82 });
        line("nat", "nat", { "line-color": INK, "line-width": 3.6 });
        line("coast", "land", { "line-color": INK, "line-width": 4.2 });
        line("cur", "states", { "line-color": INK, "line-width": 8 }, ["==", ["get", "id"], ""]);
        map.addLayer({ id: "cap", type: "circle", source: "cap", paint: { "circle-color": CREAM, "circle-radius": ["get", "r"], "circle-stroke-color": INK, "circle-stroke-width": 4 } });

        const byId = Object.fromEntries(geo.states.features.map((f) => [f.properties!.id, f]));
        const cam = (b: number[], pad = PAD, maxZoom = 8.2): Cam => {
          const c = map.cameraForBounds([[b[0], b[1]], [b[2], b[3]]], { padding: pad, maxZoom })!;
          const m = maplibregl.MercatorCoordinate.fromLngLat(c.center as maplibregl.LngLatLike); return { x: m.x, y: m.y, z: c.zoom! };
        };
        const cams = ORDER.map((id) => cam(BOX[id] ?? turf.bbox(byId[id])));
        const L48 = cam([-124.8, 24.5, -66.9, 49.4], { top: 380, bottom: 760, left: 30, right: 30 });
        const ALL = cam([-170, 18.8, -66.9, 71.5], { top: 300, bottom: 640, left: 20, right: 20 });
        map.jumpTo({ center: new maplibregl.MercatorCoordinate(L48.x, L48.y).toLngLat(), zoom: L48.z });
        map.once("idle", () => { if (dead) return; setReady({ map, cams, L48, ALL, byId }); continueRender(boot); });
        map.triggerRepaint();
      });
    })().catch((e) => { console.error(e); continueRender(boot); });
    return () => { dead = true; };
  }, [boot]);

  // per frame: camera, which states are painted, the brush band on the current one, the capital dot
  const { i, b, lt, fl } = timeline(t);
  useEffect(() => {
    if (!ready) return;
    const { map, cams, L48, ALL, byId } = ready, h = delayRender(`frame ${frame}`);
    // zoom-out / travel / zoom-in between two cameras
    const between = (a: Cam, c: Cam, u: number, k = 1): Cam => {
      const e = ease(u), d = Math.hypot(c.x - a.x, c.y - a.y), lift = Math.min(2.6, Math.log2(1 + d * 160)) * k;
      return { x: lerp(a.x, c.x, e), y: lerp(a.y, c.y, e), z: lerp(a.z, c.z, e) - lift * Math.sin(Math.PI * e) };
    };
    let cam: Cam;
    if (i === -1) cam = { ...L48, z: L48.z + .05 * t };
    else if (b) {
      const from = i === 0 ? L48 : BEATS[i - 1].d > LONG ? L48 : cams[i - 1];
      const c = between(from, cams[i], cl01(lt / fl), i === 0 || from === L48 ? 0 : 1);
      cam = { ...c, z: c.z + .07 * cl01((lt - fl) / Math.min(1.6, b.d - fl)) };
      if (b.d > LONG) { const u = cl01((lt - fl - 1.1) / 1.0); if (u > 0) { const o = between(cam, L48, u, 0); cam = { ...o, z: o.z + .04 * cl01((lt - fl - 2.1) / 2) }; } }
    }
    else { const c = between(cams[ORDER.length - 1], ALL, cl01((t - tourEnd) / 1.0), 0); cam = { ...c, z: c.z + .03 * (t - tourEnd) }; }
    map.jumpTo({ center: new maplibregl.MercatorCoordinate(cam.x, cam.y).toLngLat(), zoom: cam.z });

    const done = i === ORDER.length ? ORDER.length : Math.max(0, i);
    ORDER.forEach((id, k) => map.setFeatureState({ source: "states", id }, { done: k < done }));
    const wipe = map.getSource("wipe") as maplibregl.GeoJSONSource, capS = map.getSource("cap") as maplibregl.GeoJSONSource;
    const none: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
    map.setFilter("cur", ["==", ["get", "id"], b ? b.id : ""]);
    if (b) {
      const f = byId[b.id], [x0, y0, x1, y1] = BOX[b.id] ?? turf.bbox(f), u = ease(cl01((lt - fl + .04) / .34));
      const pad = (x1 - x0) * .3, X = x0 - pad + u * (x1 - x0 + 2 * pad), amp = (x1 - x0) * .035, n = 24, L = x0 - 3 * pad - .5;
      const edge = Array.from({ length: n + 1 }, (_, k) => [X + amp * Math.sin(k * 1.9) + amp * .6 * Math.sin(k * .7 + 1), y1 + .2 - (y1 - y0 + .4) * k / n]);
      const band = turf.polygon([[[L, y1 + .2], ...edge, [L, y0 - .2], [L, y1 + .2]]]);
      const cut = u > 0 ? turf.intersect(turf.featureCollection([f as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>, band])) : null;
      wipe.setData(cut ? { ...cut, properties: { fill: PAL[(f.properties as { color: number }).color] } } : none);
      const pop = cl01((lt - fl * .7) / .22);
      capS.setData(pop > 0 ? turf.point((f.properties as { cap: LL }).cap, { r: 11 * back(pop) }) : none);
    } else { wipe.setData(none); capS.setData(none); }
    map.once("idle", () => continueRender(h));
    map.triggerRepaint();
  }, [ready, frame]); // eslint-disable-line react-hooks/exhaustive-deps

  const cardPop = b ? cl01((lt - fl * .7) / .22) : 0;
  const col = b && ready ? PAL[(ready.byId[b.id].properties as { color: number }).color] : CREAM;
  return <AbsoluteFill>
    <Img src={staticFile("usa/sea.jpg")} style={{ position: "absolute", inset: 0, width: W, height: H }} />
    <div ref={ref} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />
    <Img src={staticFile("usa/grain.png")} style={{ position: "absolute", inset: 0, width: W, height: H, mixBlendMode: "multiply", opacity: .55 }} />
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(19,27,26,.28) 100%)" }} />
    {i === -1 && <Card y={1300} pop={cl01((t - .15) / .3)}>{big("50 STATES,", 118, CREAM)}{big("ONE SONG", 132, "#E6A84C")}</Card>}
    {b && <Card y={1330} pop={cardPop}>{big(NAMES[b.id][0].toUpperCase(), 122, col)}{hand(`Capital: ${NAMES[b.id][1]}`, 60)}</Card>}
    {i === ORDER.length && <Card y={1430} pop={cl01((t - tourEnd - .5) / .3)}>{hand("Which state", 70)}{big("ARE YOU FROM?", 110, "#E6A84C")}</Card>}
    {i >= 0 && i < ORDER.length && <div style={{ position: "absolute", left: 0, right: 0, top: 1610, textAlign: "center" }}>
      <span style={{ fontFamily: "LG", fontSize: 54, color: CREAM, background: "rgba(19,27,26,.72)", padding: "8px 30px 2px", borderRadius: 40, letterSpacing: 2 }}>{i + 1} / {ORDER.length}</span>
    </div>}
  </AbsoluteFill>;
};
