/* Sends the "New order" phone notification (same as api/notify-order.js, written with WebCrypto for Cloudflare).
   Called by the database right after an order is saved (supabase/push.sql) and by "Send test notification" in the admin app. */
const enc = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const PUSH_HOSTS = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|windows\.com|notify\.windows\.com)$/i;

async function vapidHeader(endpoint, pub, jwk) {
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://www.watchkerala.in" })));
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${pub}`;
}
async function hkdf(ikm, salt, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
export async function encrypt(payload, p256dh, authSecret) {
  const uaPublic = unb64u(p256dh), auth = unb64u(authSecret), alg = { name: "ECDH", namedCurve: "P-256" };
  const pair = await crypto.subtle.generateKey(alg, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const peer = await crypto.subtle.importKey("raw", uaPublic, alg, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, pair.privateKey, 256));
  const ikm = await hkdf(shared, auth, cat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(payload), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPublic.length]), asPublic, ct);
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

export async function onRequestPost({ request }) {
  try {
    const { vapid, subs, order } = await request.json();
    if (!vapid || !vapid.pub || !vapid.jwk || !Array.isArray(subs) || !order) return Response.json({ error: "bad request" }, { status: 400 });
    const payload = message(order);
    const results = await Promise.all(subs.slice(0, 10).map(async s => {
      try {
        if (!PUSH_HOSTS.test(new URL(s.endpoint).hostname)) return { ok: false, status: "bad endpoint" };
        const r = await fetch(s.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream", "Content-Encoding": "aes128gcm", TTL: "86400", Urgency: "high",
            Authorization: await vapidHeader(s.endpoint, vapid.pub, vapid.jwk) },
          body: await encrypt(payload, s.p256dh, s.auth)
        });
        return { ok: r.ok, status: r.status, gone: r.status === 404 || r.status === 410 };
      } catch (e) { return { ok: false, status: String(e.message || e).slice(0, 80) }; }
    }));
    return Response.json({ sent: results.filter(r => r.ok).length, results });
  } catch (e) {
    return Response.json({ error: String(e.message || e).slice(0, 120) }, { status: 500 });
  }
}
