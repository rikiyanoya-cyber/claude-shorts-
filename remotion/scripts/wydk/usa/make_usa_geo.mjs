// GeoJSON (lon/lat) for the MapLibre version of the US state tour. Natural Earth 10m admin-1 (public domain), one
// topology for the US and its neighbours so borders are shared, simplified on the sphere, meshes for each kind of line.
// Alaska's Aleutian pieces past the antimeridian are dropped so the state stays in one piece on a Mercator map.
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const ts = require("topojson-server"), tsi = require("topojson-simplify"), tc = require("topojson-client");
const adm1 = JSON.parse(fs.readFileSync("/home/user/wydk/kit/ne_10m_admin_1_states_provinces.geojson"));
const CAP = JSON.parse(fs.readFileSync("/home/user/wydk/usa/map/capitals.json"));
const KEEP = ["USA", "CAN", "MEX", "CUB", "BHS"];
const west = (g) => { // keep only polygons in the western hemisphere
  if (g.type === "Polygon") return g.coordinates[0][0][0] < 0 ? g : null;
  const c = g.coordinates.filter((p) => p[0].every(([x]) => x < 0)); return c.length ? { type: "MultiPolygon", coordinates: c } : null; };
const feats = adm1.features.filter((f) => KEEP.includes(f.properties.adm0_a3)).map((f) => ({ type: "Feature",
  properties: { c: f.properties.adm0_a3, id: f.properties.adm0_a3 === "USA" ? f.properties.postal : f.properties.adm1_code, name: f.properties.name },
  geometry: west(f.geometry) })).filter((f) => f.geometry && !(f.properties.c === "CAN" && ["Nunavut"].includes(f.properties.name)));
let topo = ts.topology({ a: { type: "FeatureCollection", features: feats } }, 1e6);
topo = tsi.presimplify(topo, tsi.sphericalTriangleArea);
topo = tsi.simplify(topo, 1.5e-8);
topo = tsi.filter(topo, tsi.filterWeight(topo, 1e-7, tsi.sphericalRingArea));
const g = topo.objects.a.geometries, usa = g.filter((x) => x.properties.c === "USA");
const round = (o) => JSON.parse(JSON.stringify(o, (k, v) => typeof v === "number" ? +v.toFixed(4) : v));
const fc = (fs_) => ({ type: "FeatureCollection", features: fs_ });
const out = {
  states: fc(usa.filter((x) => x.properties.id !== "DC").map((x) => { const f = tc.feature(topo, x); f.properties = { id: x.properties.id, name: x.properties.name, capital: CAP[x.properties.id][0], cap: [CAP[x.properties.id][1], CAP[x.properties.id][2]] }; return f; })),
  dc: tc.feature(topo, usa.find((x) => x.properties.id === "DC")),
  neighbours: fc(["CAN", "MEX", "CUB", "BHS"].map((c) => ({ type: "Feature", properties: { c }, geometry: tc.merge(topo, g.filter((x) => x.properties.c === c)) }))),
  land: fc([{ type: "Feature", properties: {}, geometry: tc.merge(topo, g) }]),
  stateLines: fc([{ type: "Feature", properties: {}, geometry: tc.mesh(topo, { type: "GeometryCollection", geometries: usa }, (a, b) => a !== b && a.properties.id !== "DC" && b.properties.id !== "DC") }]),
  national: fc([{ type: "Feature", properties: {}, geometry: tc.mesh(topo, topo.objects.a, (a, b) => a.properties.c !== b.properties.c) }]),
  provLines: fc([{ type: "Feature", properties: {}, geometry: tc.mesh(topo, topo.objects.a, (a, b) => a !== b && a.properties.c === b.properties.c && a.properties.c !== "USA") }]),
};
// colouring from topology neighbours
const nb = tc.neighbors(g), idx = Object.fromEntries(g.map((x, i) => [x.properties.id, i])), col = {};
const ids = out.states.features.map((f) => f.properties.id), adj = Object.fromEntries(ids.map((id) => [id, nb[idx[id]].map((j) => g[j].properties.id).filter((n) => ids.includes(n))]));
for (const id of [...ids].sort((a, b) => adj[b].length - adj[a].length)) { const used = new Set(adj[id].map((n) => col[n])); let c = (id.charCodeAt(0) * 7 + id.charCodeAt(1)) % 6; while (used.has(c)) c = (c + 1) % 6; col[id] = c; }
out.states.features.forEach((f) => { f.properties.color = col[f.properties.id]; });
const s = JSON.stringify(round(out));
fs.writeFileSync("/home/user/claude-shorts-/remotion/public/usa/usa_geo.json", s);
console.log((s.length / 1024 | 0) + "KB", out.states.features.length, Object.entries(out).map(([k, v]) => k + ":" + (JSON.stringify(round(v)).length / 1024 | 0)).join(" "));
