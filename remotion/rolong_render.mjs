// node rolong_render.mjs <CompositionId> out.mp4          -> video (no audio; the mix is muxed after)
// node rolong_render.mjs <CompositionId> --stills dir 30 300 ...
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import path from "path"; import fs from "fs"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url)); const [id, ...args] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER || null;
const chromiumOptions = process.env.REMOTION_GL ? { gl: process.env.REMOTION_GL } : {};   // e.g. REMOTION_GL=angle for MapLibre / WebGL
const concurrency = +(process.env.REMOTION_CONCURRENCY || 4);
const serveUrl = await bundle({ entryPoint: path.join(__dirname, "src", "index.ts") });
const composition = await selectComposition({ serveUrl, id, inputProps: {}, browserExecutable, chromiumOptions });
if (args[0] === "--stills") { fs.mkdirSync(args[1], { recursive: true });
  for (const f of args.slice(2).map(Number)) await renderStill({ serveUrl, composition, frame: f, output: path.join(args[1], `${f}.jpg`), imageFormat: "jpeg", jpegQuality: 85, browserExecutable, chromiumOptions });
} else await renderMedia({ serveUrl, composition, codec: "h264", crf: 18, outputLocation: args[0], ...(process.env.FRAMES ? { frameRange: process.env.FRAMES.split("-").map(Number) } : {}), browserExecutable, chromiumOptions, concurrency, muted: true });
console.log("done");
// each bundle is a ~1.7 GB copy of public/ in /tmp; leftovers filled the disk
fs.rmSync(serveUrl, { recursive: true, force: true });
