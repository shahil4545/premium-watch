/* Link used in the WhatsApp order message: /api/p?id=watch-52&color=Red
   WhatsApp reads the tags below and shows the watch's photo, name and price as a preview.
   A person who taps the link goes straight to the normal product page. */
const merged = require("./_merged.js");
const SB_URL = "https://duqhkbfgcjtgehsfgthm.supabase.co";
const SB_KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key, same as the website's
const SITE = "https://www.watchkerala.in";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

module.exports = async (req, res) => {
  const one = v => String(Array.isArray(v) ? v[0] : v || "").slice(0, 120);
  const [id, color] = merged(one(req.query.id), one(req.query.color));
  const target = `/product.html?id=${encodeURIComponent(id)}${color ? `&color=${encodeURIComponent(color)}` : ""}`;
  let p = null;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/products?id=eq.${encodeURIComponent(id)}&active=eq.true&select=*`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, signal: AbortSignal.timeout(5000) });
    if (r.ok) p = (await r.json())[0] || null;
  } catch (e) { /* no preview, but the link still opens the watch */ }

  const v = p && color && (Array.isArray(p.variants) ? p.variants : []).find(x => x && x.name === color);
  let photo = p && ((v && v.photos && v.photos[0]) || (p.photos && p.photos[0])) || "";
  const store = SB_URL + "/storage/v1/object/public/";
  if (photo.startsWith(store)) photo = `${SITE}/api/photo?f=${encodeURIComponent(photo.slice(store.length))}`; // small JPG
  else if (photo && !/^https:/i.test(photo)) photo = `${SITE}/${photo.replace(/^\//, "")}`;
  const title = p ? `${p.name}${v ? ` – ${v.name}` : ""} – ₹${Number(p.price || 0).toLocaleString("en-IN")}` : "Premium Watch Kerala";

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", p ? "public, s-maxage=300" : "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  res.status(200).send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Premium Watch">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="watchkerala.in">
${photo ? `<meta property="og:image" content="${esc(photo)}">\n${photo.includes("/api/photo?") ? `<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:width" content="640">\n<meta property="og:image:height" content="640">\n` : ""}` : ""}</head>
<body style="background:#1a1418;color:#fff;font-family:sans-serif;text-align:center;padding:40px">
<a href="${esc(target)}" id="go" style="color:#dcb872">Open the watch</a>
<script>location.replace(document.getElementById("go").href)</script>
</body></html>`);
};
