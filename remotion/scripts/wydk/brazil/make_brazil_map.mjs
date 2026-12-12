// Geometry for the Brazil state-song map: the 26 states + the Federal District (Natural Earth 10m admin-1, public domain), neighbours from admin-0 for national borders.
// out: claude-shorts-/remotion/src/wydk/brazil_map.json
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo"), gp = require("d3-geo-projection"), ts = require("topojson-server"), tsi = require("topojson-simplify"), tc = require("topojson-client");
const adm1 = JSON.parse(fs.readFileSync("/home/user/wydk/kit/ne_10m_admin_1_states_provinces.geojson"));
const adm0 = JSON.parse(fs.readFileSync("/home/user/wydk/india/ne_10m_admin_0_countries_ind.geojson"));

const proj = d3.geoConicEqualArea().parallels([-2, -22]).rotate([54, 0]).center([0, -14.2]).scale(2050).translate([0, 0])
  .clipExtent([[-1700, -1700], [1700, 2100]]);
const P = (lon, lat) => proj([lon, lat]).map((v) => +v.toFixed(1));
const project = (f, props) => { const g = gp.geoProject(f, proj); return g.geometry && g.geometry.coordinates.length ? { type: "Feature", properties: props, geometry: g.geometry } : null; };
const simp = (topo, a) => { topo = tsi.presimplify(topo, tsi.planarTriangleArea); topo = tsi.simplify(topo, a); return tsi.filter(topo, tsi.filterWeight(topo, 0.6)); };
const r1 = (d) => d ? d.replace(/(\.\d)\d+/g, "$1") : "";
const path = d3.geoPath(null);

const fa = adm1.features.filter((f) => f.properties.adm0_a3 === "BRA").map((f) => project(f, { id: f.properties.iso_3166_2.slice(3) })).filter(Boolean);
let A = simp(ts.topology({ a: { type: "FeatureCollection", features: fa } }, 2e5), 0.15);
const byId = {}; for (const g of A.objects.a.geometries) (byId[g.properties.id] ||= []).push(g);
const KEEP = ["BRA", "ARG", "URY", "PRY", "BOL", "PER", "COL", "VEN", "GUY", "SUR", "FRA", "ECU", "CHL"];
const fb = adm0.features.filter((f) => KEEP.includes(f.properties.ADM0_A3)).map((f) => project(f, { c: f.properties.ADM0_A3 })).filter(Boolean);
const B = simp(ts.topology({ b: { type: "FeatureCollection", features: fb } }, 2e5), 0.15), gb = B.objects.b.geometries;

const SEAT = {
  DF: ["Distrito Federal", "Brasília", -47.88, -15.79], GO: ["Goiás", "Goiânia", -49.26, -16.68], MG: ["Minas Gerais", "Belo Horizonte", -43.94, -19.92],
  RJ: ["Rio de Janeiro", "Rio de Janeiro", -43.2, -22.9], ES: ["Espírito Santo", "Vitória", -40.31, -20.32], SP: ["São Paulo", "São Paulo", -46.63, -23.55],
  PR: ["Paraná", "Curitiba", -49.27, -25.43], SC: ["Santa Catarina", "Florianópolis", -48.55, -27.6], RS: ["Rio Grande do Sul", "Porto Alegre", -51.23, -30.03],
  MS: ["Mato Grosso do Sul", "Campo Grande", -54.62, -20.47], MT: ["Mato Grosso", "Cuiabá", -56.1, -15.6], RO: ["Rondônia", "Porto Velho", -63.9, -8.76],
  AC: ["Acre", "Rio Branco", -67.81, -9.97], AM: ["Amazonas", "Manaus", -60.02, -3.12], RR: ["Roraima", "Boa Vista", -60.67, 2.82],
  PA: ["Pará", "Belém", -48.5, -1.46], AP: ["Amapá", "Macapá", -51.07, 0.03], TO: ["Tocantins", "Palmas", -48.33, -10.18],
  MA: ["Maranhão", "São Luís", -44.3, -2.53], PI: ["Piauí", "Teresina", -42.8, -5.09], CE: ["Ceará", "Fortaleza", -38.54, -3.72],
  RN: ["Rio Grande do Norte", "Natal", -35.21, -5.79], PB: ["Paraíba", "João Pessoa", -34.86, -7.12], PE: ["Pernambuco", "Recife", -34.88, -8.05],
  AL: ["Alagoas", "Maceió", -35.73, -9.65], SE: ["Sergipe", "Aracaju", -37.07, -10.91], BA: ["Bahia", "Salvador", -38.5, -12.97],
};
const states = {}, merged = {};
for (const [id, gs] of Object.entries(byId)) {
  const f = { type: "Feature", geometry: tc.merge(A, gs) }; merged[id] = f;
  const [[x0, y0], [x1, y1]] = path.bounds(f), polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
  const [name, seat, lon, lat] = SEAT[id];
  states[id] = { name, capital: seat, sub: id === "DF" ? "Home of the capital, Brasília" : `Capital: ${seat}`, cap: P(lon, lat), anchor: path.centroid(big).map((v) => +v.toFixed(1)), bbox: [x0, y0, x1, y1].map((v) => +v.toFixed(1)), d: r1(path(f)) };
}
// adjacency between merged counties (via the arcs they share)
const gsA = A.objects.a.geometries, nb = tc.neighbors(gsA), adj = {};
gsA.forEach((g, i) => { const a = g.properties.id; adj[a] ||= new Set(); nb[i].forEach((j) => { const b = gsA[j].properties.id; if (b !== a) adj[a].add(b); }); });
const NCOL = 6, order = Object.keys(states).sort((a, b) => adj[b].size - adj[a].size);
for (const id of order) { const used = new Set([...adj[id]].map((n) => states[n].color)); let c = (id.charCodeAt(0) * 7 + (id.charCodeAt(1) || 3)) % NCOL; while (used.has(c)) c = (c + 1) % NCOL; states[id].color = c; }
const hun = gb.filter((g) => g.properties.c === "BRA");
const out = {
  states,
  usaLand: r1(path(tc.merge(B, hun))),
  stateLines: r1(path(tc.mesh(A, A.objects.a, (a, b) => a !== b && a.properties.id !== b.properties.id))),
  national: r1(path(tc.mesh(B, B.objects.b, (a, b) => a.properties.c !== b.properties.c))),
  coast: r1(path(tc.mesh(B, B.objects.b, (a, b) => a === b))),
  provLines: "",
};
// frame on the mainland only (the Atlantic islands, Trindade and Fernando de Noronha, would shrink the view)
{ const m = tc.merge(B, hun), polys = m.type === "Polygon" ? [m.coordinates] : m.coordinates;
  const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
  out.landBox = path.bounds(big).flat().map((v) => +v.toFixed(1)); }
fs.writeFileSync("/home/user/claude-shorts-/remotion/src/wydk/brazil_map.json", JSON.stringify(out));
console.log(Object.keys(states).length, (JSON.stringify(out).length / 1024).toFixed(0) + "KB", "land", out.landBox,
  "conflicts:", Object.keys(states).flatMap((a) => [...adj[a]].filter((b) => states[b].color === states[a].color).map((b) => a + b)).join(",") || "none");
for (const ll of [[-82, 14], [-26, -42], [-74, 5], [-34, -34]]) console.log(ll, P(...ll));
