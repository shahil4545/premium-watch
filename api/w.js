/* Photo link in the WhatsApp order message: /photo/watch-47 or /photo/watch-47/Red (see vercel.json)
   Shows only the photo of that watch (the chosen colour's photo if it has one). Read-only: no order or customer details here.
   WhatsApp reads the og: tags and shows the photo as the link preview. */
const merged = require("./_merged.js");
const SB_URL = "https://duqhkbfgcjtgehsfgthm.supabase.co";
const SB_KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key, same as the website's
const SITE = "https://www.watchkerala.in";
const STORE = SB_URL + "/storage/v1/object/public/";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

module.exports = async (req, res) => {
  const one = v => String(Array.isArray(v) ? v[0] : v || "").slice(0, 120);
  const [id, color] = merged(one(req.query.id), one(req.query.color));
  let p = null, failed = false;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/products?id=eq.${encodeURIComponent(id)}&select=name,price,photos,variants`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, signal: AbortSignal.timeout(5000) });
    if (r.ok) p = (await r.json())[0] || null; else failed = true;
  } catch (e) { failed = true; }

  const v = p && color && (Array.isArray(p.variants) ? p.variants : []).find(x => x && x.name === color);
  let photo = String(p && ((v && v.photos && v.photos[0]) || (p.photos && p.photos[0])) || "");
  if (photo && !/^https:\/\//i.test(photo)) photo = `${SITE}/${photo.replace(/^\/+/, "")}`;
  const preview = photo.startsWith(STORE) ? `${SITE}/api/photo?f=${encodeURIComponent(photo.slice(STORE.length))}` : photo; // small JPG
  const title = p ? `${p.name}${v ? ` – ${v.name}` : ""} – ₹${Number(p.price || 0).toLocaleString("en-IN")}` : "Kerala Watch";

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", photo ? "public, s-maxage=300" : "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Content-Security-Policy", "default-src 'none'; img-src https:; style-src 'unsafe-inline'"); // no scripts can run on this page
  res.status(photo ? 200 : failed ? 503 : 404).send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kerala Watch">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="watchkerala.in">
${photo ? `<meta property="og:image" content="${esc(preview)}">\n` : ""}${preview !== photo ? `<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:width" content="640">\n<meta property="og:image:height" content="640">\n` : ""}<style>html,body{height:100%;margin:0}body{background:#000;color:#fff;font:16px sans-serif;display:flex;align-items:center;justify-content:center}img{max-width:100%;max-height:100%;object-fit:contain}</style></head>
<body>${photo ? `<img src="${esc(photo)}" alt="${esc(title)}">` : `<p>${failed ? "Could not load the photo. Please try again." : "Photo not available"}</p>`}</body></html>`);
};
