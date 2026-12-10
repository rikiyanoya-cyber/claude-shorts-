// Geometry for the Russia tour map: the 83 internationally recognised federal subjects (Natural Earth 10m admin-1, public
// domain; the Crimea and Sevastopol entries that this file files under Russia are left out, and a stray unnamed sliver
// joins Yamal). Country outlines and borders: Natural Earth 10m admin-0 (UN-aligned point of view: Crimea is Ukraine).
// out: claude-shorts-/remotion/src/wydk/russia_map.json
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo"), gp = require("d3-geo-projection"), ts = require("topojson-server"), tsi = require("topojson-simplify"), tc = require("topojson-client");
const adm1 = JSON.parse(fs.readFileSync("/home/user/wydk/kit/ne_10m_admin_1_states_provinces.geojson"));
const adm0 = JSON.parse(fs.readFileSync("/home/user/wydk/india/ne_10m_admin_0_countries_ind.geojson"));
const SUB = JSON.parse(fs.readFileSync(new URL("./subjects.json", import.meta.url)));

export const proj = d3.geoConicEqualArea().parallels([50, 70]).rotate([-100, 0]).center([0, 62]).scale(2300).translate([0, 0])
  .clipExtent([[-3400, -2600], [3400, 2600]]);
const P = (lon, lat) => proj([lon, lat]).map((v) => +v.toFixed(1));
const project = (f, props) => { const g = gp.geoProject(f, proj); return g.geometry && g.geometry.coordinates.length ? { type: "Feature", properties: props, geometry: g.geometry } : null; };
const simp = (topo, a) => { topo = tsi.presimplify(topo, tsi.planarTriangleArea); topo = tsi.simplify(topo, a); return tsi.filter(topo, tsi.filterWeight(topo, 0.6)); };
const r1 = (d) => d ? d.replace(/(\.\d)\d+/g, "$1") : "";
const path = d3.geoPath(null);

const known = new Set(SUB.map((s) => s[0]));
const fa = adm1.features.filter((f) => f.properties.adm0_a3 === "RUS").map((f) => {
  const c = f.properties.iso_3166_2.replace(/^RU-/, ""); const id = c === "X01~" ? "YAN" : c;
  return known.has(id) ? project(f, { id }) : null;
}).filter(Boolean);
const A = simp(ts.topology({ a: { type: "FeatureCollection", features: fa } }, 4e5), 0.6);
const byId = {}; for (const g of A.objects.a.geometries) (byId[g.properties.id] ||= []).push(g);
const KEEP = ["RUS", "UKR", "BLR", "LTU", "LVA", "EST", "FIN", "NOR", "SWE", "POL", "KAZ", "MNG", "CHN", "PRK", "KOR", "JPN", "GEO", "AZE", "ARM", "TUR", "UZB", "TKM", "KGZ", "TJK", "MDA", "ROU", "BGR", "IRN", "USA", "CAN", "DNK", "GRL", "DEU", "SVK", "HUN", "CZE", "AUT", "SRB", "AFG", "PAK", "IND", "ISL", "NPL"];
const fb = adm0.features.filter((f) => KEEP.includes(f.properties.ADM0_A3)).map((f) => project(f, { c: f.properties.ADM0_A3 })).filter(Boolean);
const B = simp(ts.topology({ b: { type: "FeatureCollection", features: fb } }, 4e5), 0.6), gb = B.objects.b.geometries;

const states = {};
for (const [id, name, seat] of SUB) {
  const gs = byId[id]; if (!gs) { console.log("MISSING", id); continue; }
  const f = { type: "Feature", geometry: tc.merge(A, gs) };
  const [[x0, y0], [x1, y1]] = path.bounds(f), polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
  const bb = path.bounds({ type: "Feature", geometry: big });
  states[id] = { name, capital: seat, sub: seat ? `Capital: ${seat}` : "Federal city", anchor: path.centroid(big).map((v) => +v.toFixed(1)),
    bbox: [x0, y0, x1, y1].map((v) => +v.toFixed(1)), main: bb.flat().map((v) => +v.toFixed(1)), d: r1(path(f)) };
}
const gsA = A.objects.a.geometries, nb = tc.neighbors(gsA), adj = {};
gsA.forEach((g, i) => { const a = g.properties.id; adj[a] ||= new Set(); nb[i].forEach((j) => { const b = gsA[j].properties.id; if (b !== a) adj[a].add(b); }); });
const NCOL = 6, order = Object.keys(states).sort((a, b) => adj[b].size - adj[a].size);
for (const id of order) { const used = new Set([...adj[id]].map((n) => states[n].color)); let c = [...id].reduce((s, ch) => s * 7 + ch.charCodeAt(0), 0) % NCOL; while (used.has(c)) c = (c + 1) % NCOL; states[id].color = c; }
const rus = gb.filter((g) => g.properties.c === "RUS");
const out = {
  states,
  usaLand: r1(path(tc.merge(B, rus))),
  stateLines: r1(path(tc.mesh(A, A.objects.a, (a, b) => a !== b && a.properties.id !== b.properties.id))),
  national: r1(path(tc.mesh(B, B.objects.b, (a, b) => a.properties.c !== b.properties.c))),
  coast: r1(path(tc.mesh(B, B.objects.b, (a, b) => a === b))),
  provLines: "",
};
out.landBox = path.bounds(tc.merge(B, rus)).flat().map((v) => +v.toFixed(1));
fs.writeFileSync("/home/user/claude-shorts-/remotion/src/wydk/russia_map.json", JSON.stringify(out));
console.log(Object.keys(states).length, (JSON.stringify(out).length / 1024).toFixed(0) + "KB", "land", out.landBox,
  "conflicts:", Object.keys(states).flatMap((a) => [...adj[a]].filter((b) => states[b].color === states[a].color).map((b) => a + b)).join(",") || "none");
const grp = (a, b) => SUB.slice(a, b).map((s) => states[s[0]].main).reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]);
console.log("G1", grp(0, 29), "G2", grp(29, 54), "G3", grp(54, 75), "G4", grp(75, 83));
