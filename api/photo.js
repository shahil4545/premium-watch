/* A watch photo as a small square JPG for the WhatsApp link preview: /api/photo?f=<path inside the shop's public storage>
   WhatsApp may skip AVIF files and photos that are too big, so api/p.js points here. */
const sharp = require("sharp");
const BASE = "https://duqhkbfgcjtgehsfgthm.supabase.co/storage/v1/object/public/";

module.exports = async (req, res) => {
  try {
    const f = String(req.query.f || "");
    const u = new URL(f, BASE);
    if (!f || !u.href.startsWith(BASE)) return res.status(400).send("bad request"); // only this shop's own photos
    const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
    if (!r.ok || !/^image\//.test(r.headers.get("content-type") || "")) return res.status(404).send("not found");
    const jpg = await sharp(Buffer.from(await r.arrayBuffer())).rotate()
      .resize(640, 640, { fit: "cover" }).flatten({ background: "#ffffff" }).jpeg({ quality: 78 }).toBuffer();
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=2592000");
    res.status(200).send(jpg);
  } catch (e) {
    console.error("photo", e);
    res.status(500).send("error");
  }
};
