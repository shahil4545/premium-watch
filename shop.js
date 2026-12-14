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
const maxQty = p => p && p.stock != null ? Math.max(0, Math.min(MAX_QTY, p.stock)) : MAX_QTY;
const isSoldOut = p => !!p && p.stock === 0;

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
  c_phone: "", c_whatsapp: "", c_email: "", c_instagram: "", c_facebook: "", c_address: "", c_hours: "",
  _db: false
};
/* payment: "COD" | "UPI" */
const chargeFor = payment => Number(payment === "UPI" ? S.delivery_upi : S.delivery_cod) || 0;
/* count = number of watches. COD: base charge for the 1st watch + cod_extra for each extra watch */
/* Customer pays only the watch price — no delivery charge is added to any order.
   Set to false to use the delivery charges from the admin settings again. */
const NO_DELIVERY_CHARGE = true;
const deliveryFor = (sub, payment, count = 1) => {
  if (NO_DELIVERY_CHARGE) return 0;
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
function applySettings() {
  const t = settingTexts();
  document.querySelectorAll("[data-s]").forEach(el => { if (t[el.dataset.s] != null) el.textContent = t[el.dataset.s]; });
  const tb = document.querySelector(".topbar"); if (tb) tb.hidden = !S.topbar;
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
function applyCatalog(c) {
  if (c.st && c.st[0]) S = { ...S, ...c.st[0].data, _db: true };
  if (c.cs && c.ps) {
    companies = c.cs;
    products = c.ps.map(p => ({ ...p, desc: p.description, photos: p.photos || [], specs: p.specs || [], variants: Array.isArray(p.variants) ? p.variants.filter(v => v && v.name) : [] }));
  }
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
const itemName = i => i.v ? `${i.p.name} (${i.v})` : i.p.name;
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
  const lim = maxQty(findProduct(id));
  if (lim < 1) return;
  if (item) item.qty = Math.min(lim, item.qty + qty); else c.push(v ? { id, qty: Math.min(lim, qty), v } : { id, qty: Math.min(lim, qty) });
  saveCart(c);
}
function setQty(key, qty) {
  let c = getCart();
  if (qty < 1) c = c.filter(i => cartKey(i) !== key);
  else c.forEach(i => { if (cartKey(i) === key) i.qty = Math.min(maxQty(findProduct(i.id)), qty); });
  saveCart(c);
}
const cartItems = () => getCart().map(i => { const p = findProduct(i.id); return { ...i, p, qty: Math.min(i.qty, maxQty(p)) }; }).filter(i => i.p && i.qty > 0);
const cartTotal = () => cartItems().reduce((s, i) => s + i.p.price * i.qty, 0);

/* ====== ADDRESS FORM POPUP ====== */
const ADDR_KEY = "pw_address";
let pendingOrder = null;   // [{p, qty, v}]

function mountOrderForm() {
  document.body.insertAdjacentHTML("beforeend", `
    <div class="modal-bg" id="orderModal" aria-hidden="true">
      <form class="modal" id="orderForm" novalidate>
        <div class="sheet-grip" aria-hidden="true"></div>
        <div class="modal-head"><h3>Delivery Address</h3><button type="button" class="x" id="orderClose" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        <div class="modal-body">
          <div class="order-sum" id="orderSum"></div>
          <label>Full Name *<span class="fi"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg><input name="name" autocomplete="name" placeholder="Your name" required></span></label>
          <label>Address *<span class="fi ta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg><textarea name="address" rows="2" autocomplete="street-address" placeholder="House name, street, place" required></textarea></span></label>
          <label>Pincode *<span class="fi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><input name="pincode" inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="6 digit pincode" required></span></label>
          <label>Contact Number *<span class="fi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3.5l2 5-2.5 1.5a11 11 0 0 0 5.5 5.5l1.5-2.5 5 2V19a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg><input name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="10" placeholder="10 digit number" required></span></label>
          <div class="paybox" id="payBox"></div>
          <p class="form-err" id="formErr" role="alert"></p>
        </div>
        <div class="modal-foot">
          <button class="btn btn-confirm" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Confirm Order</button>
        </div>
        <div class="done" id="orderDone">
          <div class="tick">✓</div>
          <h3>Almost done!</h3>
          <p>WhatsApp is opening with your order — tap <b>Send</b> there to complete your order.</p>
          <div class="upi-pay" id="doneUpi"></div>
          <a class="btn btn-wa" id="doneWa" target="_blank" rel="noopener">💬 Send Order on WhatsApp</a>
          <button type="button" class="btn btn-ghost" id="doneClose">Close</button>
        </div>
      </form>
    </div>`);
  document.getElementById("doneClose").onclick = closeOrderForm;
  const modal = document.getElementById("orderModal");
  document.getElementById("orderClose").onclick = closeOrderForm;
  modal.onclick = e => { if (e.target === modal) closeOrderForm(); };
  const form = document.getElementById("orderForm");
  form.phone.oninput = e => e.target.value = e.target.value.replace(/\D/g, "");
  form.pincode.oninput = e => e.target.value = e.target.value.replace(/\D/g, "");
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
    document.getElementById("orderSum").innerHTML = items.map(i =>
      `<div class="sum-item"><span class="sum-th">${variantViews(i.p, i.v)[0] || ""}</span><span class="sum-nm">${itemName(i)} × ${i.qty}</span><b>${inr(i.p.price * i.qty)}</b></div>`).join("")
      + `<div class="sum-tot"><span>Total</span><span class="sum-tv"><b>${inr(sub + del)}</b></span></div>`;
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
  setTimeout(() => { const f = [...form.elements].find(el => el.required && !el.value); (f || form.name).focus(); }, 50);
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
  const fail = (name, msg) => { f[name].classList.add("bad"); f[name].focus(); err.textContent = msg; };
  if (!v.name) return fail("name", "Please enter your name");
  if (!v.address) return fail("address", "Please enter your address");
  if (!/^[1-9]\d{5}$/.test(v.pincode)) return fail("pincode", "Please enter a valid 6-digit pincode");
  if (!/^[6-9]\d{9}$/.test(v.phone)) return fail("phone", "Please enter a valid 10-digit contact number");

  try { localStorage.setItem(ADDR_KEY, JSON.stringify(v)); } catch (e) {}
  const items = pendingOrder;
  const sub = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  v.payment = v.payment || (S.cod ? "COD" : "UPI");
  v.delivery = deliveryFor(sub, v.payment, countOf(items));
  const total = sub + v.delivery;
  const isUpi = v.payment === "UPI";
  /* one watch photo (first item, chosen colour) — WhatsApp shows the first link as a picture preview */
  const first = items[0], fv = first && variantOf(first.p, first.v);
  const photo = (fv && fv.photos && fv.photos[0]) || (first && first.p.photos && first.p.photos[0]) || "";
  const msg =
`🛍️ *New Order (${isUpi ? "UPI" : "COD"})*
${photo ? `\n📸 ${photo}\n` : ""}
${items.map(i => `• ${itemName(i)} × ${i.qty} = ${inr(i.p.price * i.qty)}`).join("\n")}
Delivery: ${v.delivery ? inr(v.delivery) : "Free"}
*Total: ${inr(total)}*
*Payment:* ${isUpi ? `UPI (${S.upi_id})` : "Cash on Delivery"}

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
  window.open(waUrl(msg), "_blank", "noopener");
  if (items === cartOrder) saveCart([]);
}
let cartOrder = null;

/* Cart drawer + header cart button — added automatically on every page */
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
      <div class="drawer-head"><h3>Your Cart</h3><button class="x" id="drawerClose" aria-label="Close">✕</button></div>
      <div class="drawer-items" id="drawerItems"></div>
      <div class="drawer-foot" id="drawerFoot">
        <div class="drawer-total"><span>Total</span><b id="drawerTotal"></b></div>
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
            <button data-act="inc" data-id="${key}" aria-label="Increase" ${qty >= maxQty(p) ? "disabled" : ""}>+</button>
          </div>
        </div>
        <button class="ci-rm" data-act="rm" data-id="${key}" aria-label="Remove">🗑</button>
      </div>`; }).join("");
  const t = document.getElementById("drawerTotal"); if (t) t.textContent = inr(cartTotal());
}
function openCart() { document.body.classList.add("cart-open"); }
function closeCart() { document.body.classList.remove("cart-open"); }
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200);
}

/* WhatsApp links + year — ellaa page-ilum */
function initCommon() {
  document.querySelectorAll(".wa-link").forEach(a => {
    a.href = waUrl(a.dataset.msg); a.target = "_blank"; a.rel = "noopener";
  });
  const yr = document.getElementById("yr"); if (yr) yr.textContent = new Date().getFullYear();
  mountCart();
  mountOrderForm();
  applySettings();
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); closeOrderForm(); } });
}

/* ===== Reels (Admin → Reels & Reviews) =====
   A row of reel cards; tapping one opens a full-screen player where the customer
   swipes up / down to the next reel, like Instagram Reels. */
function mountReels(anchor, where = "afterend") {
  const reels = (Array.isArray(S.reels) ? S.reels : []).filter(u => /^https:\/\//.test(u));
  if (!reels.length || !anchor) return;
  const h = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const sec = document.createElement("section");
  sec.className = "reels";
  sec.innerHTML = `
      <div class="rl-head"><h2>🎬 Reels</h2><small>Tap to watch · swipe up for more</small></div>
      <div class="rl-track">${reels.map((u, i) => `<button type="button" class="rl-card" data-reel="${i}" aria-label="Play reel ${i + 1}">
        <video src="${h(u)}#t=0.1" muted loop playsinline preload="metadata" disablepictureinpicture disableremoteplayback></video>
        <span class="rl-play" aria-hidden="true">▶</span></button>`).join("")}</div>`;
  anchor.insertAdjacentElement(where, sec);
  const track = sec.querySelector(".rl-track");
  /* small previews play silently only while on screen */
  const prev = [...track.querySelectorAll("video")];
  prev.forEach(v => { v.muted = true; v.setAttribute("muted", ""); });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .5 });
    prev.forEach(v => io.observe(v));
  }

  let ov = document.getElementById("reelView");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "reelView"; ov.className = "rl-view"; ov.hidden = true;
    ov.innerHTML = `<div class="rl-scroll"></div>
      <button type="button" class="rl-x" aria-label="Close">✕</button>
      <button type="button" class="rl-snd" aria-label="Sound on / off">🔇</button>
      <div class="rl-hint">⬆️ Swipe up for next reel</div>`;
    document.body.append(ov);
  }
  const scroller = ov.querySelector(".rl-scroll"), snd = ov.querySelector(".rl-snd");
  let muted = true, io2 = null;
  const vids = () => [...scroller.querySelectorAll("video")];
  const setMuted = m => { muted = m; snd.textContent = m ? "🔇" : "🔊"; vids().forEach(v => v.muted = m); };
  const close = () => {
    if (io2) io2.disconnect();
    vids().forEach(v => v.pause());
    scroller.innerHTML = ""; ov.hidden = true; document.body.classList.remove("rl-open");
    prev.forEach(v => v.play().catch(() => {}));
  };
  const open = start => {
    prev.forEach(v => v.pause());
    scroller.innerHTML = reels.map(u => `<div class="rl-slide"><video src="${h(u)}" loop playsinline preload="metadata" disablepictureinpicture disableremoteplayback></video><span class="rl-paused" aria-hidden="true">▶</span></div>`).join("");
    ov.hidden = false; document.body.classList.add("rl-open");
    const slides = [...scroller.children];
    scroller.scrollTop = slides[start].offsetTop;
    setMuted(muted);
    io2 = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target.querySelector("video");
      if (e.isIntersecting) { v.currentTime = 0; v.muted = muted; v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(() => {}); }); }
      else v.pause();
    }), { root: scroller, threshold: .6 });
    slides.forEach(s => io2.observe(s));
    const hint = ov.querySelector(".rl-hint");
    hint.hidden = slides.length < 2; hint.classList.remove("gone");
    setTimeout(() => hint.classList.add("gone"), 2500);
  };
  if (!ov.dataset.bound) {
    ov.dataset.bound = "1";
    ov.querySelector(".rl-x").onclick = close;
    snd.onclick = () => setMuted(!muted);
    scroller.addEventListener("click", e => {
      const s = e.target.closest(".rl-slide"); if (!s) return;
      const v = s.querySelector("video");
      if (v.paused) { v.play().catch(() => {}); s.classList.remove("paused"); } else { v.pause(); s.classList.add("paused"); }
    });
    document.addEventListener("keydown", e => {
      if (ov.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); scroller.scrollBy({ top: (e.key === "ArrowDown" ? 1 : -1) * scroller.clientHeight, behavior: "smooth" }); }
    });
  }
  track.addEventListener("click", e => {
    const c = e.target.closest("[data-reel]"); if (!c) return;
    setMuted(false); /* a tap is a user gesture, so sound is allowed */
    open(+c.dataset.reel);
  });
}
