/* Vercel build: puts the site in dist/ and copies the shop's videos, unchanged, to dist/v/, so customers
   get them from Vercel and the Supabase data limit is not used up. It runs only when the site is deployed.
   A video added later plays from Supabase until the next deploy. A failed copy never stops the build. */
import { mkdir, writeFile, cp, rm } from "node:fs/promises";
const SB = process.env.SB_URL || "https://duqhkbfgcjtgehsfgthm.supabase.co";
const LIVE = process.env.LIVE_SITE || "https://www.watchkerala.in";
const KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key, same as the website's
const STORE = SB + "/storage/v1/object/public/photos/";
await rm("dist", { recursive: true, force: true }); await mkdir("dist/v", { recursive: true });
for (const f of ["index.html", "product.html", "reels.html", "women.html", "admin.html", "app.html", "shop.js", "style.css",
  "admin-style.css", "admin-sw.js", "admin-view.js", "admin.webmanifest", "img"]) await cp(f, "dist/" + f, { recursive: true });
const load = async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(60000) }); return r.ok && (r.headers.get("content-type") || "").startsWith("video/") ? Buffer.from(await r.arrayBuffer()) : null; } catch (e) { return null; } };
try {
  const r = await fetch(`${SB}/rest/v1/settings?select=data&id=eq.1`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  const d = (await r.json())[0].data;
  for (const u of new Set([d.home_videos, d.reels, d.reviews].flat())) {
    if (typeof u !== "string" || !u.startsWith(STORE)) continue;
    const m = u.slice(STORE.length).match(/^(home|reels|reviews)\/([\w-]+\.(?:mp4|webm|mov|m4v))$/i); if (!m) continue;
    const name = `${m[1]}-${m[2]}`, b = await load(`${LIVE}/v/${name}`) || await load(u); /* the copy already on the site first */
    if (b) { await writeFile("dist/v/" + name, b); console.log("copied", name, (b.length / 1048576).toFixed(1) + " MB"); } else console.warn("not copied", name);
  }
} catch (e) { console.warn("videos not copied:", e.message); }
