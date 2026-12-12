/* Sends a phone notification ("New order") to the admin's devices.
   Called by the database right after an order is saved (see supabase/push.sql),
   and by the admin app's "Send test notification" button.
   Web Push (RFC 8291 encryption + RFC 8292 VAPID) with Node's own crypto — no packages needed. */
const crypto = require("crypto");

const b64u = buf => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
const PUSH_HOSTS = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|windows\.com|notify\.windows\.com)$/i;

function vapidHeader(endpoint, pub, jwk) {
  const aud = new URL(endpoint).origin;
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const body = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://www.watchkerala.in" }));
  const key = crypto.createPrivateKey({ key: jwk, format: "jwk" });
  const sig = crypto.sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${pub}`;
}

function encrypt(payload, p256dh, authSecret) {
  const uaPublic = unb64u(p256dh), auth = unb64u(authSecret);
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPublic);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", shared, auth,
    Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]), 32));
  const salt = crypto.randomBytes(16);
  const cek = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const c = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const ct = Buffer.concat([c.update(Buffer.concat([Buffer.from(payload), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, ct]);
}

const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");

function message(o) {
  const items = Array.isArray(o.items) ? o.items : [];
  const what = items.slice(0, 2).map(i => `${String(i.name || "Watch").slice(0, 40)} × ${Number(i.qty) || 1}`).join(", ")
    + (items.length > 2 ? ` +${items.length - 2} more` : "");
  return JSON.stringify({
    id: o.id || Date.now(),
    title: o.test ? "🔔 Test notification" : `🛍️ New Order – ${inr(o.total)}`,
    body: o.test ? "Notifications are working. New orders will show up like this."
      : `${String(o.name || "").slice(0, 40)} · ${what}${o.payment ? ` · ${String(o.payment).slice(0, 5)}` : ""}`,
    url: "/admin.html"
  });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  try {
    const { vapid, subs, order } = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    if (!vapid || !vapid.pub || !vapid.jwk || !Array.isArray(subs) || !order) return res.status(400).json({ error: "bad request" });
    const payload = message(order);
    const results = await Promise.all(subs.slice(0, 10).map(async s => {
      try {
        const host = new URL(s.endpoint).hostname;
        if (!PUSH_HOSTS.test(host)) return { ok: false, status: "bad endpoint" };
        const r = await fetch(s.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream", "Content-Encoding": "aes128gcm",
            TTL: "86400", Urgency: "high", Authorization: vapidHeader(s.endpoint, vapid.pub, vapid.jwk)
          },
          body: encrypt(payload, s.p256dh, s.auth)
        });
        return { ok: r.ok, status: r.status, gone: r.status === 404 || r.status === 410 };
      } catch (e) { return { ok: false, status: String(e.message || e).slice(0, 80) }; }
    }));
    res.status(200).json({ sent: results.filter(r => r.ok).length, results });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e).slice(0, 120) });
  }
};
