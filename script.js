/*
  CRUMBS & ANDIE — GUEST ORDERING SETTINGS
  1) Replace MESSENGER_URL with your official Facebook Page Messenger link later.
  2) Update the sample prices and payment instructions below before publishing.
  This website has no backend. Orders are copied to the customer's clipboard,
  then Messenger opens so the customer can paste the message and press Send.
*/
const STORE_SETTINGS = {
  messengerUrl: "https://www.facebook.com/kim.emenem.grajo",
  currency: "PHP",
  locale: "en-PH",
  deliveryFee: 0 // Set your delivery fee here if you have a fixed fee. 0 = confirm in Messenger.
};

const PRODUCTS = [
  {
    id: "dulce-de-leche",
    name: "Dulce de Leche",
    description: "Soft caramel sponge with a rich dulce de leche filling.",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85",
    sizes: [{ label: '6-inch', price: 680 }, { label: '8-inch', price: 920 }]
  },
  {
    id: "ube-de-leche",
    name: "Ube de Leche",
    description: "Ube chiffon layered with a creamy leche flan-inspired filling.",
    image: "https://images.unsplash.com/photo-1562777717-dc6984f6b4c5?auto=format&fit=crop&w=900&q=85",
    sizes: [{ label: '6-inch', price: 720 }, { label: '8-inch', price: 980 }]
  }
];

const CUSTOM_PRICES = {
  sizes: { "6": 480, "8": 680, tier: 1250 },
  flavors: { "Vanilla Bean": 0, "Dark Chocolate": 60, "Ube Custard": 80, "Dulce de Leche": 60 },
  frostings: { "Swiss Meringue": 0, "Cream Cheese": 50, "Ganache Drip": 100 }
};

const money = value => new Intl.NumberFormat(STORE_SETTINGS.locale, {
  style: "currency", currency: STORE_SETTINGS.currency, maximumFractionDigits: 0
}).format(value);

let cart = [];
try {
  const saved = JSON.parse(localStorage.getItem("crumbsAndieCart") || "[]");
  if (Array.isArray(saved)) cart = saved.filter(item =>
    item && typeof item.name === "string" && Number.isFinite(Number(item.price)) &&
    Number.isFinite(Number(item.qty)) && Number(item.qty) > 0
  );
} catch (_) { cart = []; }

const $ = id => document.getElementById(id);
const total = () => cart.reduce((sum, item) => sum + item.price * item.qty, 0);
const saveCart = () => {
  try { localStorage.setItem("crumbsAndieCart", JSON.stringify(cart)); } catch (_) {}
};
const toast = message => {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
};

function renderProducts() {
  $("productGrid").innerHTML = PRODUCTS.map(product => `
    <article class="product-card">
      <div class="product-image"><img src="${product.image}" alt="${product.name}" loading="lazy"></div>
      <div class="product-info">
        <div class="product-top"><h3>${product.name}</h3><span class="price">${money(product.sizes[0].price)}+</span></div>
        <p>${product.description}</p>
        <div class="product-actions">
          <select aria-label="Choose ${product.name} size" id="size-${product.id}">
            ${product.sizes.map((size, index) => `<option value="${index}">${size.label} · ${money(size.price)}</option>`).join("")}
          </select>
          <button class="small-button" type="button" data-add-product="${product.id}">ADD TO CART +</button>
        </div>
      </div>
    </article>
  `).join("");

  document.querySelectorAll("[data-add-product]").forEach(button => {
    button.addEventListener("click", () => {
      const product = PRODUCTS.find(item => item.id === button.dataset.addProduct);
      const size = product.sizes[Number($(`size-${product.id}`).value)];
      addItem({ key: `${product.id}-${size.label}`, name: `${size.label} ${product.name}`, details: "Signature cake", price: size.price, qty: 1 });
    });
  });
}

function addItem(item) {
  const existing = cart.find(row => row.key === item.key);
  if (existing) existing.qty += 1;
  else cart.push(item);
  saveCart();
  renderCart();
  toast(`${item.name} added to your cart.`);
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  $("cartCount").textContent = count;
  $("cartItems").innerHTML = cart.map((item, index) => `
    <div class="cart-line">
      <div>
        <h4>${escapeHtml(item.name)}</h4>
        <p>${escapeHtml(item.details || "")}</p>
        <div class="qty-controls">
          <button type="button" aria-label="Decrease quantity" data-qty="${index}" data-change="-1">−</button>
          <span>${item.qty}</span>
          <button type="button" aria-label="Increase quantity" data-qty="${index}" data-change="1">+</button>
          <button class="remove-link" type="button" data-remove="${index}">Remove</button>
        </div>
      </div>
      <div class="cart-line-price">${money(item.price * item.qty)}</div>
    </div>
  `).join("");
  $("cartEmpty").hidden = cart.length > 0;
  $("cartFooter").hidden = cart.length === 0;
  $("cartSubtotal").textContent = money(total());

  document.querySelectorAll("[data-qty]").forEach(button => button.addEventListener("click", () => {
    const index = Number(button.dataset.qty);
    cart[index].qty += Number(button.dataset.change);
    if (cart[index].qty <= 0) cart.splice(index, 1);
    saveCart(); renderCart();
  }));
  document.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
    cart.splice(Number(button.dataset.remove), 1);
    saveCart(); renderCart();
  }));
}

function openCart() {
  $("cartDrawer").classList.add("open");
  $("cartDrawer").setAttribute("aria-hidden", "false");
  $("overlay").classList.add("show");
}
function closeLayers() {
  $("cartDrawer").classList.remove("open");
  $("cartDrawer").setAttribute("aria-hidden", "true");
  $("checkoutModal").classList.remove("open");
  $("checkoutModal").setAttribute("aria-hidden", "true");
  $("overlay").classList.remove("show");
}
function openCheckout() {
  if (!cart.length) return toast("Your cart is empty.");
  closeLayers();
  $("checkoutSummary").innerHTML = cart.map(item => `
    <div class="review-item"><span>${item.qty} × ${escapeHtml(item.name)}</span><strong>${money(item.price * item.qty)}</strong></div>
  `).join("");
  $("checkoutTotal").textContent = money(total());
  $("checkoutModal").classList.add("open");
  $("checkoutModal").setAttribute("aria-hidden", "false");
  $("overlay").classList.add("show");
  updateAddressField();
}
function updateAddressField() {
  const isDelivery = $("fulfillment").value === "Delivery";
  $("addressField").style.display = isDelivery ? "block" : "none";
  $("customerAddress").required = isDelivery;
}

function customCakePrice() {
  const size = $("cakeSize").value;
  const flavor = $("cakeFlavor").value;
  const frosting = $("cakeFrosting").value;
  return CUSTOM_PRICES.sizes[size] + CUSTOM_PRICES.flavors[flavor] + CUSTOM_PRICES.frostings[frosting];
}
function updateCustomPreview() {
  const size = $("cakeSize").value === "tier" ? "Two-tier" : `${$("cakeSize").value}-inch`;
  $("customDescription").textContent = `${size} · ${$("cakeFlavor").value}`;
  $("customPrice").textContent = money(customCakePrice());
}
function addCustomCake() {
  const sizeValue = $("cakeSize").value;
  const size = sizeValue === "tier" ? "Two-tier" : `${sizeValue}-inch`;
  const flavor = $("cakeFlavor").value;
  const frosting = $("cakeFrosting").value;
  const message = $("cakeMessage").value.trim();
  const details = `${flavor}, ${frosting}${message ? `, Message: "${message}"` : ""}`;
  const key = `custom-${sizeValue}-${flavor}-${frosting}-${message}`;
  addItem({ key, name: `${size} Custom Cake`, details, price: customCakePrice(), qty: 1 });
  openCart();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function buildOrderMessage(formData) {
  const lines = [
    "Hello, Crumbs & Andie! I would like to place an order.",
    "",
    "CUSTOMER DETAILS",
    `Name: ${formData.get("customerName").trim()}`,
    `Mobile: ${formData.get("phone").trim()}`,
    `Order type: ${formData.get("fulfillment")}`,
    `Preferred date: ${formData.get("orderDate")}`,
    ...(formData.get("fulfillment") === "Delivery" ? [`Delivery address: ${formData.get("address").trim()}`] : []),
    "",
    "ORDER ITEMS",
    ...cart.map(item => `• ${item.qty} × ${item.name} — ${money(item.price * item.qty)}${item.details ? `\n  ${item.details}` : ""}`),
    "",
    `ITEMS SUBTOTAL: ${money(total())}`,
    `Payment method: ${formData.get("payment")}`,
    ...(formData.get("notes").trim() ? [`Notes: ${formData.get("notes").trim()}`] : []),
    "",
    "Please confirm availability, delivery fee (if applicable), and payment instructions. Thank you!"
  ];
  return lines.join("\n");
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.appendChild(helper);
  helper.select();
  const success = document.execCommand("copy");
  helper.remove();
  if (!success) throw new Error("Copy failed");
  return true;
}

async function submitOrder(event) {
  event.preventDefault();
  $("formError").textContent = "";
  if (!cart.length) {
    $("formError").textContent = "Your cart is empty. Please add a cake first.";
    return;
  }
  const form = $("orderForm");
  if (!form.reportValidity()) return;
  const formData = new FormData(form);
  const message = buildOrderMessage(formData);
  try {
    await copyText(message);
    toast("Order details copied! Paste them into Messenger and press Send.");
    window.open(STORE_SETTINGS.messengerUrl, "_blank", "noopener,noreferrer");
  } catch (error) {
    $("formError").textContent = "Unable to copy automatically. Please try again or copy your order details manually.";
    return;
  }
  // Keep the cart until the customer has sent the message and the bakery confirms.
}

function initialize() {
  $("year").textContent = new Date().getFullYear();
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];
  $("orderDate").min = localToday;
  $("orderDate").value = localToday;
  renderProducts();
  renderCart();
  updateCustomPreview();

  ["cakeSize", "cakeFlavor", "cakeFrosting"].forEach(id => $(id).addEventListener("change", updateCustomPreview));
  $("addCustomBtn").addEventListener("click", addCustomCake);
  $("openCartBtn").addEventListener("click", openCart);
  $("closeCartBtn").addEventListener("click", closeLayers);
  $("closeCheckoutBtn").addEventListener("click", closeLayers);
  $("continueShoppingBtn").addEventListener("click", closeLayers);
  $("checkoutBtn").addEventListener("click", openCheckout);
  $("overlay").addEventListener("click", closeLayers);
  $("fulfillment").addEventListener("change", updateAddressField);
  $("orderForm").addEventListener("submit", submitOrder);
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeLayers(); });
}
document.addEventListener("DOMContentLoaded", initialize);
