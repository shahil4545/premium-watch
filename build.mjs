/* Cloudflare Pages build: copies the site to dist/ and puts the shop's photos and videos next to it,
   so customers download them from Cloudflare and not from Supabase.
   Files already on the live Cloudflare site are taken from there; only new ones are read from Supabase. */
import { mkdir, writeFile, cp, rm } from "node:fs/promises";
const SB = process.env.SB_URL || "https://duqhkbfgcjtgehsfgthm.supabase.co";
const KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key, same as the website's
const LIVE = (process.env.LIVE_SITE || "").replace(/\/$/, ""); // eg. https://premium-watch.pages.dev
const STORE = SB + "/storage/v1/object/public/photos/", MAX = 25 * 1024 * 1024, OUT = "dist";
const SITE = ["index.html", "product.html", "reels.html", "women.html", "admin.html", "app.html", "shop.js", "style.css",
  "admin-style.css", "admin-sw.js", "admin-view.js", "admin.webmanifest", "img"];

await rm(OUT, { recursive: true, force: true });
for (const d of ["m", "v", "pv"]) await mkdir(`${OUT}/${d}`, { recursive: true });
for (const f of SITE) await cp(f, `${OUT}/${f}`, { recursive: true });
await writeFile(`${OUT}/404.html`, `<!DOCTYPE html><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>Page not found</title><body style="background:#1a1317;color:#f4efe9;font-family:sans-serif;text-align:center;padding:60px 20px"><h1>Page not found</h1><p><a style="color:#f1d28a" href="/">Go to the shop</a></p>`);
await writeFile(`${OUT}/_headers`, ["/m/*", "/v/*", "/pv/*"].map(p => `${p}\n  Cache-Control: public, max-age=31536000\n`).join(""));
await writeFile(`${OUT}/_routes.json`, JSON.stringify({ version: 1, include: ["/api/*", "/photo/*"], exclude: [] }));

const get = async p => { const r = await fetch(`${SB}/rest/v1/${p}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } }); if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.json(); };
const text = JSON.stringify([await get("products?select=photos,variants&active=eq.true"), await get("settings?select=data&id=eq.1")]);
const files = new Map();
for (const u of new Set(text.match(/https:\/\/[^"\\?#]+|http:\/\/127[^"\\?#]+/g) || [])) {
  if (!u.startsWith(STORE)) continue;
  const path = u.slice(STORE.length); let m;
  if (m = path.match(/^products\/([\w-]+\.(?:jpe?g|png|webp|avif|gif))$/i)) files.set(`m/${m[1]}`, { u, kind: "image/" });
  else if (m = path.match(/^(home|reels|reviews)\/([\w-]+\.(?:mp4|webm|mov|m4v))$/i)) files.set(`v/${m[1]}-${m[2]}`, { u, kind: "video/" });
}
let sharp = null; try { sharp = (await import("sharp")).default; } catch (e) { console.warn("sharp is missing: WhatsApp previews use the original photos"); }
const load = async (u, kind) => { try { const r = await fetch(u); return r.ok && (r.headers.get("content-type") || "").startsWith(kind) ? Buffer.from(await r.arrayBuffer()) : null; } catch (e) { return null; } };
const n = { live: 0, supabase: 0, skipped: 0, bytes: 0 }, queue = [...files];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const [name, { u, kind }] = queue.shift();
    let b = LIVE && await load(`${LIVE}/${name}`, kind); if (b) n.live++; else { b = await load(u, kind); if (b) n.supabase++; }
    if (!b || b.length > MAX) { n.skipped++; console.warn("not copied (the site shows it from Supabase):", name, b ? `${(b.length / 1048576).toFixed(1)} MB` : "download failed"); continue; }
    n.bytes += b.length; await writeFile(`${OUT}/${name}`, b);
    if (sharp && kind === "image/") try {
      await sharp(b).rotate().resize(640, 640, { fit: "cover" }).flatten({ background: "#ffffff" }).jpeg({ quality: 78 }).toFile(`${OUT}/pv/${name.slice(2)}.jpg`);
    } catch (e) { console.warn("no preview for", name); }
  }
}));
console.log(`photos and videos: ${n.live} from the live site, ${n.supabase} from Supabase, ${n.skipped} not copied, ${(n.bytes / 1048576).toFixed(0)} MB`);
