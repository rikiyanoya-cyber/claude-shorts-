// lon/lat of every pixel of the Russia satellite plate (inverse of the map projection in make_russia_map.mjs)
// plate: world x -2100..1600, y -2200..1600 at 1.2 px/unit
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo");
const proj = d3.geoConicEqualArea().parallels([50, 70]).rotate([-100, 0]).center([0, 62]).scale(2300).translate([0, 0]);
const [X0, Y0, X1, Y1, S] = [-2100, -2200, 1600, 1600, 1.2];
const w = Math.round((X1 - X0) * S), h = Math.round((Y1 - Y0) * S), out = new Float32Array(w * h * 2);
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const ll = proj.invert([X0 + (i + .5) / S, Y0 + (j + .5) / S]); out[(j * w + i) * 2] = ll ? ll[0] : NaN; out[(j * w + i) * 2 + 1] = ll ? ll[1] : NaN; }
fs.writeFileSync("/home/user/wydk/russia/sat/grid.f32", Buffer.from(out.buffer));
console.log(w, h);
