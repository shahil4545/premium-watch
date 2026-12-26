/* /t/<file> — a tiny square picture (120px) of a watch photo, for the colour row on the shop cards;
   /c/<file> — card size (420 x 525), for the colours that change on a card by themselves. Kept in Vercel's cache. */
const sharp = require("sharp");
const BASE = "https://duqhkbfgcjtgehsfgthm.supabase.co/storage/v1/object/public/photos/products/";
module.exports = async (req, res) => {
  const file = String((req.query && req.query.file) || "");
  if (!/^[A-Za-z0-9_-]+\.(jpe?g|png|webp|avif|gif)$/i.test(file)) return res.status(404).send("Not found");
  const card = req.query.s === "card";
  try {
    const r = await fetch(BASE + file, { signal: AbortSignal.timeout(8000) });
    if (!r.ok || !/^image\//.test(r.headers.get("content-type") || "")) return res.status(404).send("Not found");
    const out = await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize(card ? 420 : 120, card ? 525 : 120, { fit: "cover" }).webp({ quality: card ? 78 : 72 }).toBuffer();
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Vercel-CDN-Cache-Control", "public, max-age=31536000");
    res.status(200).send(out);
  } catch (e) { res.status(500).send("error"); }
};
