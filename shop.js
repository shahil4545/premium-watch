/* ====== PUT YOUR WHATSAPP NUMBER HERE (91 + 10 digits, no spaces) ====== */
const WHATSAPP_NUMBER = "919999999999";

/* ====== DATABASE (Supabase) — watches, companies and orders are all managed from the admin panel ====== */
const SB_URL = "https://duqhkbfgcjtgehsfgthm.supabase.co";
const SB_KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key — safe to share

/* If the database is unreachable (offline), the list below is shown.
   ====== COMPANIES (circle section) ======
   name : brand name (only brands you genuinely sell)
   logo : logo image path, eg. "img/logo-abc.png". If empty, the first letters of the name are shown.
*/
let companies = [
  { id:"company-1", name:"Company 1", logo:"" },
  { id:"company-2", name:"Company 2", logo:"" },
  { id:"company-3", name:"Company 3", logo:"" }
];

/* ====== PRODUCTS ======
   company : id from the companies list above
   id     : name used in the URL (product.html?id=...)
   photos : image paths of real photos, if you have them, eg. ["img/silver-1.jpg","img/silver-2.jpg"]
            If empty, a watch drawing is shown.
   specs  : only accurate details, eg. [["Dial size","42 mm"],["Strap","Stainless steel"]]
            If empty, the specs section is hidden.
*/
let products = [
  { id:"silver-chrono-steel",   company:"company-1", name:"Silver Chrono Steel",   price:999,  mrp:2499, badge:"Best Seller", dial:"#1b2a44", band:"#c9ccd1", photos:[], specs:[] },
  { id:"classic-brown-leather", company:"company-2", name:"Classic Brown Leather", price:799,  mrp:1999, badge:"New",         dial:"#3a2a1c", band:"#7a4a26", photos:[], specs:[] },
  { id:"black-sport-edition",   company:"company-3", name:"Black Sport Edition",   price:1299, mrp:2999, badge:"Hot",         dial:"#111114", band:"#222226", photos:[], specs:[] },
  { id:"royal-blue-dial",       company:"company-1", name:"Royal Blue Dial",       price:1499, mrp:3499, badge:"Premium",     dial:"#123a7a", band:"#c9ccd1", photos:[], specs:[] },
  { id:"maroon-gold-luxe",      company:"company-2", name:"Maroon Gold Luxe",      price:1199, mrp:2799, badge:"",            dial:"#5a1622", band:"#b8903c", photos:[], specs:[] },
  { id:"army-green-strap",      company:"company-3", name:"Army Green Strap",      price:899,  mrp:1999, badge:"",            dial:"#1f2a1c", band:"#4b5a35", photos:[], specs:[] },
  { id:"full-black-matte",      company:"company-1", name:"Full Black Matte",      price:1099, mrp:2499, badge:"",            dial:"#0c0c0e", band:"#151518", photos:[], specs:[] },
  { id:"two-tone-silver-gold",  company:"company-2", name:"Two-Tone Silver Gold",  price:1399, mrp:3199, badge:"Limited",     dial:"#e9e4d6", band:"#cfb06a", photos:[], specs:[] }
];

const MAX_QTY = 10;
// Stock: null = not counted (no limit); 0 = out of stock
// A colour can have its own count (variant.stock); a colour without one uses the watch's stock
const stockOf = (p, v) => {
  if (!p) return null;
  if (p.stock === 0) return 0;
  const c = v ? variantOf(p, v) : null;
  return c && c.stock != null ? c.stock : p.stock ?? null;
};
const maxQty = (p, v) => { const n = stockOf(p, v); return n != null ? Math.max(0, Math.min(MAX_QTY, n)) : MAX_QTY; };
const isSoldOut = (p, v) => !!p && stockOf(p, v) === 0;

/* ====== SHOP SETTINGS — change these from ⚙️ Settings in the admin panel ====== */
let S = {
  shop_name: "Premium Watch",
  whatsapp: WHATSAPP_NUMBER,
  topbar: "💵 Cash on Delivery Available · 🚚 All India Delivery Available",
  cod: true,
  upi: false, upi_id: "", upi_name: "",
  delivery_cod: 0, delivery_upi: 0, free_above: 0,
  cod_extra: 50, /* COD: extra charge for each watch after the first */
  delivery_days: "3–5 Days",
  c_phone: "", c_whatsapp: "", c_email: "", c_instagram: "", c_facebook: "", c_address: "", c_hours: "", c_support: "",
  _db: false
};
/* payment: "COD" | "UPI" */
const chargeFor = payment => Number(payment === "UPI" ? S.delivery_upi : S.delivery_cod) || 0;
/* count = number of watches. COD: base charge for the 1st watch + cod_extra for each extra watch */
/* One flat delivery charge for every order, however many watches (0 = no delivery charge).
   Set DELIVERY_CHARGE to null to use the delivery charges from the admin settings again. */
const DELIVERY_CHARGE = 99;
const deliveryFor = (sub, payment, count = 1) => {
  if (DELIVERY_CHARGE != null) return DELIVERY_CHARGE;
  const f = Number(S.free_above) || 0;
  let c = chargeFor(payment);
  if (payment !== "UPI" && c > 0) c += (Math.max(1, count) - 1) * (Number(S.cod_extra) || 0);
  return c > 0 && !(f > 0 && sub >= f) ? c : 0;
};
const countOf = items => items.reduce((n, i) => n + (Number(i.qty) || 0), 0);
function settingTexts() {
  const both = S.cod && S.upi, upiOnly = S.upi && !S.cod, f = Number(S.free_above) || 0;
  const cc = chargeFor("COD"), cu = chargeFor("UPI");
  const shown = both ? [cu, cc] : [upiOnly ? cu : cc];
  const c = Math.min(...shown);
  let ship = c === 0 && Math.max(...shown) === 0 ? "Free Delivery"
    : both && cu !== cc ? `Delivery ${inr(cu)} Prepaid · ${inr(cc)} COD`
    : `Delivery ${inr(shown[0])}`;
  if (f > 0 && ship !== "Free Delivery") ship += ` · Free above ${inr(f)}`;
  return {
    pay: both ? "Cash on Delivery / UPI" : upiOnly ? "UPI Payment" : "Cash on Delivery",
    payShort: both ? "💵 COD / UPI" : upiOnly ? "📲 UPI" : "💵 COD",
    payPlain: both ? "COD / UPI" : upiOnly ? "UPI" : "COD",
    ship,
    shipShort: ship === "Free Delivery" ? "🚚 Free" : `🚚 ${inr(c)}${both && cu !== cc ? "+" : ""}`,
    days: "⏱️ " + S.delivery_days, daysPlain: S.delivery_days,
    topbar: S.topbar
  };
}
/* Website texts edited in Admin → 🌐 Website (stored in settings.web).
   An element with data-w="key" shows S.web[key] (or its own text when that is empty);
   data-w-ph="key" does the same for an input's placeholder. Works for parts drawn later too. */
function applyWeb(root) {
  const w = (S && S.web) || {};
  const val = (k, def) => { const v = w[k]; return v != null && String(v).trim() !== "" ? String(v) : def; };
  (root || document).querySelectorAll("[data-w]").forEach(el => {
    if (el.dataset.wDef == null) el.dataset.wDef = el.textContent;
    const t = val(el.dataset.w, el.dataset.wDef);
    if (el.textContent !== t) el.textContent = t;
  });
  (root || document).querySelectorAll("[data-w-ph]").forEach(el => {
    if (el.dataset.wDef == null) el.dataset.wDef = el.placeholder;
    const t = val(el.dataset.wPh, el.dataset.wDef);
    if (el.placeholder !== t) el.placeholder = t;
  });
}
let webObs = null;
function watchWeb() {
  if (webObs || !window.MutationObserver || !document.body) return;
  let queued = false;
  webObs = new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; applyWeb(); }); });
  webObs.observe(document.body, { childList: true, subtree: true });
}
function applySettings() {
  applyWeb(); watchWeb();
  const t = settingTexts();
  document.querySelectorAll("[data-s]").forEach(el => { if (t[el.dataset.s] != null) el.textContent = t[el.dataset.s]; });
  const tb = document.querySelector(".topbar"); if (tb) tb.hidden = !S.topbar;
  /* top bar text slides sideways on a loop (the text is repeated so the loop is seamless) */
  if (tb && S.topbar) {
    const items = String(t.topbar).split(/\s*·\s*/).filter(Boolean);
    const one = () => items.map(x => { const s = document.createElement("span"); s.textContent = x; return s; });
    const track = document.createElement("div"); track.className = "tb-track";
    for (let k = 0; k < 6; k++) track.append(...one());
    tb.replaceChildren(track);
  }
  const words = String(S.shop_name || "").trim().split(/\s+/);
  document.querySelectorAll("a.logo").forEach(a => {
    a.textContent = words[0] || ""; if (words.length > 1) { const sp = document.createElement("span"); sp.textContent = words.slice(1).join(" "); a.append(sp); }
  });
  renderContact();
}

/* Contact Us cards — only the details filled in Admin → Settings are shown */
function renderContact() {
  const grid = document.getElementById("contactGrid"); if (!grid) return;
  const s = k => String(S[k] || "").trim();
  const digits = k => s(k).replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const ig = s("c_instagram").replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "");
  const fb = s("c_facebook");
  const items = [
    digits("c_phone") && ["📞", "Call Us", "+91 " + digits("c_phone"), "tel:+91" + digits("c_phone")],
    digits("c_whatsapp") && ["💬", "WhatsApp", "+91 " + digits("c_whatsapp"), "https://wa.me/91" + digits("c_whatsapp")],
    s("c_email") && ["✉️", "Email", s("c_email"), "mailto:" + s("c_email")],
    ig && ["📸", "Instagram", "@" + ig, "https://instagram.com/" + encodeURIComponent(ig)],
    /^https?:\/\//i.test(fb) && ["👍", "Facebook", fb.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""), fb],
    s("c_address") && ["📍", "Address", s("c_address"), "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s("c_address"))],
    s("c_hours") && ["🕘", "Working Hours", s("c_hours"), ""]
  ].filter(Boolean);
  grid.replaceChildren(...items.map(([icon, label, value, href]) => {
    const el = document.createElement(href ? "a" : "div");
    el.className = "contact-card";
    if (href) { el.href = href; if (/^https?:/.test(href)) { el.target = "_blank"; el.rel = "noopener"; } }
    const i = document.createElement("span"); i.className = "ci"; i.textContent = icon;
    const b = document.createElement("b"); b.textContent = label;
    const v = document.createElement("small"); v.textContent = value;
    el.append(i, b, v); return el;
  }));
  document.getElementById("contactBox").hidden = items.length === 0;
}

const sbHeaders = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };
async function sbGet(path) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: sbHeaders });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
/* Loads watches + companies from the database.
   All three requests run at the same time, and the last result is kept in the
   browser for a few minutes so moving between pages opens instantly. */
const CAT_KEY = "pw_catalog_v1", CAT_MAX_AGE = 5 * 60 * 1000;
/* Watch photos are shown through /m/<file> (api/m.js): Vercel keeps a copy, so Supabase data use stays low.
   If a photo fails to load that way, it is loaded straight from Supabase. The admin panel keeps the original links. */
const PHOTO_SRC = SB_URL + "/storage/v1/object/public/photos/products/";
const viaCache = u => typeof u === "string" && u.startsWith(PHOTO_SRC) && /^[\w-]+\.(jpe?g|png|webp|avif|gif)$/i.test(u.slice(PHOTO_SRC.length)) ? "/m/" + u.slice(PHOTO_SRC.length) : u;
document.addEventListener("error", e => {
  const i = e.target, s = i && i.tagName === "IMG" ? i.getAttribute("src") || "" : "";
  if (s.startsWith("/m/")) i.src = PHOTO_SRC + s.slice(3);
  else if (s.startsWith("/t/")) i.src = "/m/" + s.slice(3);
}, true);
function applyCatalog(c) {
  if (c.st && c.st[0]) S = { ...S, ...c.st[0].data, _db: true };
  if (c.cs && c.ps) {
    companies = c.cs;
    const codes = S.codes || {};
    products = c.ps.map(p => ({ ...p, code: String(p.code || codes[p.id] || "").replace(/[<>"'&`]/g, "").slice(0, 30), desc: p.description, photos: (p.photos || []).map(viaCache), specs: p.specs || [], variants: Array.isArray(p.variants) ? p.variants.filter(v => v && v.name).map(v => ({ ...v, photos: (v.photos || []).map(viaCache) })) : [] }));
  }
  if (document.body) { applyWeb(); watchWeb(); }
}
async function fetchCatalog() {
  const [st, cs, ps] = await Promise.all([
    sbGet("settings?select=data&id=eq.1").catch(() => null), /* no settings table — use defaults */
    sbGet("companies?select=id,name,logo&order=sort.asc,created_at.asc"),
    sbGet("products?select=*&active=eq.true&order=sort.asc,created_at.desc")
  ]);
  const c = { st, cs, ps, t: Date.now() };
  try { localStorage.setItem(CAT_KEY, JSON.stringify(c)); } catch (e) {}
  return c;
}
async function loadCatalog() {
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(CAT_KEY) || "null"); } catch (e) {}
  if (cached && Date.now() - cached.t < CAT_MAX_AGE) {
    applyCatalog(cached);
    fetchCatalog().catch(() => {}); /* refresh quietly for the next page */
    return;
  }
  try { applyCatalog(await fetchCatalog()); }
  catch (e) {
    if (cached) applyCatalog(cached);
    else console.warn("Catalog load failed, using built-in list", e);
  }
}
/* Saves the order to the database (visible in the admin panel) */
function saveOrder(v, items, total) {
  return fetch(`${SB_URL}/rest/v1/orders`, {
      method: "POST", keepalive: true,
      headers: { ...sbHeaders, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        name: v.name, address: v.address, pincode: v.pincode, phone: v.phone, total,
        ...(S._db ? { payment: v.payment, delivery: v.delivery } : {}),
        items: items.map(i => ({ id: i.p.id, name: itemName(i), price: i.p.price, qty: i.qty, ...(i.v ? { color: i.v } : {}) }))
      })
    }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); });
}
const waUrl = msg => `https://wa.me/${String(S.whatsapp || WHATSAPP_NUMBER).replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
const inr = n => "₹" + n.toLocaleString("en-IN");
const findProduct = id => products.find(p => p.id === id);

/* Watch drawing. view: "front" | "dial" (close-up) | "side" (angled) */
function watchSvg(p, view = "front") {
  const box = view === "dial" ? "40 70 120 120" : "0 0 200 260";
  const tilt = view === "side" ? `transform="translate(100 130) scale(.72 1) skewY(-6) translate(-100 -130)"` : "";
  return `
  <svg viewBox="${box}" aria-hidden="true"><g ${tilt}>
    <rect x="70" y="0" width="60" height="70" rx="10" fill="${p.band}"/>
    <rect x="70" y="190" width="60" height="70" rx="10" fill="${p.band}"/>
    <circle cx="100" cy="130" r="76" fill="#cfb06a"/>
    <circle cx="100" cy="130" r="64" fill="${p.dial}"/>
    <rect x="174" y="122" width="10" height="16" rx="3" fill="#cfb06a"/>
    <g stroke="#d4a84b" stroke-width="3" stroke-linecap="round">
      <line x1="100" y1="72" x2="100" y2="82"/><line x1="100" y1="178" x2="100" y2="188"/>
      <line x1="42" y1="130" x2="52" y2="130"/><line x1="148" y1="130" x2="158" y2="130"/>
    </g>
    <line x1="100" y1="130" x2="100" y2="94" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <line x1="100" y1="130" x2="126" y2="144" stroke="#d4a84b" stroke-width="3" stroke-linecap="round"/>
    <circle cx="100" cy="130" r="5" fill="#f1d28a"/>
  </g></svg>`;
}

/* Main image + gallery views for a product */
function productViews(p) {
  if (p.photos && p.photos.length) return p.photos.map((src, i) => `<img src="${src}" alt="${p.name}" decoding="async"${i ? ' loading="lazy"' : ""}>`);
  return ["front", "dial", "side"].map(v => watchSvg(p, v));
}
/* Colour variants: [{ name, color, photos: [] }] */
const variantOf = (p, name) => (p.variants || []).find(v => v.name === name);
function variantViews(p, name) {
  const v = variantOf(p, name);
  return v && v.photos && v.photos.length ? v.photos.map((src, i) => `<img src="${src}" alt="${p.name} – ${v.name}" decoding="async"${i ? ' loading="lazy"' : ""}>`) : productViews(p);
}
const itemName = i => (i.p.code ? `[${i.p.code}] ` : "") + (i.v ? `${i.p.name} (${i.v})` : i.p.name);
const cartKey = i => i.id + "|" + (i.v || "");

/* ====== CART (saved in the browser) ====== */
const CART_KEY = "pw_cart";
let memCart = [];
function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return memCart; }
}
function saveCart(c) {
  memCart = c;
  try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {}
  renderCart();
}
function addToCart(id, qty, v = "") {
  const c = getCart();
  const item = c.find(i => cartKey(i) === cartKey({ id, v }));
  const lim = maxQty(findProduct(id), v);
  if (lim < 1) return;
  if (item) item.qty = Math.min(lim, item.qty + qty); else c.push(v ? { id, qty: Math.min(lim, qty), v } : { id, qty: Math.min(lim, qty) });
  saveCart(c);
}
function setQty(key, qty) {
  let c = getCart();
  if (qty < 1) c = c.filter(i => cartKey(i) !== key);
  else c.forEach(i => { if (cartKey(i) === key) i.qty = Math.min(maxQty(findProduct(i.id), i.v), qty); });
  saveCart(c);
}
const cartItems = () => getCart().map(i => { const p = findProduct(i.id); return { ...i, p, qty: Math.min(i.qty, maxQty(p, i.v)) }; }).filter(i => i.p && i.qty > 0);
const cartTotal = () => cartItems().reduce((s, i) => s + i.p.price * i.qty, 0);

/* ====== ADDRESS FORM POPUP ====== */
const ADDR_KEY = "pw_address";
let pendingOrder = null;   // [{p, qty, v}]

/* When a box is filled correctly, its number (1–4) turns into a green tick */
const FIELD_OK = {
  name: v => v.length > 1,
  phone: v => /^[6-9]\d{9}$/.test(v),
  address: v => v.length > 7,
  pincode: v => /^[1-9]\d{5}$/.test(v)
};
function markFields() {
  const form = document.getElementById("orderForm");
  Object.keys(FIELD_OK).forEach(k => form[k].closest("label").classList.toggle("ok", FIELD_OK[k](form[k].value.trim())));
}

function mountOrderForm() {
  document.body.insertAdjacentHTML("beforeend", `
    <div class="modal-bg" id="orderModal" aria-hidden="true">
      <form class="modal" id="orderForm" novalidate>
        <div class="sheet-grip" aria-hidden="true"></div>
        <div class="modal-head"><div class="of-head"><h3 data-w="order_title">Your Address</h3><p>Fill these 4 boxes and tap Order Now</p></div><button type="button" class="x" id="orderClose" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        <div class="modal-body">
          <div class="order-sum" id="orderSum"></div>
          <label class="of-l"><span><i class="st" aria-hidden="true">1</i>Your Name</span><span class="fi"><input name="name" autocomplete="name" placeholder="Type your name" required></span><em class="fe" role="alert"></em></label>
          <label class="of-l"><span><i class="st" aria-hidden="true">2</i>Mobile Number</span><span class="fi"><input name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10 numbers" required></span><em class="fe" role="alert"></em></label>
          <label class="of-l"><span><i class="st" aria-hidden="true">3</i>House Address</span><span class="fi"><textarea name="address" rows="2" autocomplete="street-address" placeholder="House name, place, post office, district" required></textarea></span><em class="fe" role="alert"></em></label>
          <label class="of-l"><span><i class="st" aria-hidden="true">4</i>Pincode</span><span class="fi"><input name="pincode" inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="6 numbers" required></span><em class="fe" role="alert"></em></label>
          <div class="paybox" id="payBox"></div>
          <p class="form-err" id="formErr" role="alert"></p>
        </div>
        <div class="modal-foot">
          <button class="btn btn-confirm" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span data-w="order_btn">Order Now</span></button>
          <p class="of-safe"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>100% Safe &amp; Secure Order • Tap to finish</p>
        </div>
        <div class="done" id="orderDone">
          <div class="tick">✓</div>
          <h3 data-w="done_title">Almost done!</h3>
          <p>WhatsApp is opening with your order — tap <b>Send</b> there to complete your order.</p>
          <div class="upi-pay" id="doneUpi"></div>
          <a class="btn btn-wa" id="doneWa" target="_blank" rel="noopener" data-w="done_wa">💬 Send Order on WhatsApp</a>
          <button type="button" class="btn btn-ghost" id="doneClose">Close</button>
        </div>
      </form>
    </div>`);
  document.getElementById("doneClose").onclick = closeOrderForm;
  const modal = document.getElementById("orderModal");
  document.getElementById("orderClose").onclick = closeOrderForm;
  modal.onclick = e => { if (e.target === modal) closeOrderForm(); };
  const form = document.getElementById("orderForm");
  /* a pasted or auto-filled +91 / 0 in front of the number is removed */
  form.phone.oninput = e => { let d = e.target.value.replace(/\D/g, ""); if (d.length > 10) d = d.replace(/^(0|91)+(?=\d{10})/, ""); e.target.value = d.slice(0, 10); };
  form.pincode.oninput = e => e.target.value = e.target.value.replace(/\D/g, "");
  form.addEventListener("input", e => { if (FIELD_OK[e.target.name]) { e.target.classList.remove("bad"); e.target.closest("label").querySelector(".fe").textContent = ""; markFields(); } });
  form.onsubmit = submitOrder;
}

function openOrderForm(items) {
  pendingOrder = items;
  closeCart();
  const sub = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  const pb = document.getElementById("payBox");
  const opts = [S.upi && S.upi_id && ["UPI", "📲 Prepaid – UPI (GPay / PhonePe / Paytm)"], S.cod && ["COD", "💵 Cash on Delivery"]].filter(Boolean);
  if (!opts.length) opts.push(["COD", "💵 Cash on Delivery"]);
  const cnt = countOf(items);
  /* only one way to pay → no choice to show, just send it with the order */
  pb.hidden = opts.length < 2;
  pb.innerHTML = opts.length < 2 ? `<input type="radio" name="payment" value="${opts[0][0]}" checked hidden>`
    : `<span class="pay-lbl">Payment</span>` + opts.map(([v, l], i) =>
    `<label class="pay-opt"><input type="radio" name="payment" value="${v}" ${i ? "" : "checked"}> <span>${l}</span></label>`).join("");
  const sumHtml = () => {
    const pay = (pb.querySelector("input:checked") || {}).value || "COD", del = deliveryFor(sub, pay, cnt);
    document.getElementById("orderSum").classList.toggle("one", items.length === 1);
    document.getElementById("orderSum").innerHTML = items.map(i =>
      `<div class="sum-item"><span class="sum-th">${variantViews(i.p, i.v)[0] || ""}</span><span class="sum-nm">${itemName(i)} × ${i.qty}</span><b>${inr(i.p.price * i.qty)}</b></div>`).join("")
      + `<div class="sum-lines"><p><span>${cnt > 1 ? "Watches" : "Watch"} ${inr(sub)}${del ? ` + Delivery ${inr(del)}` : " · Free Delivery"}</span></p><p class="t"><span>Total</span><b>${inr(sub + del)}</b></p>${pay === "COD" ? `<p class="cod">💵 Cash on Delivery</p>` : ""}</div>`;
  };
  pb.onchange = sumHtml; sumHtml();
  document.getElementById("formErr").textContent = "";
  document.getElementById("orderModal").classList.remove("is-done");
  const form = document.getElementById("orderForm");
  try {
    const saved = JSON.parse(localStorage.getItem(ADDR_KEY) || "{}");
    for (const k in saved) if (form[k] && !form[k].value) form[k].value = saved[k];
  } catch (e) {}
  document.body.classList.add("modal-open");
  document.getElementById("orderModal").setAttribute("aria-hidden", "false");
  form.querySelectorAll(".fe").forEach(x => { x.textContent = ""; }); form.querySelectorAll(".bad").forEach(x => x.classList.remove("bad"));
  markFields(); form.scrollTop = 0; /* the keyboard opens only when a box is tapped, so the whole form is seen first */
}
function closeOrderForm() {
  document.body.classList.remove("modal-open");
  document.getElementById("orderModal").setAttribute("aria-hidden", "true");
}

function submitOrder(e) {
  e.preventDefault();
  const f = e.target, err = document.getElementById("formErr");
  const v = Object.fromEntries(new FormData(f));
  Object.keys(v).forEach(k => v[k] = v[k].trim());
  f.querySelectorAll(".bad").forEach(el => el.classList.remove("bad"));
  f.querySelectorAll(".fe").forEach(x => { x.textContent = ""; }); err.textContent = "";
  /* the message stands right under the box that needs it */
  const fail = (name, msg) => { const el = f[name]; el.classList.add("bad"); el.closest("label").querySelector(".fe").textContent = msg; el.focus(); el.closest("label").scrollIntoView({ block: "center" }); };
  if (!v.name) return fail("name", "Type your name here");
  if (!FIELD_OK.phone(v.phone)) return fail("phone", v.phone ? "Check the number. It must be 10 numbers" : "Type your mobile number here");
  if (!v.address) return fail("address", "Type your house address here");
  if (!FIELD_OK.pincode(v.pincode)) return fail("pincode", v.pincode ? "Check the pincode. It must be 6 numbers" : "Type your pincode here");

  try { localStorage.setItem(ADDR_KEY, JSON.stringify(v)); } catch (e) {}
  const items = pendingOrder;
  const sub = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  v.payment = v.payment || (S.cod ? "COD" : "UPI");
  v.delivery = deliveryFor(sub, v.payment, countOf(items));
  const total = sub + v.delivery;
  const isUpi = v.payment === "UPI";
  /* WhatsApp message: order type, photo link, count × price, payment, then the address */
  /* short link that shows only the photo of the ordered watch (api/w.js); a watch without a photo gets its page link */
  const link = i => {
    const vr = variantOf(i.p, i.v), own = vr && vr.photos && vr.photos[0], id = encodeURIComponent(i.p.id);
    if (!own && !(i.p.photos && i.p.photos[0])) return `${location.origin}/product.html?id=${id}`;
    return `${location.origin}/photo/${id}${own ? "/" + encodeURIComponent(i.v) : ""}`;
  };
  const one = items.length === 1 ? items[0] : null;
  const showTotal = !one || total !== one.p.price * one.qty;
  const msg =
`🛍️ *New Order (${isUpi ? "Prepaid" : "COD"})*

${items.map(i => `${link(i)}
${i.p.code ? `Code: ${i.p.code}${i.v ? ` (${i.v})` : ""}\n` : i.v ? `Colour: ${i.v}\n` : ""}${i.qty} × ${inr(i.p.price)}${i.qty > 1 ? ` = ${inr(i.p.price * i.qty)}` : ""}`).join("\n\n")}
${v.delivery ? `\nDelivery: ${inr(v.delivery)}` : ""}${showTotal ? `\n*Total: ${inr(total)}*\n` : ""}${isUpi ? "\n*Payment:* Prepaid\n" : ""}
*Name:* ${v.name}
*Address:* ${v.address}
*Pincode:* ${v.pincode}
*Contact No:* ${v.phone}`;
  saveOrder(v, items, total).catch(e => console.warn("Order save failed", e));
  const upiLink = `upi://pay?pa=${encodeURIComponent(S.upi_id)}&pn=${encodeURIComponent(S.upi_name || S.shop_name)}&am=${total}&cu=INR&tn=${encodeURIComponent("Watch order")}`;
  const du = document.getElementById("doneUpi");
  du.innerHTML = isUpi ? `<p><b>${inr(total)}</b> Pay via UPI:</p><p class="upi-id"></p><a class="btn btn-gold" href="${upiLink}">📲 Pay in UPI App</a><small>After paying, send the screenshot on WhatsApp.</small>` : "";
  if (isUpi) du.querySelector(".upi-id").textContent = "UPI ID: " + S.upi_id;
  document.getElementById("doneWa").href = waUrl(msg);
  document.getElementById("orderModal").classList.add("is-done");
  if (items === cartOrder) saveCart([]);
  /* Same tab: in-app browsers (Instagram, Facebook) can block a new one. UPI keeps this page open for the pay button. */
  if (isUpi) window.open(waUrl(msg), "_blank", "noopener");
  else location.href = waUrl(msg);
}
let cartOrder = null;

/* Cart drawer + header cart button — added automatically on every page */
/* ====== SIDE MENU (☰): pages, How to Order, contact — on every page ====== */
function mountMenu() {
  const nav = document.querySelector(".nav"); if (!nav || document.getElementById("menuBtn")) return;
  /* The ☰ menu is only on the home page. Every other page has the back button in its place. */
  const back = document.querySelector(".nav-back, .reels-back");
  if (back) { if (back.classList.contains("nav-back")) nav.prepend(back); return; }
  const btn = document.createElement("button");
  btn.id = "menuBtn"; btn.className = "menu-btn"; btn.setAttribute("aria-label", "Menu");
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
  nav.prepend(btn);
  const wa = waUrl("Hi, I'd like to know more about your watches");
  const supNo = String(S.c_support || "").replace(/\D/g, ""), sup = /^[6-9]\d{9}$/.test(supNo) ? supNo : ""; /* Admin → Settings → Customer Support */
  document.body.insertAdjacentHTML("beforeend", `
    <div class="sm-bg" id="smBg"></div>
    <aside class="side-menu" id="sideMenu" aria-label="Menu" aria-hidden="true">
      <div class="sm-head"><b>Menu</b><button type="button" class="sm-x" id="smX" aria-label="Close">✕</button></div>
      <nav class="sm-links">
        <a href="index.html"><span>🏠</span>Home</a>
        <a href="women.html"><span>👩</span>Women Watches</a>
        <a href="reels.html"><span>🎥</span>Videos</a>
        <a href="watches.html"><span>👨</span>Men Watches</a>
        <button type="button" class="sm-acc" id="smHow" aria-expanded="false"><span>📦</span>How to Order<i>›</i></button>
        <div class="sm-how" id="smHowBox" hidden>
          <div><b>1</b><p><strong>Choose your watch</strong>See the real photos and videos</p></div>
          <div><b>2</b><p><strong>Order in 1 minute</strong>Fill your address or message us on WhatsApp</p></div>
          <div><b>3</b><p><strong>Pay at your door</strong>Cash on Delivery — pay when the watch reaches you</p></div>
        </div>
        <a href="index.html#contact"><span>📞</span>Contact Us</a>
        <a href="${wa}" target="_blank" rel="noopener" class="sm-wa"><span>💬</span>Chat on WhatsApp</a>
        ${sup ? `<a href="tel:+91${sup}" class="sm-sup"><span>🎧</span><em>Customer Support<small>+91 ${sup}</small></em></a>` : ""}
      </nav>
    </aside>`);
  const menu = document.getElementById("sideMenu"), bg = document.getElementById("smBg");
  const open = on => { menu.classList.toggle("open", on); bg.classList.toggle("open", on); menu.setAttribute("aria-hidden", !on); document.body.classList.toggle("sm-open", on); };
  btn.onclick = () => open(true);
  bg.onclick = () => open(false);
  document.getElementById("smX").onclick = () => open(false);
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => open(false)));
  document.getElementById("smHow").onclick = e => {
    const box = document.getElementById("smHowBox"), b = e.currentTarget;
    box.hidden = !box.hidden; b.setAttribute("aria-expanded", !box.hidden);
  };
  document.addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
}

function mountCart() {
  const nav = document.querySelector(".nav");
  const btn = document.createElement("button");
  btn.className = "cart-btn"; btn.setAttribute("aria-label", "Cart");
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg><span class="cart-count" hidden>0</span>`;
  nav.insertBefore(btn, nav.querySelector(".btn"));
  btn.onclick = openCart;

  document.body.insertAdjacentHTML("beforeend", `
    <div class="drawer-bg" id="drawerBg"></div>
    <aside class="drawer" id="drawer" aria-label="Cart">
      <div class="drawer-head"><h3 data-w="cart_title">Your Cart</h3><button class="x" id="drawerClose" aria-label="Close">✕</button></div>
      <div class="drawer-items" id="drawerItems"></div>
      <div class="drawer-foot" id="drawerFoot">
        <div class="drawer-total"><span>Total</span><b id="drawerTotal"></b></div>
        <small class="drawer-del" id="drawerDel"></small>
        <button class="btn btn-wa" id="checkoutBtn">🛍️ Checkout</button>
      </div>
    </aside>
    <div class="toast" id="toast"></div>`);
  document.getElementById("drawerBg").onclick = closeCart;
  document.getElementById("drawerClose").onclick = closeCart;
  document.getElementById("checkoutBtn").onclick = () => { cartOrder = cartItems().map(({ p, qty, v }) => ({ p, qty, v })); openOrderForm(cartOrder); };
  document.getElementById("drawerItems").onclick = e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const item = getCart().find(i => cartKey(i) === b.dataset.id); if (!item) return;
    const act = b.dataset.act;
    setQty(cartKey(item), act === "inc" ? item.qty + 1 : act === "dec" ? item.qty - 1 : 0);
  };
  renderCart();
}
function renderCart() {
  const items = cartItems();
  const count = items.reduce((s, i) => s + i.qty, 0);
  const badge = document.querySelector(".cart-count");
  if (badge) { badge.textContent = count; badge.hidden = count === 0; }
  const list = document.getElementById("drawerItems");
  if (!list) return;
  document.getElementById("drawerFoot").hidden = items.length === 0;
  list.innerHTML = items.length === 0
    ? `<p class="empty">Your cart is empty.<br><a href="index.html#collection">View Collection →</a></p>`
    : items.map(it => { const { p, qty } = it, key = cartKey(it).replace(/"/g, "&quot;"); return `
      <div class="ci">
        <a class="ci-img" href="product.html?id=${p.id}">${variantViews(p, it.v)[0]}</a>
        <div class="ci-info">
          <a href="product.html?id=${p.id}"><b>${itemName(it)}</b></a>
          <span class="ci-price">${inr(p.price)}</span>
          <div class="qty sm">
            <button data-act="dec" data-id="${key}" aria-label="Decrease">−</button>
            <span>${qty}</span>
            <button data-act="inc" data-id="${key}" aria-label="Increase" ${qty >= maxQty(p, it.v) ? "disabled" : ""}>+</button>
          </div>
        </div>
        <button class="ci-rm" data-act="rm" data-id="${key}" aria-label="Remove">🗑</button>
      </div>`; }).join("");
  const t = document.getElementById("drawerTotal"); if (t) t.textContent = inr(cartTotal());
  const dl = document.getElementById("drawerDel"), dc = deliveryFor(cartTotal(), S.cod ? "COD" : "UPI", count); if (dl) dl.textContent = dc ? `+ ${inr(dc)} delivery` : "";
}
function openCart() { document.body.classList.add("cart-open"); }
function closeCart() { document.body.classList.remove("cart-open"); }
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200);
}

/* WhatsApp links + year — ellaa page-ilum */
/* ====== REELS (Admin → 🎬 Reels): loop on their own, muted, no controls ====== */
const reelList = () => (Array.isArray(S.reels) ? S.reels : []).filter(u => /^https:\/\//.test(u));
/* Videos come from /v/<file> (copied there by tools/build.mjs); one that is not copied yet plays from Supabase */
const VIDEO_SRC = SB_URL + "/storage/v1/object/public/photos/";
const videoUrl = u => { const m = u.startsWith(VIDEO_SRC) && u.slice(VIDEO_SRC.length).match(/^(home|reels|reviews)\/([\w-]+\.(?:mp4|webm|mov|m4v))$/i); return m ? `/v/${m[1]}-${m[2]}` : u; };
/* Videos page: every video on the screen plays by itself, muted, on a loop (the light preview made by tools/build.mjs).
   A tap plays the original HD video. There is no pause; videos off the screen stop to save data.
   A video added after the last site update has no preview yet: it shows its first picture and plays on a tap. */
const reelIO = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => e.target._see(e.isIntersecting)), { rootMargin: "80px 0px" }) : null;
function makeReel(u) {
  const full = videoUrl(u), light = full.startsWith("/v/") ? "/v/p1-" + full.slice(3).replace(/\.\w+$/, "") : "";
  const quiet = matchMedia("(prefers-reduced-motion:reduce)").matches || (navigator.connection || {}).saveData;
  const v = document.createElement("video");
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none", disablePictureInPicture: true });
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
  v.className = "reel";
  let src = light ? light + ".mp4" : full, tapped = false, still = !light || quiet, seen = false;
  if (light) { const im = new Image(); im.onload = () => { v.poster = im.src; }; im.src = light + ".jpg"; }
  const b = document.createElement("span"); b.className = "reel-play"; b.hidden = !still; b.setAttribute("aria-hidden", "true");
  b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>`;
  const play = () => {
    if (still && !tapped) { if (!v.getAttribute("src") && !v.poster) { v.preload = "metadata"; v.src = src + "#t=0.1"; } return; }
    if (!v.getAttribute("src")) v.src = src; v.play().catch(() => {});
  };
  v._see = on => { seen = on; if (on) play(); else v.pause(); };
  v._tap = () => { if (!tapped) { tapped = true; b.hidden = true; src = full; v.src = full; } v.play().catch(() => {}); };
  v.addEventListener("pause", () => { if (seen && !document.hidden && (!still || tapped)) v.play().catch(() => {}); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && seen) play(); });
  v.addEventListener("error", () => { /* preview → the copy on this site → Supabase */
    const next = src === u ? null : src === full ? u : full; if (!next) return;
    src = next; if (tapped) { v.src = next; v.play().catch(() => {}); return; }
    still = true; b.hidden = false; v.preload = "metadata"; v.src = next + "#t=0.1";
  });
  if (reelIO) reelIO.observe(v); else v._see(true);
  const box = document.createDocumentFragment(); box.append(v, b); return box;
}
const tapReel = vw => { const v = vw.querySelector("video"); if (v) v._tap(); };
/* Reel + "Add to Cart" / "Buy Now" for the watch linked to it in Admin → 🎬 Reels */
const reelId = u => decodeURIComponent(String(u).split("?")[0].split("/").pop()).replace(/\.[^.]+$/, "");
const reelBrands = () => (Array.isArray(S.reel_brands) ? S.reel_brands : []).filter(Boolean);
const reelCompany = u => (S.reel_companies || {})[u] || "";
const reelProduct = u => { const m = S.reel_products || {}; return m[u] ? findProduct(m[u]) : null; };
function makeReelCard(u, onVideoTap, priceOnly) {
  const card = document.createElement("div"); card.className = "reel-card";
  const vw = document.createElement("div"); vw.className = "reel-vid"; vw.append(makeReel(u));
  vw.onclick = onVideoTap || (() => tapReel(vw));
  card.append(vw);
  /* "Order Now": opens WhatsApp straight away with a link to this exact reel */
  const p = reelProduct(u);
  const link = `${location.origin}/reels.html?r=${encodeURIComponent(reelId(u))}`;
  const ownP = Number((S.reel_prices || {})[u]) || 0;
  const msg = `Hi, I'm interested in the watch in this video${p ? ` (${p.name} – ${inr(ownP || p.price)})` : ownP ? ` (${inr(ownP)})` : ""}:\n${link}`;
  const wa = document.createElement("a");
  wa.className = "reel-wa"; wa.href = waUrl(msg); wa.target = "_blank"; wa.rel = "noopener";
  wa.textContent = "Order Now";
  wa.setAttribute("aria-label", "Order Now on WhatsApp");
  /* Price (typed in admin, or from the linked watch) + Order Now, under every reel */
  const own = Number((S.reel_prices || {})[u]) || 0;
  const price = own || (p ? p.price : 0), mrp = !own && p && p.mrp > p.price ? p.mrp : 0;
  const foot = document.createElement("div"); foot.className = "reel-foot";
  const pr = document.createElement("div"); pr.className = "reel-price";
  pr.innerHTML = price ? `<b>${inr(price)}</b>${mrp ? `<s>${inr(mrp)}</s>` : ""}` : "";
  if (priceOnly) foot.append(pr); else foot.append(pr, wa);
  card.append(foot);
  return card;
}
/* ====== HOME VIDEO CAROUSEL: big video in the middle, the next ones faded at the sides ======
   The middle one plays by itself (a light preview made by tools/build.mjs); after 5 seconds the next one slides in.
   A tap plays the original HD video. Only the middle video is downloaded, and only while it is on the screen. */
function videoCarousel(root, urls) {
  if (urls.length === 2) urls = [...urls, ...urls]; /* so there is a video on both sides */
  const n = urls.length; if (!n) return;
  const quiet = matchMedia("(prefers-reduced-motion:reduce)").matches || (navigator.connection || {}).saveData;
  let cur = 0, seen = false;
  const full0 = s => videoUrl(s.u);
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const stage = document.createElement("div"); stage.className = "vc-stage";
  const foot = document.createElement("div"); foot.className = "vc-foot";
  const slides = urls.map((u, i) => {
    const full = videoUrl(u), light = full.startsWith("/v/") ? "/v/p1-" + full.slice(3).replace(/\.\w+$/, "") : "";
    const el = document.createElement("div"); el.className = "vc-card";
    const v = document.createElement("video");
    Object.assign(v, { muted: true, playsInline: true, preload: "none", disablePictureInPicture: true });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
    const play = document.createElement("span"); play.className = "vc-play"; play.innerHTML = icon("M7 4.5v15l13-7.5z");
    el.append(v, play);
    const s = { u, el, v, hd: false, src: light ? light + ".mp4" : full };
    if (light) { const im = new Image(); im.onload = () => { v.poster = im.src; }; im.src = light + ".jpg"; }
    /* No light preview yet (a video added after the last site update): show its first picture and move on like the
       others; the original plays only on a tap, so the data limit is not used up. */
    v.addEventListener("error", () => {
      const next = s.src !== full && s.src !== u ? full : s.src !== u ? u : null; if (!next) return;
      s.src = next; if (s.hd) { v.src = next; v.play().catch(() => {}); return; }
      s.still = true; v.preload = "metadata"; v.src = next + "#t=0.1"; if (i === cur && seen) start();
    });
    v.addEventListener("ended", () => { if (i !== cur) return; s.hd && n > 1 ? go(cur + 1) : v.play().catch(() => {}); });
    /* never stays paused: if the browser pauses it while it is on the screen, it goes on */
    v.addEventListener("pause", () => { if (i === cur && seen && !document.hidden && !v.ended && !quiet) v.play().catch(() => {}); });
    const mark = () => el.classList.toggle("playing", !v.paused); v.addEventListener("playing", mark); v.addEventListener("pause", mark);
    el.onclick = () => {
      if (moved) return;
      if (i !== cur) return go(i);
/* tap: the original HD video from the start; when it ends the next one comes. There is no pause. */
      if (!s.hd) { s.hd = true; clearTimeout(timer); s.src = full; v.src = full; }
      v.play().catch(() => {});
    };
    stage.append(el); return s;
  });
  /* Every video stays 5 seconds, then the next one slides in by itself (not while the customer watches the HD video) */
  const STAY = 5000; let timer = 0;
  function slideSoon() {
    clearTimeout(timer);
    if (n > 1 && !quiet) timer = setTimeout(() => { if (seen && !document.hidden && !slides[cur].hd) go(cur + 1); }, STAY);
  }
  function start() {
    clearTimeout(timer); const s = slides[cur]; if (!s.hd) slideSoon();
    if (s.still && !s.hd) return;
    if (!s.v.getAttribute("src")) s.v.src = s.src; s.v.play().catch(() => {});
  }
  function go(i) {
    clearTimeout(timer); const old = slides[cur]; old.v.pause();
    if (old.hd) { old.hd = false; old.v.removeAttribute("src"); old.src = old.el.dataset.first; old.v.load(); if (old.still) { old.src = full0(old); old.v.preload = "metadata"; old.v.src = old.src + "#t=0.1"; } }
    cur = (i + n) % n; draw();
    const v = slides[cur].v; if (v.getAttribute("src")) v.currentTime = 0;
    if (seen && !quiet) start();
  }
  function draw() {
    slides.forEach((s, i) => {
      let d = (i - cur + n) % n; if (d > n / 2) d -= n;
      s.el.style.setProperty("--d", Math.max(-2, Math.min(2, d)));
      s.el.classList.toggle("on", d === 0); s.el.classList.toggle("side", Math.abs(d) === 1);
    });
    const u = slides[cur].u, p = findProduct((S.main_products || {})[u]) || reelProduct(u), own = Number((S.main_prices || {})[u] || (S.reel_prices || {})[u]) || 0, price = own || (p ? p.price : 0);
    foot.replaceChildren();
    const mk = (t, c, x) => { const e = document.createElement(t); e.className = c; if (x != null) e.textContent = x; return e; };
    if (p && p.photos && p.photos[0]) { const im = mk("img", "vc-th"); im.src = p.photos[0]; im.alt = ""; foot.append(im); }
    const tx = mk("div", "vc-tx"); tx.append(mk("b", "", p ? p.name : "Like this watch?"));
    if (price) { const pr = mk("span", "vc-pr", inr(price)); if (!own && p && p.mrp > p.price) pr.append(mk("s", "", inr(p.mrp))); tx.append(pr); }
    const a = mk("a", "vc-view", p ? "VIEW" : "ORDER");
    if (p) a.href = "product.html?id=" + encodeURIComponent(p.id);
    else { a.href = waUrl(`Hi, I'm interested in the watch in this video${price ? ` (${inr(price)})` : ""}:\n${new URL(videoUrl(u), location.origin).href}`); a.target = "_blank"; a.rel = "noopener"; }
    foot.append(tx, a);
  }
  slides.forEach(s => { s.el.dataset.first = s.src; });
  let x0 = null, moved = false;
  stage.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; moved = false; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40 && n > 1) { moved = true; go(cur + (dx < 0 ? 1 : -1)); setTimeout(() => { moved = false; }, 350); }
  }, { passive: true });
  if (n > 1) for (const [c, step, label, d] of [["prev", -1, "Previous video", "M15 5l-7 7 7 7"], ["next", 1, "Next video", "M9 5l7 7-7 7"]]) {
    const b = document.createElement("button"); b.type = "button"; b.className = "vc-arrow " + c; b.setAttribute("aria-label", label); b.innerHTML = icon(d);
    b.onclick = () => go(cur + step); stage.append(b);
  }
  if (quiet) root.classList.add("quiet"); /* only for people who turned animations off on their phone */
  root.replaceChildren(stage, foot); draw();
  const see = on => { seen = on; const s = slides[cur]; if (!on) { clearTimeout(timer); s.v.pause(); } else if (!quiet || s.hd) start(); };
  if ("IntersectionObserver" in window) new IntersectionObserver(es => see(es[es.length - 1].isIntersecting), { threshold: .35 }).observe(stage); else see(true);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && seen && !quiet) start(); });
}

/* ====== WOMEN WATCHES (tick 👩 Women on a watch in Admin → Watches) ====== */
function womenWatches() {
  const ids = Array.isArray(S.women) ? S.women : null;
  const list = ids && ids.length ? products.filter(p => ids.includes(p.id)) : products.filter(p => /wom[ae]?n|womwn|lady|ladies|girl/i.test(p.name || ""));
  try { sessionStorage.setItem("kw_women", JSON.stringify(list.map(p => p.id))); } catch (e) {} /* lets the product page open in pink straight away */
  return list;
}
/* Watch with several colours: small photos of the colours under the price, so customers see before tapping
   that there are more colours inside. A small photo opens that colour. (.col-strip is hidden: it only holds
   the photo list that cycleColours uses.) */
const hasColours = p => (p.variants || []).length > 1;
const colourStrip = p => hasColours(p) ? `<span class="col-strip" hidden data-ph="${p.variants.map(v => v.photos && v.photos[0]).filter(u => /^\/m\/[\w.-]+$/.test(u || "")).map(u => "/c/" + u.slice(3)).join(" ")}"></span>` : "";
/* Colour watches spread between the others: one in every row of two, left and right in turn */
function mixColours(list) {
  const a = list.filter(hasColours), b = list.filter(p => !hasColours(p)), out = [];
  for (let flip = false; a.length || b.length; flip = !flip) {
    const row = [a.shift(), b.shift()].filter(Boolean); if (flip) row.reverse(); out.push(...row);
  }
  return out;
}
/* The photo on such a card changes from colour to colour by itself (only cards on the screen, small pictures) */
function cycleColours() {
  if (cycleColours.on || matchMedia("(prefers-reduced-motion:reduce)").matches || (navigator.connection || {}).saveData) return;
  cycleColours.on = true;
  setInterval(() => {
    if (document.hidden) return;
    document.querySelectorAll(".card .col-strip").forEach(strip => {
      const box = strip.parentElement, r = box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || !r.width) return;
      const cells = [...box.parentElement.querySelectorAll(".col-row [data-col]")];
      const urls = (strip.dataset.ph || "").split(" ").filter(Boolean); if (urls.length < 2) return;
      const i = (Number(strip.dataset.i || 0) + 1) % urls.length, im = new Image();
      im.onload = () => {
        if (!strip.isConnected) return;
        strip.dataset.i = i; im.className = "col-ph"; im.alt = ""; strip.before(im);
        requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add("in")));
        setTimeout(() => box.querySelectorAll(".col-ph").forEach(x => { if (x !== im && x.compareDocumentPosition(im) & 4) x.remove(); }), 700);
        cells.forEach((c, k) => c.classList.toggle("now", k === i));
        const more = box.parentElement.querySelector(".col-row .more"); if (more) more.classList.toggle("now", i >= cells.length);
      };
      im.src = urls[i];
    });
  }, 1800);
}
function colourRow(p) {
  if (!hasColours(p)) return "";
  const q = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const n = p.variants.length, show = n > 4 ? 3 : n;
  return `<div class="col-row">${p.variants.slice(0, show).map(v => {
    const ph = v.photos && v.photos[0], c = /^#[0-9a-f]{3,8}$/i.test(v.color || "") ? v.color : "#888";
    return `<span data-col="${q(v.name)}">${ph ? `<img src="${q(ph.replace(/^\/m\//, "/t/"))}" alt="" loading="lazy" decoding="async">` : `<i style="background:${c}"></i>`}</span>`;
  }).join("")}${n > show ? `<span class="more">+${n - show}</span>` : ""}</div>`;
}
document.addEventListener("click", e => {
  const c = e.target.closest && e.target.closest(".col-row [data-col]"), a = c && c.closest("a.card"); if (!a) return;
  e.preventDefault(); location.href = a.getAttribute("href") + "&color=" + encodeURIComponent(c.dataset.col);
});
function productCard(p) {
  return `
    <a class="card" href="product.html?id=${p.id}">
      <div class="img${isSoldOut(p) ? " sold" : ""}">${isSoldOut(p) ? `<span class="badge soldout">Out of stock</span>` : p.badge ? `<span class="badge">${p.badge}</span>` : ""}${productViews(p)[0].replace("<img ", '<img loading="lazy" ')}${colourStrip(p)}</div>
      <div class="info">
        <h3>${p.name}</h3>
        ${p.code ? `<span class="wcode">Code: ${p.code}</span>` : ""}
        <div class="price">${inr(p.price)}${p.mrp > p.price ? `<s>${inr(p.mrp)}</s>` : ""}</div>
        ${colourRow(p)}
      </div>
    </a>`;
}

function initCommon() {
  document.querySelectorAll(".wa-link").forEach(a => {
    a.href = waUrl(a.dataset.msg); a.target = "_blank"; a.rel = "noopener";
  });
  const yr = document.getElementById("yr"); if (yr) yr.textContent = new Date().getFullYear();
  mountCart();
  mountMenu();
  mountOrderForm();
  applySettings();
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); closeOrderForm(); } });
  cycleColours();
  mountAdminView();
}

/* 💻/📱 preview bar: only where an admin login is saved (admin-view.js then checks it with the database) */
function mountAdminView() {
  try {
    if (window.top !== window) return; /* not inside the preview itself */
    if (!localStorage.getItem(`sb-${new URL(SB_URL).hostname.split(".")[0]}-auth-token`)) return;
    const s = document.createElement("script"); s.src = "admin-view.js"; document.body.append(s);
  } catch (e) {}
}
