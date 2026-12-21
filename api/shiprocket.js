/* Sends one order from the admin panel to Shiprocket as a new order
   (customer name, address, pincode, phone, watches, COD / Prepaid amount).
   It only creates the order: choosing a courier and "Ship Now" (which spends
   the Shiprocket wallet) stay in Shiprocket.

   One-time setup, in Vercel → Project → Settings → Environment Variables:
     SHIPROCKET_EMAIL     the Shiprocket API user's email
     SHIPROCKET_PASSWORD  the Shiprocket API user's password
   Optional:
     SHIPROCKET_PICKUP    pickup location name (default: the primary one in Shiprocket)
     SHIPROCKET_WEIGHT    parcel weight in kg (default 0.5)
     SHIPROCKET_SIZE      parcel size in cm, L x B x H (default 15x10x8)
   Only a logged-in admin of the shop can call this. */
const SB_URL = "https://duqhkbfgcjtgehsfgthm.supabase.co";
const SB_KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key, same as the website's
const SR = "https://apiv2.shiprocket.in/v1/external";

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

async function srFetch(path, token, opts = {}) {
  const r = await fetch(SR + path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...(opts.headers || {}) }
  });
  const text = await r.text();
  let j; try { j = JSON.parse(text); } catch (e) { j = { message: text.slice(0, 300) }; }
  if (!r.ok) {
    const errs = j.errors ? Object.entries(j.errors).map(([k, v]) => `${k}: ${[].concat(v).join(", ")}`).join("; ") : "";
    throw new Error(`Shiprocket: ${j.message || "HTTP " + r.status}${errs ? " (" + errs + ")" : ""}`);
  }
  return j;
}

async function placeFromPincode(pin) {
  try {
    const r = await withTimeout(fetch(`https://api.postalpincode.in/pincode/${pin}`), 5000);
    const j = await r.json();
    const po = j && j[0] && j[0].Status === "Success" && j[0].PostOffice && j[0].PostOffice[0];
    if (po) return { city: po.District || po.Block || po.Name, state: po.State };
  } catch (e) { /* fall back below */ }
  return { city: "", state: "" };
}

const istDate = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 16).replace("T", " ");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  try {
    /* 1. Only the shop's admin may send orders */
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ error: "Please log in to the admin panel again." });
    const sbH = { apikey: SB_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" };
    const adm = await fetch(`${SB_URL}/rest/v1/rpc/is_admin`, { method: "POST", headers: sbH, body: "{}" });
    if (!adm.ok || (await adm.json()) !== true) return res.status(403).json({ error: "Only the shop admin can do this. Log in again." });

    /* 2. Read the order from the database (not from the browser) */
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const id = parseInt(body.orderId, 10);
    if (!id) return res.status(400).json({ error: "Missing order" });
    const or = await fetch(`${SB_URL}/rest/v1/orders?id=eq.${id}&select=*`, { headers: sbH });
    const o = (await or.json())[0];
    if (!o) return res.status(404).json({ error: "Order not found" });

    /* 3. Shiprocket login */
    const email = process.env.SHIPROCKET_EMAIL, password = process.env.SHIPROCKET_PASSWORD;
    if (!email || !password) return res.status(500).json({ error: "Shiprocket is not connected yet: add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in Vercel → Settings → Environment Variables, then redeploy.", setup: true });
    const login = await srFetch("/auth/login", null, { method: "POST", body: JSON.stringify({ email, password }) });
    const srToken = login.token;
    if (!srToken) throw new Error("Shiprocket login failed. Check the API user email and password.");

    /* 4. Pickup location */
    let pickup = process.env.SHIPROCKET_PICKUP;
    if (!pickup) {
      const pk = await srFetch("/settings/company/pickup", srToken);
      const list = (pk.data && pk.data.shipping_address) || [];
      const pl = list.find(a => +a.is_primary_location === 1) || list[0];
      if (!pl) throw new Error("Add a pickup address in Shiprocket first (Settings → Pickup Addresses).");
      pickup = pl.pickup_location;
    }

    /* 5. Build the order */
    const place = await placeFromPincode(o.pincode);
    const nameParts = String(o.name || "").trim().split(/\s+/);
    const items = (Array.isArray(o.items) ? o.items : []).map((it, i) => {
      const nm = String(it.name || "Watch");
      const code = ((nm.match(/^\[([^\]]{1,30})\]/) || [])[1] || "").replace(/[^A-Za-z0-9-]+/g, "-").replace(/^-|-$/g, "");
      return {
        name: nm.slice(0, 100),
        sku: (code || it.id || `item-${i + 1}`) + (it.color ? "-" + String(it.color).replace(/\W+/g, "").slice(0, 12) : ""),
        units: Math.max(1, Number(it.qty) || 1),
        selling_price: Number(it.price) || 0
      };
    });
    const subTotal = items.reduce((s, it) => s + it.selling_price * it.units, 0);
    const delivery = Number(o.delivery) || 0;
    const discount = Math.max(0, subTotal + delivery - (Number(o.total) || 0));
    const [L, B, H] = String(process.env.SHIPROCKET_SIZE || "15x10x8").split(/[x×*, ]+/).map(Number);
    const payload = {
      order_id: `WK-${o.id}`,
      order_date: istDate(),
      pickup_location: pickup,
      billing_customer_name: nameParts[0] || "Customer",
      billing_last_name: nameParts.slice(1).join(" "),
      billing_address: String(o.address || "").replace(/\s+/g, " ").trim(),
      billing_city: place.city || "NA",
      billing_pincode: String(o.pincode),
      billing_state: place.state || "Kerala",
      billing_country: "India",
      billing_phone: String(o.phone),
      ...(o.email ? { billing_email: o.email } : {}),
      shipping_is_billing: true,
      order_items: items,
      payment_method: o.payment === "UPI" ? "Prepaid" : "COD",
      shipping_charges: delivery,
      total_discount: discount,
      sub_total: subTotal,
      length: L || 15, breadth: B || 10, height: H || 8,
      weight: Number(process.env.SHIPROCKET_WEIGHT) || 0.5
    };

    /* 6. Create it in Shiprocket */
    const out = await srFetch("/orders/create/adhoc", srToken, { method: "POST", body: JSON.stringify(payload) });
    if (!out.order_id) throw new Error("Shiprocket: " + (out.message || JSON.stringify(out).slice(0, 200)));
    return res.status(200).json({ ok: true, sr_order_id: out.order_id, shipment_id: out.shipment_id, status: out.status, city: place.city, state: place.state });
  } catch (e) {
    return res.status(500).json({ error: e.message || String(e) });
  }
};
