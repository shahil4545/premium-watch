/* /m/<file> — a watch photo from Supabase storage, kept in Vercel's cache.
   Each photo is read from Supabase once per region and then served from Vercel, which keeps the
   Supabase data use low. File names are never reused, so a photo can be cached for a year. */
const BASE = "https://duqhkbfgcjtgehsfgthm.supabase.co/storage/v1/object/public/photos/products/";
const MAX = 4 * 1024 * 1024; /* bigger files are sent straight to Supabase */

module.exports = async function handler(req, res) {
  const file = String((req.query && req.query.file) || "");
  if (!/^[A-Za-z0-9_-]+\.(jpe?g|png|webp|avif|gif)$/i.test(file)) { res.statusCode = 404; return res.end("Not found"); }
  const src = BASE + file;
  const direct = () => { res.statusCode = 302; res.setHeader("Location", src); res.setHeader("Cache-Control", "no-store"); res.end(); };
  try {
    const r = await fetch(src);
    const type = r.headers.get("content-type") || "";
    if (!r.ok || !type.startsWith("image/")) return direct();
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) return direct();
    res.statusCode = 200;
    res.setHeader("Content-Type", type);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Vercel-CDN-Cache-Control", "public, max-age=31536000");
    res.end(buf);
  } catch (e) { direct(); }
}
