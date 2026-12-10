// lon/lat of every pixel of the India satellite plate (inverse of the map projection in make_india_map.mjs)
// plate: world x -1300..1500, y -1300..1700 at 1.6 px/unit
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo");
const proj = d3.geoConicEqualArea().parallels([12, 28]).rotate([-80, 0]).center([0, 22]).scale(2300).translate([0, 0]);
const [X0, Y0, X1, Y1, S] = [-1300, -1300, 1500, 1700, 1.6];
const w = Math.round((X1 - X0) * S), h = Math.round((Y1 - Y0) * S), out = new Float32Array(w * h * 2);
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const ll = proj.invert([X0 + (i + .5) / S, Y0 + (j + .5) / S]); out[(j * w + i) * 2] = ll ? ll[0] : NaN; out[(j * w + i) * 2 + 1] = ll ? ll[1] : NaN; }
fs.writeFileSync("/home/user/wydk/india/sat/grid.f32", Buffer.from(out.buffer));
console.log(w, h);
