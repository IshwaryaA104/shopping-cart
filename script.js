// ==========================================================
// CartKart Shopping Cart - script.js
// - Products are listed from the array below
// - The cart is an object: { productId: quantity }
// - Prices are stored in cents to avoid decimal rounding errors
// ==========================================================

// ----- Settings -----
const CURRENCY = "USD";           // change to "INR", "EUR", "NGN"... if you like
const LOCALE = "en-US";
const TAX_RATE = 0.08;            // 8% tax
const FREE_SHIPPING_FROM = 5000;  // free shipping from $50.00
const SHIPPING_FEE = 599;         // otherwise $5.99
const MAX_QTY = 10;               // maximum per product
const STORAGE_KEY = "cartkart-cart";

// Promo codes: percent = % off the subtotal, freeShipping = no shipping fee
const PROMO_CODES = {
  SAVE10: { label: "10% off", percent: 10 },
  FREESHIP: { label: "free shipping", freeShipping: true },
};

// ----- Product data (price in cents) -----
const PRODUCTS = [
  { id: 1,  name: "Wireless Headphones", category: "Electronics", price: 5999, emoji: "🎧", color: "#e3ecfb" },
  { id: 2,  name: "Smart Watch",         category: "Electronics", price: 12999, emoji: "⌚", color: "#e8e3fb" },
  { id: 3,  name: "Bluetooth Speaker",   category: "Electronics", price: 3499, emoji: "🔊", color: "#dff3f7" },
  { id: 4,  name: "Running Shoes",       category: "Fashion",     price: 7450, emoji: "👟", color: "#fde6df" },
  { id: 5,  name: "Denim Jacket",        category: "Fashion",     price: 6200, emoji: "🧥", color: "#e1eaf5" },
  { id: 6,  name: "Sunglasses",          category: "Fashion",     price: 2250, emoji: "🕶️", color: "#fdf1d6" },
  { id: 7,  name: "Coffee Mug Set",      category: "Home",        price: 1899, emoji: "☕", color: "#f4e6da" },
  { id: 8,  name: "Table Lamp",          category: "Home",        price: 2799, emoji: "💡", color: "#fff3c9" },
  { id: 9,  name: "Indoor Plant",        category: "Home",        price: 1450, emoji: "🪴", color: "#dff2e4" },
  { id: 10, name: "Notebook Pack",       category: "Stationery",  price: 899,  emoji: "📓", color: "#f6e1ea" },
  { id: 11, name: "Gel Pen Set",         category: "Stationery",  price: 499,  emoji: "🖊️", color: "#e4e9f7" },
  { id: 12, name: "Backpack",            category: "Fashion",     price: 4599, emoji: "🎒", color: "#e3f1e0" },
];

// ----- Page elements -----
const $ = (id) => document.getElementById(id);
const grid = $("product-grid");
const searchInput = $("search");
const categorySelect = $("category");
const sortSelect = $("sort");
const resultCount = $("result-count");
const noResults = $("no-results");

const drawer = $("cart-drawer");
const overlay = $("overlay");
const cartItemsEl = $("cart-items");
const cartEmpty = $("cart-empty");
const cartFooter = $("cart-footer");
const cartCount = $("cart-count");
const promoForm = $("promo-form");
const promoInput = $("promo-input");
const promoMsg = $("promo-msg");
const modal = $("modal");
const toast = $("toast");

$("year").textContent = new Date().getFullYear();

// ----- State -----
let cart = {};          // { id: quantity }
let promoCode = null;   // e.g. "SAVE10"
let toastTimer = null;

// ----- Helpers -----
const money = (cents) =>
  new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY }).format(cents / 100);

const findProduct = (id) => PRODUCTS.find((p) => p.id === id);

function totalItems() {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, promoCode }));
  } catch (e) { /* storage not available - the cart still works */ }
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return;
    // Keep only valid products and sensible quantities
    Object.entries(saved.cart || {}).forEach(([id, qty]) => {
      if (findProduct(Number(id)) && qty > 0) cart[id] = Math.min(Number(qty), MAX_QTY);
    });
    if (saved.promoCode && PROMO_CODES[saved.promoCode]) promoCode = saved.promoCode;
  } catch (e) { cart = {}; }
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 2200);
}

// ----- Products: filter, sort, display -----
function fillCategories() {
  const categories = ["All", ...new Set(PRODUCTS.map((p) => p.category))];
  categorySelect.innerHTML = categories
    .map((c) => `<option value="${c}">${c === "All" ? "All categories" : c}</option>`)
    .join("");
}

function getVisibleProducts() {
  const text = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;

  let list = PRODUCTS.filter((p) =>
    (category === "All" || p.category === category) &&
    (p.name.toLowerCase().includes(text) || p.category.toLowerCase().includes(text))
  );

  if (sortSelect.value === "low") list.sort((a, b) => a.price - b.price);
  if (sortSelect.value === "high") list.sort((a, b) => b.price - a.price);
  if (sortSelect.value === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function renderProducts() {
  const list = getVisibleProducts();

  grid.innerHTML = list.map((p) => `
    <article class="product">
      <div class="product-img" style="background:${p.color}" aria-hidden="true">${p.emoji}</div>
      <div class="product-body">
        <span class="product-cat">${p.category}</span>
        <h3 class="product-name">${p.name}</h3>
        <span class="in-cart-tag" data-tag="${p.id}"></span>
        <span class="product-price">${money(p.price)}</span>
        <button type="button" class="btn btn-primary btn-add" data-add="${p.id}"
                aria-label="Add ${p.name} to cart">Add to cart</button>
      </div>
    </article>`).join("");

  resultCount.textContent = `Showing ${list.length} of ${PRODUCTS.length} products`;
  noResults.hidden = list.length > 0;
  updateProductTags();
}

// Shows "In cart: 2" on each product without redrawing the whole grid
function updateProductTags() {
  document.querySelectorAll("[data-tag]").forEach((tag) => {
    const qty = cart[tag.dataset.tag] || 0;
    tag.textContent = qty ? `In cart: ${qty}` : "";
  });
}

// ----- Totals -----
function calculateTotals() {
  let subtotal = 0;
  Object.entries(cart).forEach(([id, qty]) => {
    subtotal += findProduct(Number(id)).price * qty;
  });

  const promo = promoCode ? PROMO_CODES[promoCode] : null;
  const discount = promo && promo.percent ? Math.round((subtotal * promo.percent) / 100) : 0;
  const afterDiscount = subtotal - discount;

  const freeShipping = (promo && promo.freeShipping) || afterDiscount >= FREE_SHIPPING_FROM;
  const shipping = subtotal === 0 || freeShipping ? 0 : SHIPPING_FEE;
  const tax = Math.round(afterDiscount * TAX_RATE);
  const total = afterDiscount + shipping + tax;

  return { subtotal, discount, shipping, tax, total, afterDiscount, freeShipping };
}

// ----- Cart display -----
function renderCart() {
  const ids = Object.keys(cart);
  const isEmpty = ids.length === 0;

  cartEmpty.hidden = !isEmpty;
  cartItemsEl.hidden = isEmpty;
  cartFooter.hidden = isEmpty;

  cartItemsEl.innerHTML = ids.map((id) => {
    const p = findProduct(Number(id));
    const qty = cart[id];
    return `
      <li class="cart-item">
        <div class="cart-thumb" style="background:${p.color}" aria-hidden="true">${p.emoji}</div>
        <div>
          <div class="cart-name">${p.name}</div>
          <div class="cart-unit">${money(p.price)} each</div>
        </div>
        <div class="cart-line">${money(p.price * qty)}</div>
        <div class="cart-controls">
          <div class="qty" role="group" aria-label="Quantity of ${p.name}">
            <button type="button" data-dec="${id}" aria-label="Decrease quantity" ${qty <= 1 ? "disabled" : ""}>−</button>
            <span aria-live="polite">${qty}</span>
            <button type="button" data-inc="${id}" aria-label="Increase quantity" ${qty >= MAX_QTY ? "disabled" : ""}>+</button>
          </div>
          <button type="button" class="remove-btn" data-remove="${id}" aria-label="Remove ${p.name} from cart">Remove</button>
        </div>
      </li>`;
  }).join("");

  const t = calculateTotals();
  $("subtotal").textContent = money(t.subtotal);
  $("discount-row").hidden = t.discount === 0;
  $("discount").textContent = "−" + money(t.discount);
  $("shipping").textContent = t.shipping === 0 ? "Free" : money(t.shipping);
  $("tax").textContent = money(t.tax);
  $("total").textContent = money(t.total);

  if (t.freeShipping) {
    $("ship-note").textContent = "You've got free shipping.";
  } else {
    $("ship-note").textContent = `Add ${money(FREE_SHIPPING_FROM - t.afterDiscount)} more for free shipping.`;
  }

  // Cart badge
  const count = totalItems();
  cartCount.textContent = count;
  cartCount.classList.remove("bump");
  void cartCount.offsetWidth; // restart the little animation
  cartCount.classList.add("bump");

  updateProductTags();
  saveCart();
}

// ----- Cart actions -----
function addToCart(id) {
  const current = cart[id] || 0;
  if (current >= MAX_QTY) {
    showToast(`You can buy up to ${MAX_QTY} of each product.`);
    return;
  }
  cart[id] = current + 1;
  renderCart();
  showToast(`${findProduct(id).name} added to cart`);
}

function changeQty(id, change) {
  const next = (cart[id] || 0) + change;
  if (next < 1 || next > MAX_QTY) return;
  cart[id] = next;
  renderCart();
}

function removeFromCart(id) {
  const name = findProduct(Number(id)).name;
  delete cart[id];
  renderCart();
  showToast(`${name} removed`);
}

function clearCart() {
  cart = {};
  promoCode = null;
  promoInput.value = "";
  setPromoMessage("", "");
  renderCart();
}

// ----- Promo codes -----
function setPromoMessage(text, type) {
  promoMsg.textContent = text;
  promoMsg.className = "promo-msg " + type;
}

function applyPromo(event) {
  event.preventDefault();
  const code = promoInput.value.trim().toUpperCase();
  if (!code) {
    setPromoMessage("Enter a promo code first.", "bad");
  } else if (PROMO_CODES[code]) {
    promoCode = code;
    setPromoMessage(`Code ${code} applied: ${PROMO_CODES[code].label}.`, "ok");
    renderCart();
  } else {
    setPromoMessage("That code isn't valid. Check it and try again.", "bad");
  }
}

// ----- Drawer open / close -----
function openCart() {
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
  document.body.classList.add("no-scroll");
  $("close-cart").focus();
}

function closeCart() {
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
  document.body.classList.remove("no-scroll");
  $("open-cart").focus();
}

// ----- Checkout -----
function checkout() {
  const t = calculateTotals();
  const items = totalItems();
  $("modal-text").textContent =
    `Thank you! ${items} item${items === 1 ? "" : "s"} for a total of ${money(t.total)}. This is a demo, so no payment was taken.`;
  clearCart();
  closeCart();
  modal.hidden = false;
  $("modal-close").focus();
}

// ----- Events -----
// One listener for the whole product grid and the cart list (event delegation)
grid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add]");
  if (btn) addToCart(Number(btn.dataset.add));
});

cartItemsEl.addEventListener("click", (e) => {
  const inc = e.target.closest("[data-inc]");
  const dec = e.target.closest("[data-dec]");
  const rem = e.target.closest("[data-remove]");
  if (inc) changeQty(inc.dataset.inc, 1);
  if (dec) changeQty(dec.dataset.dec, -1);
  if (rem) removeFromCart(rem.dataset.remove);
});

searchInput.addEventListener("input", renderProducts);
categorySelect.addEventListener("change", renderProducts);
sortSelect.addEventListener("change", renderProducts);

$("open-cart").addEventListener("click", openCart);
$("close-cart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
$("clear-btn").addEventListener("click", () => {
  clearCart();
  showToast("Cart cleared");
});
$("checkout-btn").addEventListener("click", checkout);
$("modal-close").addEventListener("click", () => (modal.hidden = true));
promoForm.addEventListener("submit", applyPromo);

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!modal.hidden) modal.hidden = true;
  else if (drawer.classList.contains("open")) closeCart();
});

// ----- Start -----
loadCart();
fillCategories();
renderProducts();
if (promoCode) {
  promoInput.value = promoCode;
  setPromoMessage(`Code ${promoCode} applied: ${PROMO_CODES[promoCode].label}.`, "ok");
}
renderCart();
