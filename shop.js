/* ====== IVIDE NINGALUDE WHATSAPP NUMBER MAATTUKA (91 + 10 digit, space illaathe) ====== */
const WHATSAPP_NUMBER = "919999999999";

/* ====== PRODUCTS ======
   id     : URL-il varunna peru (product.html?id=...)
   photos : real photo-kal undenkil ivide image path kodukkuka, eg. ["img/silver-1.jpg","img/silver-2.jpg"]
            Kaali aanenkil watch drawing kaanikkum.
   specs  : sheriyaya details maathram kodukkuka, eg. [["Dial size","42 mm"],["Strap","Stainless steel"]]
            Kaali aanenkil specs section kaanikkilla.
*/
const products = [
  { id:"silver-chrono-steel",   name:"Silver Chrono Steel",   price:999,  mrp:2499, badge:"Best Seller", dial:"#1b2a44", band:"#c9ccd1", photos:[], specs:[] },
  { id:"classic-brown-leather", name:"Classic Brown Leather", price:799,  mrp:1999, badge:"New",         dial:"#3a2a1c", band:"#7a4a26", photos:[], specs:[] },
  { id:"black-sport-edition",   name:"Black Sport Edition",   price:1299, mrp:2999, badge:"Hot",         dial:"#111114", band:"#222226", photos:[], specs:[] },
  { id:"royal-blue-dial",       name:"Royal Blue Dial",       price:1499, mrp:3499, badge:"Premium",     dial:"#123a7a", band:"#c9ccd1", photos:[], specs:[] },
  { id:"maroon-gold-luxe",      name:"Maroon Gold Luxe",      price:1199, mrp:2799, badge:"",            dial:"#5a1622", band:"#b8903c", photos:[], specs:[] },
  { id:"army-green-strap",      name:"Army Green Strap",      price:899,  mrp:1999, badge:"",            dial:"#1f2a1c", band:"#4b5a35", photos:[], specs:[] },
  { id:"full-black-matte",      name:"Full Black Matte",      price:1099, mrp:2499, badge:"",            dial:"#0c0c0e", band:"#151518", photos:[], specs:[] },
  { id:"two-tone-silver-gold",  name:"Two-Tone Silver Gold",  price:1399, mrp:3199, badge:"Limited",     dial:"#e9e4d6", band:"#cfb06a", photos:[], specs:[] }
];

const MAX_QTY = 10;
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

function checkoutMsg() {
  const lines = cartItems().map(i => `• ${i.p.name} × ${i.qty} = ${inr(i.p.price * i.qty)}`);
  return `Hi, enikku ee watches order cheyyanam (COD):\n${lines.join("\n")}\nTotal: ${inr(cartTotal())}\n\nName: \nAddress: \nPincode: `;
}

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
        <a class="btn btn-wa" id="checkoutBtn" target="_blank" rel="noopener">💬 Checkout on WhatsApp</a>
      </div>
    </aside>
    <div class="toast" id="toast"></div>`);
  document.getElementById("drawerBg").onclick = closeCart;
  document.getElementById("drawerClose").onclick = closeCart;
  document.getElementById("checkoutBtn").onclick = e => { e.currentTarget.href = waUrl(checkoutMsg()); };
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
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeCart(); });
}
