/* Vercel build: puts the site in dist/ and copies the shop's videos, unchanged, to dist/v/, so customers
   get them from Vercel and the Supabase data limit is not used up. It runs only when the site is deployed.
   A video added later plays from Supabase until the next deploy. A failed copy never stops the build. */
import { mkdir, writeFile, cp, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
const SB = process.env.SB_URL || "https://duqhkbfgcjtgehsfgthm.supabase.co";
const LIVE = process.env.LIVE_SITE || "https://www.watchkerala.in";
const KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key, same as the website's
const STORE = SB + "/storage/v1/object/public/photos/";
await rm("dist", { recursive: true, force: true }); await mkdir("dist/v", { recursive: true });
for (const f of ["index.html", "product.html", "reels.html", "women.html", "watches.html", "admin.html", "app.html", "shop.js", "style.css",
  "admin-style.css", "admin-sw.js", "admin-view.js", "admin.webmanifest", "img"]) await cp(f, "dist/" + f, { recursive: true });
const load = async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(60000) }); return r.ok && (r.headers.get("content-type") || "").startsWith("video/") ? Buffer.from(await r.arrayBuffer()) : null; } catch (e) { return null; } };
/* Home page carousel: a light 8-second preview and a still picture of each video (p1-<name>.mp4 / .jpg).
   The original video is not changed; it plays when the customer taps. */
let ffmpeg = "ffmpeg"; try { ffmpeg = (await import("ffmpeg-static")).default || ffmpeg; } catch (e) {}
const run = args => new Promise((ok, bad) => execFile(ffmpeg, ["-v", "error", "-y", ...args], { timeout: 90000 }, e => e ? bad(e) : ok()));
const preview = async name => {
  const src = "dist/v/" + name, out = "dist/v/p1-" + name.replace(/\.\w+$/, "");
  try {
    await run(["-i", src, "-t", "8", "-an", "-vf", "scale=540:-2", "-r", "30", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-maxrate", "1000k", "-bufsize", "2000k", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out + ".mp4"]);
    await run(["-ss", "0.1", "-i", src, "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "5", out + ".jpg"]);
    console.log("preview", name);
  } catch (e) { await rm(out + ".mp4", { force: true }); console.warn("no preview for", name, e.message.slice(0, 200)); }
};
try {
  const r = await fetch(`${SB}/rest/v1/settings?select=data&id=eq.1`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  const d = (await r.json())[0].data;
  for (const u of new Set([d.home_videos, d.reels, d.reviews].flat())) {
    if (typeof u !== "string" || !u.startsWith(STORE)) continue;
    const m = u.slice(STORE.length).match(/^(home|reels|reviews)\/([\w-]+\.(?:mp4|webm|mov|m4v))$/i); if (!m) continue;
    const name = `${m[1]}-${m[2]}`, b = await load(`${LIVE}/v/${name}`) || await load(u); /* the copy already on the site first */
    if (b) { await writeFile("dist/v/" + name, b); console.log("copied", name, (b.length / 1048576).toFixed(1) + " MB"); if (m[1] !== "reviews") await preview(name); } else console.warn("not copied", name);
  }
} catch (e) { console.warn("videos not copied:", e.message); }
