/* ====== IVIDE NINGALUDE WHATSAPP NUMBER MAATTUKA (91 + 10 digit, space illaathe) ====== */
const WHATSAPP_NUMBER = "919999999999";

/* ====== DATABASE (Supabase) — watches, companies, orders ellaam admin panel-il ninnu maattam ====== */
const SB_URL = "https://duqhkbfgcjtgehsfgthm.supabase.co";
const SB_KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key — share cheyyaam

/* Database kittiyillenkil (offline) thaazheyulla list kaanikkum.
   ====== COMPANIES (circle section) ======
   name : company peru (genuine aayi vilkkunna company-kal maathram)
   logo : logo image path, eg. "img/logo-abc.png". Kaali aanenkil peru-nte first letters kaanikkum.
*/
let companies = [
  { id:"company-1", name:"Company 1", logo:"" },
  { id:"company-2", name:"Company 2", logo:"" },
  { id:"company-3", name:"Company 3", logo:"" }
];

/* ====== PRODUCTS ======
   company : mukalile companies list-ile id
   id     : URL-il varunna peru (product.html?id=...)
   photos : real photo-kal undenkil ivide image path kodukkuka, eg. ["img/silver-1.jpg","img/silver-2.jpg"]
            Kaali aanenkil watch drawing kaanikkum.
   specs  : sheriyaya details maathram kodukkuka, eg. [["Dial size","42 mm"],["Strap","Stainless steel"]]
            Kaali aanenkil specs section kaanikkilla.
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

const sbHeaders = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };
async function sbGet(path) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: sbHeaders });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
/* Database-il ninnu watches + companies load cheyyum */
async function loadCatalog() {
  try {
    const [cs, ps] = await Promise.all([
      sbGet("companies?select=id,name,logo&order=sort.asc,created_at.asc"),
      sbGet("products?select=*&active=eq.true&order=sort.asc,created_at.desc")
    ]);
    companies = cs;
    products = ps.map(p => ({ ...p, desc: p.description, photos: p.photos || [], specs: p.specs || [] }));
  } catch (e) { console.warn("Catalog load failed, using built-in list", e); }
}
/* Order database-il save cheyyum (admin panel-il kaanaam) */
function saveOrder(v, items, total) {
  try {
    fetch(`${SB_URL}/rest/v1/orders`, {
      method: "POST", keepalive: true,
      headers: { ...sbHeaders, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        name: v.name, address: v.address, pincode: v.pincode, phone: v.phone, total,
        items: items.map(i => ({ id: i.p.id, name: i.p.name, price: i.p.price, qty: i.qty }))
      })
    }).catch(e => console.warn("Order save failed", e));
  } catch (e) {}
}
const waUrl = msg => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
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
  if (p.photos && p.photos.length) return p.photos.map(src => `<img src="${src}" alt="${p.name}">`);
  return ["front", "dial", "side"].map(v => watchSvg(p, v));
}

/* ====== CART (browser-il save aakum) ====== */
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
function addToCart(id, qty) {
  const c = getCart();
  const item = c.find(i => i.id === id);
  if (item) item.qty = Math.min(MAX_QTY, item.qty + qty); else c.push({ id, qty });
  saveCart(c);
}
function setQty(id, qty) {
  let c = getCart();
  if (qty < 1) c = c.filter(i => i.id !== id);
  else c.forEach(i => { if (i.id === id) i.qty = Math.min(MAX_QTY, qty); });
  saveCart(c);
}
const cartItems = () => getCart().map(i => ({ ...i, p: findProduct(i.id) })).filter(i => i.p);
const cartTotal = () => cartItems().reduce((s, i) => s + i.p.price * i.qty, 0);

/* ====== ADDRESS FORM POPUP ====== */
const ADDR_KEY = "pw_address";
let pendingOrder = null;   // [{p, qty}]

function mountOrderForm() {
  document.body.insertAdjacentHTML("beforeend", `
    <div class="modal-bg" id="orderModal" aria-hidden="true">
      <form class="modal" id="orderForm" novalidate>
        <div class="modal-head"><h3>Delivery Address</h3><button type="button" class="x" id="orderClose" aria-label="Close">✕</button></div>
        <div class="modal-body">
          <div class="order-sum" id="orderSum"></div>
          <label>Name *<input name="name" autocomplete="name" required></label>
          <label>Address *<textarea name="address" rows="3" autocomplete="street-address" required></textarea></label>
          <label>Pincode *<input name="pincode" inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="6 digit pincode" required></label>
          <label>Contact No *<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="10" placeholder="10 digit number" required></label>
          <p class="form-err" id="formErr" role="alert"></p>
        </div>
        <div class="modal-foot">
          <button class="btn btn-wa" type="submit">✅ Order Confirmed</button>
        </div>
        <div class="done" id="orderDone">
          <div class="tick">✓</div>
          <h3>Order Confirmed!</h3>
          <p>WhatsApp open aakunnu — avide <b>Send</b> button amarthiyaal order njangalkku kittum.</p>
          <a class="btn btn-wa" id="doneWa" target="_blank" rel="noopener">💬 WhatsApp Open Cheyyuka</a>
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
  const total = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  document.getElementById("orderSum").innerHTML = items.map(i =>
    `<div><span>${i.p.name} × ${i.qty}</span><b>${inr(i.p.price * i.qty)}</b></div>`).join("");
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
  if (!v.name) return fail("name", "Name kodukkuka");
  if (!v.address) return fail("address", "Address kodukkuka");
  if (!/^[1-9]\d{5}$/.test(v.pincode)) return fail("pincode", "Sheriyaya 6 digit pincode kodukkuka");
  if (!/^[6-9]\d{9}$/.test(v.phone)) return fail("phone", "Sheriyaya 10 digit contact number kodukkuka");

  try { localStorage.setItem(ADDR_KEY, JSON.stringify(v)); } catch (e) {}
  const items = pendingOrder;
  const total = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  const msg =
`🛍️ *New Order (COD)*

${items.map(i => `• ${i.p.name} × ${i.qty} = ${inr(i.p.price * i.qty)}`).join("\n")}
*Total: ${inr(total)}*

*Name:* ${v.name}
*Address:* ${v.address}
*Pincode:* ${v.pincode}
*Contact No:* ${v.phone}`;
  saveOrder(v, items, total);
  document.getElementById("doneWa").href = waUrl(msg);
  document.getElementById("orderModal").classList.add("is-done");
  window.open(waUrl(msg), "_blank", "noopener");
  if (items === cartOrder) saveCart([]);
}
let cartOrder = null;

/* Cart drawer + header cart button — ellaa page-ilum automatic aayi varum */
function mountCart() {
  const nav = document.querySelector(".nav");
  const btn = document.createElement("button");
  btn.className = "cart-btn"; btn.setAttribute("aria-label", "Cart");
  btn.innerHTML = `🛒<span class="cart-count" hidden>0</span>`;
  nav.insertBefore(btn, nav.querySelector(".btn"));
  btn.onclick = openCart;

  document.body.insertAdjacentHTML("beforeend", `
    <div class="drawer-bg" id="drawerBg"></div>
    <aside class="drawer" id="drawer" aria-label="Cart">
      <div class="drawer-head"><h3>Ningalude Cart</h3><button class="x" id="drawerClose" aria-label="Close">✕</button></div>
      <div class="drawer-items" id="drawerItems"></div>
      <div class="drawer-foot" id="drawerFoot">
        <div class="drawer-total"><span>Total</span><b id="drawerTotal"></b></div>
        <small>💵 Cash on Delivery · 🚚 Free Kerala Delivery</small>
        <button class="btn btn-wa" id="checkoutBtn">💬 Checkout</button>
      </div>
    </aside>
    <div class="toast" id="toast"></div>`);
  document.getElementById("drawerBg").onclick = closeCart;
  document.getElementById("drawerClose").onclick = closeCart;
  document.getElementById("checkoutBtn").onclick = () => { cartOrder = cartItems().map(({ p, qty }) => ({ p, qty })); openOrderForm(cartOrder); };
  document.getElementById("drawerItems").onclick = e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const item = getCart().find(i => i.id === b.dataset.id); if (!item) return;
    const act = b.dataset.act;
    setQty(item.id, act === "inc" ? item.qty + 1 : act === "dec" ? item.qty - 1 : 0);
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
    ? `<p class="empty">Cart kaali aanu.<br><a href="index.html#collection">Collection kaanuka →</a></p>`
    : items.map(({ p, qty }) => `
      <div class="ci">
        <a class="ci-img" href="product.html?id=${p.id}">${productViews(p)[0]}</a>
        <div class="ci-info">
          <a href="product.html?id=${p.id}"><b>${p.name}</b></a>
          <span class="ci-price">${inr(p.price)}</span>
          <div class="qty sm">
            <button data-act="dec" data-id="${p.id}" aria-label="Kurakkuka">−</button>
            <span>${qty}</span>
            <button data-act="inc" data-id="${p.id}" aria-label="Koottuka" ${qty >= MAX_QTY ? "disabled" : ""}>+</button>
          </div>
        </div>
        <button class="ci-rm" data-act="rm" data-id="${p.id}" aria-label="Remove">🗑</button>
      </div>`).join("");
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
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); closeOrderForm(); } });
}
