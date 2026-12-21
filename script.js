import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, query, orderBy,
  updateDoc, deleteDoc, doc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// Firebase web app configuration
const firebaseConfig = {
  apiKey: "AIzaSyD0jnQSbDHcD_aEw5ovC87DrXOH1a_fs8A",
  authDomain: "crumbs-andie.firebaseapp.com",
  projectId: "crumbs-andie",
  storageBucket: "crumbs-andie.firebasestorage.app",
  messagingSenderId: "340870761249",
  appId: "1:340870761249:web:3b833ab861932546bc0c60",
  measurementId: "G-8QDQ58KCR6"
};

// IMPORTANT: Replace this with the exact email you will create in Firebase Authentication.
const OWNER_EMAIL = "Anncherylchiu@gmail.com";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const STORE_SETTINGS = { currency: "PHP", locale: "en-PH" };
const PRODUCTS = [
  { id: "ube-de-leche", name: "Ube de Leche", description: "Purple-frosted cake with a rich caramel topping, finished with piped frosting.", image: "images/ube-de-leche.webp", sizes: [{ label: "8x6", price: 800 }] },
  { id: "dulce-de-leche", name: "Dulce de Leche", description: "Cake topped with caramelized dulce de leche pieces, white frosting rosettes, and caramel drizzle.", image: "images/dulce-de-leche.webp", sizes: [{ label: "8x2", price: 800 }] },
  { id: "graduation-cake", name: "Graduation Cake", description: "Vanilla-flavored celebration cake decorated with a graduation cap and diploma.", image: "images/graduation-cake.webp", sizes: [{ label: "7x4", price: 800 }] },
  { id: "new-year-cake", name: "New Year Cake", description: "Vanilla cake decorated with festive red and gold New Year details.", image: "images/new-year-cake.webp", sizes: [{ label: "7x2", price: 600 }] }
];

const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat(STORE_SETTINGS.locale, { style: "currency", currency: STORE_SETTINGS.currency, maximumFractionDigits: 0 }).format(value);
let cart = [];
try {
  const saved = JSON.parse(localStorage.getItem("crumbsAndieCart") || "[]");
  if (Array.isArray(saved)) cart = saved.filter(item => item && typeof item.name === "string" && Number.isFinite(Number(item.price)) && Number.isFinite(Number(item.qty)) && Number(item.qty) > 0);
} catch { cart = []; }

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 3000);
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
}
const total = () => cart.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
function saveCart() { localStorage.setItem("crumbsAndieCart", JSON.stringify(cart)); }

function renderProducts() {
  $("productGrid").innerHTML = PRODUCTS.map(product => `
    <article class="product-card">
      <div class="product-image"><img src="${product.image}" alt="${escapeHtml(product.name)}" loading="lazy"></div>
      <div class="product-info"><div class="product-top"><h3>${escapeHtml(product.name)}</h3><span class="price">${money(product.sizes[0].price)}+</span></div>
      <p>${escapeHtml(product.description)}</p><div class="product-actions">
      <select aria-label="Choose ${escapeHtml(product.name)} size" id="size-${product.id}">
        ${product.sizes.map((size, index) => `<option value="${index}">${size.label} · ${money(size.price)}</option>`).join("")}
      </select><button class="small-button" type="button" data-add-product="${product.id}">ADD TO CART +</button></div></div>
    </article>`).join("");
  document.querySelectorAll("[data-add-product]").forEach(button => button.addEventListener("click", () => {
    const product = PRODUCTS.find(item => item.id === button.dataset.addProduct);
    const size = product.sizes[Number($(`size-${product.id}`).value)];
    addItem({ key: `${product.id}-${size.label}`, name: `${size.label} ${product.name}`, details: `Size: ${size.label}`, price: size.price, qty: 1 });
  }));
}
function addItem(item) {
  const existing = cart.find(row => row.key === item.key);
  if (existing) existing.qty += 1; else cart.push(item);
  saveCart(); renderCart(); toast(`${item.name} added to your cart.`);
}
function renderCart() {
  $("cartCount").textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  $("cartItems").innerHTML = cart.map((item, index) => `
    <div class="cart-line"><div><h4>${escapeHtml(item.name)}</h4><p>${escapeHtml(item.details || "")}</p>
    <div class="qty-controls"><button type="button" data-qty="${index}" data-change="-1">−</button><span>${item.qty}</span>
    <button type="button" data-qty="${index}" data-change="1">+</button><button class="remove-link" type="button" data-remove="${index}">Remove</button></div></div>
    <div class="cart-line-price">${money(item.price * item.qty)}</div></div>`).join("");
  $("cartEmpty").hidden = cart.length > 0;
  $("cartFooter").hidden = cart.length === 0;
  $("cartSubtotal").textContent = money(total());
  document.querySelectorAll("[data-qty]").forEach(button => button.addEventListener("click", () => {
    const i = Number(button.dataset.qty); cart[i].qty += Number(button.dataset.change);
    if (cart[i].qty <= 0) cart.splice(i, 1); saveCart(); renderCart();
  }));
  document.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
    cart.splice(Number(button.dataset.remove), 1); saveCart(); renderCart();
  }));
}
function openCart() {
  $("cartDrawer").classList.add("open"); $("cartDrawer").setAttribute("aria-hidden", "false");
  $("overlay").classList.add("show");
}
function closeLayers() {
  ["cartDrawer", "checkoutModal", "loginModal"].forEach(id => {
    $(id).classList.remove("open"); $(id).setAttribute("aria-hidden", "true");
  });
  $("overlay").classList.remove("show");
}
function openCheckout() {
  if (!cart.length) return toast("Your cart is empty.");
  closeLayers();
  $("checkoutSummary").innerHTML = cart.map(item => `<div class="review-item"><span>${item.qty} × ${escapeHtml(item.name)}</span><strong>${money(item.price * item.qty)}</strong></div>`).join("");
  $("checkoutTotal").textContent = money(total());
  $("checkoutModal").classList.add("open"); $("checkoutModal").setAttribute("aria-hidden", "false");
  $("overlay").classList.add("show"); updateAddressField();
}
function updateAddressField() {
  const delivery = $("fulfillment").value === "Delivery";
  $("addressField").style.display = delivery ? "block" : "none";
  $("customerAddress").required = delivery;
}

async function submitOrder(event) {
  event.preventDefault();
  $("formError").textContent = "";
  if (!cart.length) { $("formError").textContent = "Your cart is empty. Please add a cake first."; return; }
  const form = $("orderForm");
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const fulfillment = data.get("fulfillment");
  const order = {
    customerName: String(data.get("customerName")).trim(),
    phone: String(data.get("phone")).trim(),
    fulfillment,
    orderDate: String(data.get("orderDate")),
    address: fulfillment === "Delivery" ? String(data.get("address")).trim() : "",
    notes: String(data.get("notes") || "").trim(),
    payment: String(data.get("payment")),
    items: cart.map(item => ({ name: String(item.name), details: String(item.details || ""), price: Number(item.price), qty: Number(item.qty) })),
    subtotal: total(),
    status: "Pending",
    createdAt: serverTimestamp()
  };
  if (!order.customerName || !order.phone || (fulfillment === "Delivery" && !order.address)) {
    $("formError").textContent = "Please complete all required customer details."; return;
  }
  const submit = $("placeOrderBtn"); submit.disabled = true; submit.textContent = "Submitting order...";
  try {
    await addDoc(collection(db, "orders"), order);
    cart = []; saveCart(); renderCart(); form.reset();
    $("orderDate").value = localDateString(); updateAddressField(); closeLayers();
    toast("Your order has been submitted successfully. Thank you!");
  } catch (error) {
    console.error(error);
    $("formError").textContent = "We couldn't submit your order. Please check your internet connection and try again.";
  } finally {
    submit.disabled = false; submit.textContent = "Place Order";
  }
}
function localDateString() {
  const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function showLogin() {
  $("loginError").textContent = "";
  $("loginModal").classList.add("open"); $("loginModal").setAttribute("aria-hidden", "false");
  $("overlay").classList.add("show");
}
async function adminLogin(event) {
  event.preventDefault(); $("loginError").textContent = "";
  const data = new FormData(event.currentTarget);
  const email = String(data.get("email")).trim().toLowerCase();
  const password = String(data.get("password"));
  if (OWNER_EMAIL.includes("REPLACE_") || email !== OWNER_EMAIL.toLowerCase()) {
    $("loginError").textContent = "This email is not authorized for owner access. Set OWNER_EMAIL in script.js first."; return;
  }
  try {
    await signInWithEmailAndPassword(auth, email, password);
    closeLayers(); $("adminSection").hidden = false;
    $("adminSection").scrollIntoView({ behavior: "smooth" });
    await loadOrders();
  } catch (error) {
    console.error(error); $("loginError").textContent = "Login failed. Check your email and password.";
  }
}
async function loadOrders() {
  $("adminMessage").textContent = "Loading orders...";
  $("ordersList").innerHTML = "";
  try {
    const snapshot = await getDocs(query(collection(db, "orders"), orderBy("createdAt", "desc")));
    const orders = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    const pending = orders.filter(o => o.status === "Pending").length;
    const completed = orders.filter(o => o.status === "Completed").length;
    const sales = orders.filter(o => o.status === "Completed").reduce((sum, o) => sum + Number(o.subtotal || 0), 0);
    $("totalOrders").textContent = orders.length;
    $("pendingOrders").textContent = pending;
    $("completedOrders").textContent = completed;
    $("salesSummary").textContent = money(sales);
    $("adminMessage").textContent = orders.length ? `${orders.length} order(s) found.` : "No orders yet.";
    if (!orders.length) { $("ordersList").innerHTML = '<p class="muted">No customer orders yet.</p>'; return; }
    $("ordersList").innerHTML = orders.map(order => {
      const date = order.createdAt?.toDate ? order.createdAt.toDate().toLocaleString() : "Just submitted";
      const items = Array.isArray(order.items) ? order.items : [];
      return `<article class="order-card">
        <div class="order-card-top"><div><span class="order-id">Order #${escapeHtml(order.id.slice(0, 8))}</span><h4>${escapeHtml(order.customerName)}</h4><small>${escapeHtml(date)}</small></div>
        <span class="status status-${String(order.status || "Pending").toLowerCase()}">${escapeHtml(order.status || "Pending")}</span></div>
        <div class="order-details"><p><strong>Mobile:</strong> ${escapeHtml(order.phone)}</p><p><strong>Type:</strong> ${escapeHtml(order.fulfillment)}</p>
        ${order.address ? `<p><strong>Address:</strong> ${escapeHtml(order.address)}</p>` : ""}
        <p><strong>Payment:</strong> ${escapeHtml(order.payment)}</p><p><strong>Preferred date:</strong> ${escapeHtml(order.orderDate)}</p>
        ${order.notes ? `<p><strong>Notes:</strong> ${escapeHtml(order.notes)}</p>` : ""}</div>
        <div class="admin-order-items">${items.map(i => `<p>${Number(i.qty)} × ${escapeHtml(i.name)} — ${money(Number(i.price) * Number(i.qty))}<small>${escapeHtml(i.details || "")}</small></p>`).join("")}</div>
        <div class="order-card-bottom"><strong>Total: ${money(Number(order.subtotal || 0))}</strong>
          <div class="order-actions"><select data-status="${order.id}" aria-label="Update order status">
            ${["Pending", "Confirmed", "Completed", "Rejected"].map(s => `<option value="${s}" ${order.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select><button class="small-button" data-save-status="${order.id}">Update</button><button class="remove-order" data-delete-order="${order.id}">Delete</button></div>
        </div>
      </article>`;
    }).join("");
    document.querySelectorAll("[data-save-status]").forEach(button => button.addEventListener("click", async () => {
      const id = button.dataset.saveStatus, status = document.querySelector(`[data-status="${CSS.escape(id)}"]`).value;
      try { await updateDoc(doc(db, "orders", id), { status }); toast("Order status updated."); await loadOrders(); }
      catch (e) { console.error(e); $("adminMessage").textContent = "Unable to update order. Check Firestore rules."; }
    }));
    document.querySelectorAll("[data-delete-order]").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Delete this order permanently?")) return;
      try { await deleteDoc(doc(db, "orders", button.dataset.deleteOrder)); toast("Order deleted."); await loadOrders(); }
      catch (e) { console.error(e); $("adminMessage").textContent = "Unable to delete order. Check Firestore rules."; }
    }));
  } catch (error) {
    console.error(error); $("adminMessage").textContent = "Unable to load orders. Check that Firestore is created and its security rules are published.";
  }
}
async function adminLogout() {
  await signOut(auth); $("adminSection").hidden = true; $("ordersList").innerHTML = '<p class="muted">Log in to view orders.</p>'; toast("You have logged out.");
}

function initialize() {
  $("year").textContent = new Date().getFullYear();
  $("orderDate").min = localDateString(); $("orderDate").value = localDateString();
  renderProducts(); renderCart(); updateAddressField();
  $("openCartBtn").addEventListener("click", openCart);
  $("closeCartBtn").addEventListener("click", closeLayers);
  $("closeCheckoutBtn").addEventListener("click", closeLayers);
  $("closeLoginBtn").addEventListener("click", closeLayers);
  $("continueShoppingBtn").addEventListener("click", closeLayers);
  $("checkoutBtn").addEventListener("click", openCheckout);
  $("overlay").addEventListener("click", closeLayers);
  $("fulfillment").addEventListener("change", updateAddressField);
  $("orderForm").addEventListener("submit", submitOrder);
  $("adminAccessBtn").addEventListener("click", showLogin);
  $("adminLoginForm").addEventListener("submit", adminLogin);
  $("adminLogoutBtn").addEventListener("click", adminLogout);
  $("refreshOrdersBtn").addEventListener("click", loadOrders);
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeLayers(); });
  onAuthStateChanged(auth, user => {
    if (user && OWNER_EMAIL !== "REPLACE_WITH_YOUR_ADMIN_EMAIL" && user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()) {
      $("adminSection").hidden = false;
      loadOrders();
    } else {
      $("adminSection").hidden = true;
    }
  });
}
document.addEventListener("DOMContentLoaded", initialize);
