// v2 geometry for the US state-tour map: one topology for the US states and the neighbours (Natural Earth 10m admin-1,
// public domain), so every border is a single shared line. Projected first, then simplified on the plane
// (Visvalingam), and the borders come out as meshes: state lines, national borders and the coast, each drawn once.
// Alaska and Hawaii stay at their real positions.
// out: claude-shorts-/remotion/src/wydk/usa_map.json
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo"), gp = require("d3-geo-projection"), ts = require("topojson-server"), tsi = require("topojson-simplify"), tc = require("topojson-client");
const KIT = "/home/user/wydk/kit";
const adm1 = JSON.parse(fs.readFileSync(`${KIT}/ne_10m_admin_1_states_provinces.geojson`));

const proj = d3.geoConicEqualArea().parallels([29.5, 45.5]).rotate([98, 0]).center([0, 38]).scale(2300).translate([0, 0])
  .clipExtent([[-3300, -2700], [1800, 1600]]);
const P = (lon, lat) => proj([lon, lat]).map((v) => +v.toFixed(1));
const KEEP = ["USA", "CAN", "MEX", "CUB", "BHS"];
const feats = adm1.features.filter((f) => KEEP.includes(f.properties.adm0_a3)).map((f) => {
  const g = gp.geoProject(f, proj);
  return { type: "Feature", properties: { c: f.properties.adm0_a3, id: f.properties.adm0_a3 === "USA" ? f.properties.postal : f.properties.adm1_code, name: f.properties.name }, geometry: g.geometry };
}).filter((f) => f.geometry && f.geometry.coordinates.length);

let topo = ts.topology({ a: { type: "FeatureCollection", features: feats } }, 2e5);
topo = tsi.presimplify(topo, tsi.planarTriangleArea);
topo = tsi.simplify(topo, 0.4);   // area threshold in projected units^2 (1 unit ~ 0.5 px at the overview, ~3 px at full zoom)
topo = tsi.filter(topo, tsi.filterWeight(topo, 0.6));   // drop specks
const obj = topo.objects.a, path = d3.geoPath(null);
const r1 = (d) => d ? d.replace(/(\.\d)\d+/g, "$1") : "";

const CAP = {
  AL: ["Montgomery", -86.30, 32.38], AK: ["Juneau", -134.42, 58.30], AZ: ["Phoenix", -112.07, 33.45], AR: ["Little Rock", -92.29, 34.75],
  CA: ["Sacramento", -121.49, 38.58], CO: ["Denver", -104.99, 39.74], CT: ["Hartford", -72.67, 41.76], DE: ["Dover", -75.52, 39.16],
  FL: ["Tallahassee", -84.28, 30.44], GA: ["Atlanta", -84.39, 33.75], HI: ["Honolulu", -157.86, 21.31], ID: ["Boise", -116.20, 43.62],
  IL: ["Springfield", -89.65, 39.80], IN: ["Indianapolis", -86.16, 39.77], IA: ["Des Moines", -93.62, 41.59], KS: ["Topeka", -95.68, 39.05],
  KY: ["Frankfort", -84.87, 38.20], LA: ["Baton Rouge", -91.15, 30.45], ME: ["Augusta", -69.78, 44.31], MD: ["Annapolis", -76.49, 38.98],
  MA: ["Boston", -71.06, 42.36], MI: ["Lansing", -84.56, 42.73], MN: ["Saint Paul", -93.09, 44.95], MS: ["Jackson", -90.18, 32.30],
  MO: ["Jefferson City", -92.17, 38.58], MT: ["Helena", -112.04, 46.59], NE: ["Lincoln", -96.70, 40.81], NV: ["Carson City", -119.77, 39.16],
  NH: ["Concord", -71.54, 43.21], NJ: ["Trenton", -74.76, 40.22], NM: ["Santa Fe", -105.94, 35.69], NY: ["Albany", -73.76, 42.65],
  NC: ["Raleigh", -78.64, 35.78], ND: ["Bismarck", -100.78, 46.81], OH: ["Columbus", -83.00, 39.96], OK: ["Oklahoma City", -97.52, 35.47],
  OR: ["Salem", -123.04, 44.94], PA: ["Harrisburg", -76.88, 40.27], RI: ["Providence", -71.41, 41.82], SC: ["Columbia", -81.03, 34.00],
  SD: ["Pierre", -100.35, 44.37], TN: ["Nashville", -86.78, 36.16], TX: ["Austin", -97.74, 30.27], UT: ["Salt Lake City", -111.89, 40.76],
  VT: ["Montpelier", -72.58, 44.26], VA: ["Richmond", -77.44, 37.54], WA: ["Olympia", -122.90, 47.04], WV: ["Charleston", -81.63, 38.35],
  WI: ["Madison", -89.40, 43.07], WY: ["Cheyenne", -104.82, 41.14],
};
const ANCHOR = { MI: [-84.7, 43.4], MD: [-77.2, 39.45], FL: [-81.6, 28.3], LA: [-92.4, 31.0], AK: [-151, 64], HI: [-155.5, 19.7], MA: [-71.9, 42.35],
  VA: [-78.6, 37.6], NY: [-75.2, 42.9], KY: [-85.4, 37.5], TN: [-86.4, 35.85], ID: [-114.6, 43.8], CA: [-119.7, 37.2], NJ: [-74.55, 40.1], DE: [-75.5, 38.95], WV: [-80.6, 38.65], OK: [-97.3, 35.5] };

const geoms = obj.geometries, states = {};
for (const g of geoms.filter((g) => g.properties.c === "USA" && g.properties.id !== "DC")) {
  const f = tc.feature(topo, g), id = g.properties.id, [[x0, y0], [x1, y1]] = path.bounds(f);
  let anchor = ANCHOR[id] ? P(...ANCHOR[id]) : null;
  if (!anchor) { const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
    anchor = path.centroid(big).map((v) => +v.toFixed(1)); }
  states[id] = { name: g.properties.name, capital: CAP[id][0], cap: P(CAP[id][1], CAP[id][2]), anchor, bbox: [x0, y0, x1, y1].map((v) => +v.toFixed(1)), d: r1(path(f)) };
}
// colouring from real topology neighbours
const nb = tc.neighbors(geoms), idx = Object.fromEntries(geoms.map((g, i) => [g.properties.id, i]));
const adj = Object.fromEntries(Object.keys(states).map((id) => [id, nb[idx[id]].map((j) => geoms[j].properties.id).filter((n) => states[n])]));
const NCOL = 6, order = Object.keys(states).sort((a, b) => adj[b].length - adj[a].length);
for (const id of order) { const used = new Set(adj[id].map((n) => states[n].color)); let c = (id.charCodeAt(0) * 7 + id.charCodeAt(1)) % NCOL; while (used.has(c)) c = (c + 1) % NCOL; states[id].color = c; }

const usa = geoms.filter((g) => g.properties.c === "USA");
const neighbours = ["CAN", "MEX", "CUB", "BHS"].map((c) => r1(path(tc.merge(topo, geoms.filter((g) => g.properties.c === c)))));
const out = {
  states, land: neighbours,
  dc: r1(path(tc.feature(topo, usa.find((g) => g.properties.id === "DC")))),
  usaLand: r1(path(tc.merge(topo, usa))),
  allLand: r1(path(tc.merge(topo, geoms))),
  stateLines: r1(path(tc.mesh(topo, { type: "GeometryCollection", geometries: usa }, (a, b) => a !== b && a.properties.id !== "DC" && b.properties.id !== "DC"))),
  national: r1(path(tc.mesh(topo, obj, (a, b) => a.properties.c !== b.properties.c))),
  coast: r1(path(tc.mesh(topo, obj, (a, b) => a === b))),
  provLines: r1(path(tc.mesh(topo, obj, (a, b) => a !== b && a.properties.c === b.properties.c && a.properties.c !== "USA"))),
};
fs.writeFileSync("/home/user/claude-shorts-/remotion/src/wydk/usa_map.json", JSON.stringify(out));
console.log(Object.keys(states).length, (JSON.stringify(out).length / 1024).toFixed(0) + "KB",
  "conflicts:", Object.keys(states).flatMap((a) => adj[a].filter((b) => states[b].color === states[a].color).map((b) => a + b)).join(",") || "none", "VA:", adj.VA.join(","));
