// Geometry for the India state-tour map. States: Natural Earth 10m admin-1 (public domain). Country outlines, national
// borders and coasts: Natural Earth 10m admin-0 "India point of view" (ne_10m_admin_0_countries_ind), so the outline is the
// one used in India. Projected (equal-area conic centred on India), simplified on the plane, borders as meshes.
// out: claude-shorts-/remotion/src/wydk/india_map.json
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo"), gp = require("d3-geo-projection"), ts = require("topojson-server"), tsi = require("topojson-simplify"), tc = require("topojson-client");
const adm1 = JSON.parse(fs.readFileSync("/home/user/wydk/kit/ne_10m_admin_1_states_provinces.geojson"));
const adm0 = JSON.parse(fs.readFileSync("/home/user/wydk/india/ne_10m_admin_0_countries_ind.geojson"));

export const proj = d3.geoConicEqualArea().parallels([12, 28]).rotate([-80, 0]).center([0, 22]).scale(2300).translate([0, 0])
  .clipExtent([[-1900, -1700], [1900, 1700]]);
const P = (lon, lat) => proj([lon, lat]).map((v) => +v.toFixed(1));
const project = (f, props) => { const g = gp.geoProject(f, proj); return g.geometry && g.geometry.coordinates.length ? { type: "Feature", properties: props, geometry: g.geometry } : null; };
const simp = (topo, a) => { topo = tsi.presimplify(topo, tsi.planarTriangleArea); topo = tsi.simplify(topo, a); return tsi.filter(topo, tsi.filterWeight(topo, 0.6)); };
const r1 = (d) => d ? d.replace(/(\.\d)\d+/g, "$1") : "";
const path = d3.geoPath(null);

// A: Indian states and union territories
const fa = adm1.features.filter((f) => f.properties.adm0_a3 === "IND").map((f) => project(f, { id: f.properties.iso_3166_2.slice(3), name: f.properties.name })).filter(Boolean);
const A = simp(ts.topology({ a: { type: "FeatureCollection", features: fa } }, 2e5), 0.3), ga = A.objects.a.geometries;
// B: countries (India POV)
const KEEP = ["IND", "PAK", "CHN", "NPL", "BTN", "BGD", "MMR", "LKA", "AFG", "MDV", "IRN", "TJK", "THA", "LAO", "OMN", "ARE", "TKM", "UZB", "KGZ", "IDN", "MYS", "VNM"];
const fb = adm0.features.filter((f) => KEEP.includes(f.properties.ADM0_A3)).map((f) => project(f, { c: f.properties.ADM0_A3 })).filter(Boolean);
const B = simp(ts.topology({ b: { type: "FeatureCollection", features: fb } }, 2e5), 0.3), gb = B.objects.b.geometries;

const CAP = {
  PB: ["Chandigarh", 76.78, 30.73], HP: ["Shimla", 77.17, 31.10], UT: ["Dehradun", 78.03, 30.32], HR: ["Chandigarh", 76.78, 30.73],
  RJ: ["Jaipur", 75.79, 26.91], GJ: ["Gandhinagar", 72.64, 23.22], MP: ["Bhopal", 77.41, 23.26], UP: ["Lucknow", 80.95, 26.85],
  BR: ["Patna", 85.14, 25.59], SK: ["Gangtok", 88.61, 27.33], WB: ["Kolkata", 88.36, 22.57], AS: ["Dispur", 91.79, 26.14],
  AR: ["Itanagar", 93.62, 27.08], NL: ["Kohima", 94.11, 25.67], MN: ["Imphal", 93.94, 24.82], MZ: ["Aizawl", 92.72, 23.73],
  TR: ["Agartala", 91.28, 23.83], ML: ["Shillong", 91.89, 25.58], JH: ["Ranchi", 85.31, 23.34], OR: ["Bhubaneswar", 85.82, 20.30],
  CT: ["Raipur", 81.63, 21.25], MH: ["Mumbai", 72.88, 19.08], GA: ["Panaji", 73.83, 15.49], KA: ["Bengaluru", 77.59, 12.97],
  TG: ["Hyderabad", 78.49, 17.39], AP: ["Amaravati", 80.52, 16.51], TN: ["Chennai", 80.27, 13.08], KL: ["Thiruvananthapuram", 76.94, 8.52],
};
const states = {};
for (const g of ga.filter((g) => CAP[g.properties.id])) {
  const f = tc.feature(A, g), id = g.properties.id, [[x0, y0], [x1, y1]] = path.bounds(f);
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
  states[id] = { name: g.properties.name, capital: CAP[id][0], cap: P(CAP[id][1], CAP[id][2]), anchor: path.centroid(big).map((v) => +v.toFixed(1)), bbox: [x0, y0, x1, y1].map((v) => +v.toFixed(1)), d: r1(path(f)) };
}
const nb = tc.neighbors(ga), idx = Object.fromEntries(ga.map((g, i) => [g.properties.id, i]));
const adj = Object.fromEntries(Object.keys(states).map((id) => [id, nb[idx[id]].map((j) => ga[j].properties.id).filter((n) => states[n])]));
const NCOL = 6, order = Object.keys(states).sort((a, b) => adj[b].length - adj[a].length);
for (const id of order) { const used = new Set(adj[id].map((n) => states[n].color)); let c = (id.charCodeAt(0) * 7 + id.charCodeAt(1)) % NCOL; while (used.has(c)) c = (c + 1) % NCOL; states[id].color = c; }

const out = {
  states,
  usaLand: r1(path(tc.merge(B, gb.filter((g) => g.properties.c === "IND")))),   // the host country (name kept so the tour code is shared)
  stateLines: r1(path(tc.mesh(A, A.objects.a, (a, b) => a !== b))),
  national: r1(path(tc.mesh(B, B.objects.b, (a, b) => a.properties.c !== b.properties.c))),
  coast: r1(path(tc.mesh(B, B.objects.b, (a, b) => a === b))),
  provLines: "",
};
out.landBox = path.bounds(tc.merge(B, gb.filter((g) => g.properties.c === "IND"))).flat().map((v) => +v.toFixed(1));
fs.writeFileSync("/home/user/claude-shorts-/remotion/src/wydk/india_map.json", JSON.stringify(out));
const all = Object.values(states).map((s) => s.bbox).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
console.log(Object.keys(states).length, (JSON.stringify(out).length / 1024).toFixed(0) + "KB", "bbox", all, "land", out.landBox,
  "conflicts:", Object.keys(states).flatMap((a) => adj[a].filter((b) => states[b].color === states[a].color).map((b) => a + b)).join(",") || "none");
