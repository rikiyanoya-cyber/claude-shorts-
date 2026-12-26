// node stills.mjs outdir t1 t2 ... : a few frames of SamuraiLong at half size, one browser
import { bundle } from "@remotion/bundler"; import { selectComposition, renderStill, openBrowser } from "@remotion/renderer"; import path from "path";
const [out, ...ts] = process.argv.slice(2), root = "/home/user/claude-shorts-/remotion", exe = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: "/home/user/wydk/longform/samurai/pub", symlinkPublicDir: true });
const b = await openBrowser("chrome", { browserExecutable: exe }); const c = await selectComposition({ serveUrl, id: "SamuraiLong", puppeteerInstance: b, browserExecutable: exe });
for (const t of ts) { try { await renderStill({ composition: c, serveUrl, output: `${out}/${String(Math.round(+t * 100)).padStart(6, "0")}.jpg`, imageFormat: "jpeg", frame: Math.min(c.durationInFrames - 1, Math.round(+t * 30)), scale: .5, puppeteerInstance: b, browserExecutable: exe }); } catch (e) { console.log(t, String(e).slice(0, 300)); } }
await b.close({ silent: true });
