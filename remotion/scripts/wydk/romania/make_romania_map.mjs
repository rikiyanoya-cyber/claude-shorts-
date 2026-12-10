// Geometry for the Romania county-tour map: the 41 counties + Bucharest (Natural Earth 10m admin-1, public domain), neighbours from admin-0 for national borders.
// out: claude-shorts-/remotion/src/wydk/romania_map.json
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo"), gp = require("d3-geo-projection"), ts = require("topojson-server"), tsi = require("topojson-simplify"), tc = require("topojson-client");
const adm1 = JSON.parse(fs.readFileSync("/home/user/wydk/kit/ne_10m_admin_1_states_provinces.geojson"));
const adm0 = JSON.parse(fs.readFileSync("/home/user/wydk/india/ne_10m_admin_0_countries_ind.geojson"));

const proj = d3.geoConicEqualArea().parallels([44, 47]).rotate([-25, 0]).center([0, 45.9]).scale(9500).translate([0, 0])
  .clipExtent([[-1600, -1600], [1600, 2000]]);
const P = (lon, lat) => proj([lon, lat]).map((v) => +v.toFixed(1));
const project = (f, props) => { const g = gp.geoProject(f, proj); return g.geometry && g.geometry.coordinates.length ? { type: "Feature", properties: props, geometry: g.geometry } : null; };
const simp = (topo, a) => { topo = tsi.presimplify(topo, tsi.planarTriangleArea); topo = tsi.simplify(topo, a); return tsi.filter(topo, tsi.filterWeight(topo, 0.6)); };
const r1 = (d) => d ? d.replace(/(\.\d)\d+/g, "$1") : "";
const path = d3.geoPath(null);

const fa = adm1.features.filter((f) => f.properties.adm0_a3 === "ROU").map((f) => project(f, { id: f.properties.iso_3166_2.slice(3) })).filter(Boolean);
let A = simp(ts.topology({ a: { type: "FeatureCollection", features: fa } }, 2e5), 0.15);
const byId = {}; for (const g of A.objects.a.geometries) (byId[g.properties.id] ||= []).push(g);
const KEEP = ["ROU", "HUN", "UKR", "MDA", "BGR", "SRB", "SVK", "POL", "BLR", "HRV", "BIH", "MNE", "KOS", "MKD", "ALB", "GRC", "TUR", "AUT", "SVN", "RUS"];
const fb = adm0.features.filter((f) => KEEP.includes(f.properties.ADM0_A3)).map((f) => project(f, { c: f.properties.ADM0_A3 })).filter(Boolean);
const B = simp(ts.topology({ b: { type: "FeatureCollection", features: fb } }, 2e5), 0.15), gb = B.objects.b.geometries;

const SEAT = {
  AB: ["Alba", "Alba Iulia", 23.58, 46.07], AR: ["Arad", "Arad", 21.31, 46.18], AG: ["Arges", "Pitesti", 24.87, 44.86], BC: ["Bacau", "Bacau", 26.91, 46.57],
  BH: ["Bihor", "Oradea", 21.92, 47.07], BN: ["Bistrita-Nasaud", "Bistrita", 24.50, 47.13], BT: ["Botosani", "Botosani", 26.67, 47.75], BV: ["Brasov", "Brasov", 25.59, 45.65],
  BR: ["Braila", "Braila", 27.96, 45.27], BZ: ["Buzau", "Buzau", 26.82, 45.15], CS: ["Caras-Severin", "Resita", 21.89, 45.30], CL: ["Calarasi", "Calarasi", 27.33, 44.20],
  CJ: ["Cluj", "Cluj-Napoca", 23.60, 46.77], CT: ["Constanta", "Constanta", 28.63, 44.17], CV: ["Covasna", "Sfantu Gheorghe", 25.79, 45.86], DB: ["Dambovita", "Targoviste", 25.46, 44.93],
  DJ: ["Dolj", "Craiova", 23.80, 44.32], GL: ["Galati", "Galati", 28.05, 45.44], GR: ["Giurgiu", "Giurgiu", 25.97, 43.90], GJ: ["Gorj", "Targu Jiu", 23.27, 45.04],
  HR: ["Harghita", "Miercurea Ciuc", 25.80, 46.36], HD: ["Hunedoara", "Deva", 22.90, 45.88], IL: ["Ialomita", "Slobozia", 27.37, 44.56], IS: ["Iasi", "Iasi", 27.60, 47.16],
  IF: ["Ilfov", "Buftea", 25.95, 44.56], MM: ["Maramures", "Baia Mare", 23.58, 47.66], MH: ["Mehedinti", "Drobeta-Turnu Severin", 22.66, 44.63], MS: ["Mures", "Targu Mures", 24.56, 46.54],
  NT: ["Neamt", "Piatra Neamt", 26.37, 46.93], OT: ["Olt", "Slatina", 24.37, 44.43], PH: ["Prahova", "Ploiesti", 26.02, 44.94], SM: ["Satu Mare", "Satu Mare", 22.89, 47.79],
  SJ: ["Salaj", "Zalau", 23.06, 47.19], SB: ["Sibiu", "Sibiu", 24.15, 45.80], SV: ["Suceava", "Suceava", 26.25, 47.65], TR: ["Teleorman", "Alexandria", 25.33, 43.97],
  TM: ["Timis", "Timisoara", 21.23, 45.75], TL: ["Tulcea", "Tulcea", 28.80, 45.18], VS: ["Vaslui", "Vaslui", 27.73, 46.64], VL: ["Valcea", "Ramnicu Valcea", 24.37, 45.10],
  VN: ["Vrancea", "Focsani", 27.18, 45.70], B: ["Bucharest", "", 26.10, 44.43],
};
const states = {}, merged = {};
for (const [id, gs] of Object.entries(byId)) {
  const f = { type: "Feature", geometry: tc.merge(A, gs) }; merged[id] = f;
  const [[x0, y0], [x1, y1]] = path.bounds(f), polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
  const [name, seat, lon, lat] = SEAT[id];
  states[id] = { name, capital: seat, sub: id === "B" ? "The capital" : `County seat: ${seat}`, cap: P(lon, lat), anchor: path.centroid(big).map((v) => +v.toFixed(1)), bbox: [x0, y0, x1, y1].map((v) => +v.toFixed(1)), d: r1(path(f)) };
}
// adjacency between merged counties (via the arcs they share)
const gsA = A.objects.a.geometries, nb = tc.neighbors(gsA), adj = {};
gsA.forEach((g, i) => { const a = g.properties.id; adj[a] ||= new Set(); nb[i].forEach((j) => { const b = gsA[j].properties.id; if (b !== a) adj[a].add(b); }); });
const NCOL = 6, order = Object.keys(states).sort((a, b) => adj[b].size - adj[a].size);
for (const id of order) { const used = new Set([...adj[id]].map((n) => states[n].color)); let c = (id.charCodeAt(0) * 7 + (id.charCodeAt(1) || 3)) % NCOL; while (used.has(c)) c = (c + 1) % NCOL; states[id].color = c; }
const hun = gb.filter((g) => g.properties.c === "ROU");
const out = {
  states,
  usaLand: r1(path(tc.merge(B, hun))),
  stateLines: r1(path(tc.mesh(A, A.objects.a, (a, b) => a !== b && a.properties.id !== b.properties.id))),
  national: r1(path(tc.mesh(B, B.objects.b, (a, b) => a.properties.c !== b.properties.c))),
  coast: r1(path(tc.mesh(B, B.objects.b, (a, b) => a === b))),
  provLines: "",
};
out.landBox = path.bounds(tc.merge(B, hun)).flat().map((v) => +v.toFixed(1));
fs.writeFileSync("/home/user/claude-shorts-/remotion/src/wydk/romania_map.json", JSON.stringify(out));
console.log(Object.keys(states).length, (JSON.stringify(out).length / 1024).toFixed(0) + "KB", "land", out.landBox,
  "conflicts:", Object.keys(states).flatMap((a) => [...adj[a]].filter((b) => states[b].color === states[a].color).map((b) => a + b)).join(",") || "none");
for (const ll of [[13, 53], [37, 35]]) console.log(ll, P(...ll));
