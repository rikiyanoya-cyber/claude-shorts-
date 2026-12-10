// lon/lat of every pixel of the satellite plate, in the same projection as usa_map.json (inverse projection)
import fs from "fs";
import { createRequire } from "module";
const require = createRequire("/home/user/wydk/usa/node/package.json");
const d3 = require("d3-geo");
const proj = d3.geoConicEqualArea().parallels([29.5, 45.5]).rotate([98, 0]).center([0, 38]).scale(2300).translate([0, 0]);
const [X0, Y0, X1, Y1, S] = [-2700, -2000, 1500, 2000, 1.2];   // y to 2000 (lat ~-15) so a cover can fill the frame below Mexico
const w = Math.round((X1 - X0) * S), h = Math.round((Y1 - Y0) * S), out = new Float32Array(w * h * 2);
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const ll = proj.invert([X0 + (i + .5) / S, Y0 + (j + .5) / S]); out[(j * w + i) * 2] = ll ? ll[0] : NaN; out[(j * w + i) * 2 + 1] = ll ? ll[1] : NaN; }
fs.writeFileSync("/home/user/wydk/usa/sat/grid.f32", Buffer.from(out.buffer));
console.log(w, h);
