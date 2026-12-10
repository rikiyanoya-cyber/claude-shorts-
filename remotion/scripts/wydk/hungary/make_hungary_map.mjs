// Geometry for the Hungary county-tour map: the 19 counties + Budapest (Natural Earth 10m admin-1, public domain; its
// separate "urban county" cities are merged back into the county around them), neighbours from admin-0 for national borders.
// out: claude-shorts-/remotion/src/wydk/hungary_map.json
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo"), gp = require("d3-geo-projection"), ts = require("topojson-server"), tsi = require("topojson-simplify"), tc = require("topojson-client");
const adm1 = JSON.parse(fs.readFileSync("/home/user/wydk/kit/ne_10m_admin_1_states_provinces.geojson"));
const adm0 = JSON.parse(fs.readFileSync("/home/user/wydk/india/ne_10m_admin_0_countries_ind.geojson"));

const proj = d3.geoConicEqualArea().parallels([46, 48]).rotate([-19.5, 0]).center([0, 47.2]).scale(13000).translate([0, 0])
  .clipExtent([[-1400, -1500], [1400, 1500]]);
const P = (lon, lat) => proj([lon, lat]).map((v) => +v.toFixed(1));
const project = (f, props) => { const g = gp.geoProject(f, proj); return g.geometry && g.geometry.coordinates.length ? { type: "Feature", properties: props, geometry: g.geometry } : null; };
const simp = (topo, a) => { topo = tsi.presimplify(topo, tsi.planarTriangleArea); topo = tsi.simplify(topo, a); return tsi.filter(topo, tsi.filterWeight(topo, 0.6)); };
const r1 = (d) => d ? d.replace(/(\.\d)\d+/g, "$1") : "";
const path = d3.geoPath(null);

// urban counties -> the county they sit in
const URB = { SN: "GS", GY: "GS", SH: "VA", ZE: "ZA", NK: "ZA", VM: "VE", TB: "KE", SF: "FE", DU: "FE", KV: "SO", PS: "BA", SS: "TO", KM: "BK",
  ED: "PE", ST: "NO", EG: "HE", MI: "BZ", NY: "SZ", DE: "HB", SK: "JN", BC: "BE", SD: "CS", HV: "CS" };
const fa = adm1.features.filter((f) => f.properties.adm0_a3 === "HUN").map((f) => { const c = f.properties.iso_3166_2.slice(3); return project(f, { id: URB[c] || c }); }).filter(Boolean);
let A = simp(ts.topology({ a: { type: "FeatureCollection", features: fa } }, 2e5), 0.15);
// merge each county with its cities
const byId = {}; for (const g of A.objects.a.geometries) (byId[g.properties.id] ||= []).push(g);
const KEEP = ["HUN", "AUT", "SVK", "UKR", "ROU", "SRB", "HRV", "SVN", "CZE", "POL", "BIH", "MNE", "MDA", "DEU", "ITA", "KOS", "BLR"];
const fb = adm0.features.filter((f) => KEEP.includes(f.properties.ADM0_A3)).map((f) => project(f, { c: f.properties.ADM0_A3 })).filter(Boolean);
const B = simp(ts.topology({ b: { type: "FeatureCollection", features: fb } }, 2e5), 0.15), gb = B.objects.b.geometries;

const SEAT = {
  GS: ["Győr-Moson-Sopron", "Győr", 17.63, 47.68], VA: ["Vas", "Szombathely", 16.62, 47.23], ZA: ["Zala", "Zalaegerszeg", 16.84, 46.84],
  VE: ["Veszprém", "Veszprém", 17.91, 47.09], KE: ["Komárom-Esztergom", "Tatabánya", 18.40, 47.57], FE: ["Fejér", "Székesfehérvár", 18.41, 47.19],
  SO: ["Somogy", "Kaposvár", 17.80, 46.36], BA: ["Baranya", "Pécs", 18.23, 46.07], TO: ["Tolna", "Szekszárd", 18.70, 46.35],
  BK: ["Bács-Kiskun", "Kecskemét", 19.69, 46.91], PE: ["Pest", "Budapest", 19.04, 47.50], NO: ["Nógrád", "Salgótarján", 19.80, 48.10],
  HE: ["Heves", "Eger", 20.38, 47.90], BZ: ["Borsod-Abaúj-Zemplén", "Miskolc", 20.78, 48.10], SZ: ["Szabolcs-Szatmár-Bereg", "Nyíregyháza", 21.72, 47.95],
  HB: ["Hajdú-Bihar", "Debrecen", 21.63, 47.53], JN: ["Jász-Nagykun-Szolnok", "Szolnok", 20.20, 47.17], BE: ["Békés", "Békéscsaba", 21.10, 46.68],
  CS: ["Csongrád-Csanád", "Szeged", 20.15, 46.25], BU: ["Budapest", "", 19.04, 47.50],
};
const states = {}, merged = {};
for (const [id, gs] of Object.entries(byId)) {
  const f = { type: "Feature", geometry: tc.merge(A, gs) }; merged[id] = f;
  const [[x0, y0], [x1, y1]] = path.bounds(f), polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
  const [name, seat, lon, lat] = SEAT[id];
  states[id] = { name, capital: seat, sub: id === "BU" ? "The capital" : `County seat: ${seat}`, cap: P(lon, lat), anchor: path.centroid(big).map((v) => +v.toFixed(1)), bbox: [x0, y0, x1, y1].map((v) => +v.toFixed(1)), d: r1(path(f)) };
}
// adjacency between merged counties (via the arcs they share)
const gsA = A.objects.a.geometries, nb = tc.neighbors(gsA), adj = {};
gsA.forEach((g, i) => { const a = g.properties.id; adj[a] ||= new Set(); nb[i].forEach((j) => { const b = gsA[j].properties.id; if (b !== a) adj[a].add(b); }); });
const NCOL = 6, order = Object.keys(states).sort((a, b) => adj[b].size - adj[a].size);
for (const id of order) { const used = new Set([...adj[id]].map((n) => states[n].color)); let c = (id.charCodeAt(0) * 7 + id.charCodeAt(1)) % NCOL; while (used.has(c)) c = (c + 1) % NCOL; states[id].color = c; }
const hun = gb.filter((g) => g.properties.c === "HUN");
const out = {
  states,
  usaLand: r1(path(tc.merge(B, hun))),
  stateLines: r1(path(tc.mesh(A, A.objects.a, (a, b) => a !== b && a.properties.id !== b.properties.id))),
  national: r1(path(tc.mesh(B, B.objects.b, (a, b) => a.properties.c !== b.properties.c))),
  coast: r1(path(tc.mesh(B, B.objects.b, (a, b) => a === b))),
  provLines: "",
};
out.landBox = path.bounds(tc.merge(B, hun)).flat().map((v) => +v.toFixed(1));
fs.writeFileSync("/home/user/claude-shorts-/remotion/src/wydk/hungary_map.json", JSON.stringify(out));
console.log(Object.keys(states).length, (JSON.stringify(out).length / 1024).toFixed(0) + "KB", "land", out.landBox,
  "conflicts:", Object.keys(states).flatMap((a) => [...adj[a]].filter((b) => states[b].color === states[a].color).map((b) => a + b)).join(",") || "none");
for (const ll of [[12.5, 51.5], [26.5, 40.5], [12.5, 40.5], [26.5, 51.5]]) console.log(ll, P(...ll));
