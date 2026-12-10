// Projects the 50 US states (Natural Earth 10m admin-1, public domain) for the state-tour song map.
// Real positions: Alaska and Hawaii stay where they are (no inset), so the camera flies out to them.
// out: claude-shorts-/remotion/src/wydk/usa_map.json  {states:{XX:{name,capital,d,cap,anchor,bbox,color}}, land:[d], dc}
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/world-shorts/package.json");
const d3 = require("d3-geo");
const KIT = "/home/user/wydk/kit";
const adm1 = JSON.parse(fs.readFileSync(`${KIT}/ne_10m_admin_1_states_provinces.geojson`));
const adm0 = JSON.parse(fs.readFileSync(`${KIT}/ne_50m_admin_0_countries.geojson`));

// equal-area conic, lower 48 about 2000 units wide
const proj = d3.geoConicEqualArea().parallels([29.5, 45.5]).rotate([98, 0]).center([0, 38]).scale(2300).translate([0, 0]);
const clip = d3.geoIdentity().clipExtent([[-3200, -2600], [1700, 1500]]);
const path = d3.geoPath({ stream: (s) => proj.stream(clip.stream(s)) });
const P = (lon, lat) => proj([lon, lat]).map((v) => +v.toFixed(1));

// drop vertices closer than tol to the last kept one (per ring), keeps files small
const thin = (d, tol) => d && d.split(/(?=[MZ])/).filter((s) => s !== "Z").map((ring) => {
  const pts = ring.replace(/^M/, "").split("L").map((p) => p.split(",").map(Number));
  const out = [pts[0]];
  for (const p of pts.slice(1)) { const q = out[out.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= tol) out.push(p); }
  return out.length < 3 ? "" : "M" + out.map((p) => p.map((v) => v.toFixed(1)).join(",")).join("L") + "Z";
}).join("");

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
// where the hero lands when the centroid of the biggest piece is awkward (lon, lat)
const ANCHOR = { MI: [-84.7, 43.4], MD: [-77.2, 39.45], FL: [-81.6, 28.3], LA: [-92.4, 31.0], AK: [-151, 64], HI: [-155.5, 19.7], MA: [-71.9, 42.35],
  VA: [-78.6, 37.6], NY: [-75.2, 42.9], KY: [-85.4, 37.5], TN: [-86.4, 35.85], ID: [-114.6, 43.8], CA: [-119.7, 37.2], NJ: [-74.55, 40.1], DE: [-75.5, 38.95], WV: [-80.6, 38.65], OK: [-97.3, 35.5] };

const states = {}, raw = {}; let dc = "";
for (const f of adm1.features.filter((f) => f.properties.adm0_a3 === "USA")) {
  const id = f.properties.postal, d = thin(path(f), id === "RI" || id === "DE" || id === "DC" ? .35 : .9);
  if (id === "DC") { dc = d; continue; }
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  let anchor = ANCHOR[id] ? P(...ANCHOR[id]) : null;
  if (!anchor) { // centroid of the largest polygon
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    const big = polys.map((c) => ({ type: "Polygon", coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
    anchor = path.centroid(big).map((v) => +v.toFixed(1));
  }
  raw[id] = path(f);
  states[id] = { name: f.properties.name, capital: CAP[id][0], cap: P(CAP[id][1], CAP[id][2]), anchor, bbox: [x0, y0, x1, y1].map((v) => +v.toFixed(1)), d };
}
// neighbours share border vertices: greedy colouring so touching states never get the same colour
const key = (x, y) => `${Math.round(x * 2)},${Math.round(y * 2)}`;
const owners = new Map();
for (const [id, s] of Object.entries(states)) for (const m of raw[id].matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) { const k = key(+m[1], +m[2]); if (!owners.has(k)) owners.set(k, new Set()); owners.get(k).add(id); }
const adj = Object.fromEntries(Object.keys(states).map((id) => [id, new Set()]));
for (const set of owners.values()) for (const a of set) for (const b of set) if (a !== b) adj[a].add(b);
const NCOL = 6; const ids = Object.keys(states).sort((a, b) => adj[b].size - adj[a].size);
for (const id of ids) { const used = new Set([...adj[id]].map((n) => states[n].color)); let c = (id.charCodeAt(0) + id.charCodeAt(1)) % NCOL; while (used.has(c)) c = (c + 1) % NCOL; states[id].color = c; }

const land = adm0.features.filter((f) => ["CAN", "MEX", "CUB", "BHS"].includes(f.properties.ADM0_A3)).map((f) => thin(path(f), 1.6)).filter(Boolean);
const out = { states, land, dc };
fs.writeFileSync("/home/user/claude-shorts-/remotion/src/wydk/usa_map.json", JSON.stringify(out));
console.log(Object.keys(states).length, (JSON.stringify(out).length / 1024).toFixed(0) + "KB", states.WA.anchor, states.ME.anchor, states.AK.bbox, states.HI.bbox,
  "adj VA:", [...adj.VA].join(","), "conflicts:", Object.keys(states).flatMap((a) => [...adj[a]].filter((b) => states[b].color === states[a].color).map((b) => a + b)).join(","));
