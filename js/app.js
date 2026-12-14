/* Основна логіка магазину: каталог, обране, кошик і демонстраційні форми. */
const money = value => new Intl.NumberFormat("uk-UA").format(value) + " ₴";
const readStore = key => {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { return []; }
};
const saveStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const getProduct = id => products.find(product => product.id === Number(id));
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[char]));

function updateHeaderCounts() {
  const cart = readStore("elora-cart");
  const favorites = readStore("elora-favorites");
  document.querySelectorAll("#cart-count").forEach(el => el.textContent = cart.reduce((sum, item) => sum + item.quantity, 0));
  document.querySelectorAll("#favorite-count").forEach(el => el.textContent = favorites.length);
}
function toggleFavorite(id) {
  let favorites = readStore("elora-favorites");
  favorites = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id];
  saveStore("elora-favorites", favorites);
  updateHeaderCounts();
  return favorites.includes(id);
}
function addToCart(id, size = "One size", color = "") {
  const cart = readStore("elora-cart");
  const existing = cart.find(item => item.id === id && item.size === size && item.color === color);
  if (existing) existing.quantity += 1;
  else cart.push({id, size, color, quantity:1});
  saveStore("elora-cart", cart);
  updateHeaderCounts();
}
function productCard(product) {
  const favorite = readStore("elora-favorites").includes(product.id);
  return `<article class="product-card">
    <div class="product-image-wrap"><a href="product.html?id=${product.id}"><img src="${product.image}" alt="${escapeHTML(product.name)}" loading="lazy" onerror="this.onerror=null;this.src='images/placeholder.svg'"></a>
      ${product.tag ? `<span class="product-tag">${escapeHTML(product.tag)}</span>` : ""}
      <button class="favorite-button ${favorite ? "is-favorite" : ""}" data-favorite="${product.id}" aria-label="Додати в обране">${favorite ? "♥" : "♡"}</button>
    </div><div class="product-meta"><div><a class="product-name" href="product.html?id=${product.id}">${escapeHTML(product.name)}</a><p>${escapeHTML(product.color)}</p></div><strong>${money(product.price)}</strong></div>
    <a class="quick-add" href="product.html?id=${product.id}">Переглянути товар ↗</a>
  </article>`;
}
function bindFavoriteButtons() {
  document.querySelectorAll("[data-favorite]").forEach(button => button.addEventListener("click", () => {
    const active = toggleFavorite(Number(button.dataset.favorite));
    button.classList.toggle("is-favorite", active);
    button.textContent = active ? "♥" : "♡";
  }));
}
function renderFeatured() {
  const target = document.getElementById("featured-products");
  if (!target) return;
  target.innerHTML = products.slice(0,4).map(productCard).join("");
  bindFavoriteButtons();
}
function renderCatalog() {
  const target = document.getElementById("catalog-products");
  if (!target) return;
  const params = new URLSearchParams(location.search);
  const initialCategory = params.get("category");
  if (initialCategory) {
    const radio = document.querySelector(`input[name="category"][value="${CSS.escape(initialCategory)}"]`);
    if (radio) radio.checked = true;
  }
  const search = document.getElementById("search-input");
  const sort = document.getElementById("sort-select");
  const price = document.getElementById("price-filter");
  const output = document.getElementById("price-output");
  const render = () => {
    const category = document.querySelector('input[name="category"]:checked')?.value || "Усі";
    const sizes = [...document.querySelectorAll(".size-filter:checked")].map(input => input.value);
    const colors = [...document.querySelectorAll(".color-filter:checked")].map(input => input.value);
    const query = search.value.trim().toLocaleLowerCase("uk");
    let list = products.filter(product =>
      (category === "Усі" || product.category === category) &&
      product.price <= Number(price.value) &&
      (!sizes.length || sizes.some(size => product.sizes.includes(size))) &&
      (!colors.length || colors.includes(product.color)) &&
      (!query || `${product.name} ${product.category} ${product.color}`.toLocaleLowerCase("uk").includes(query))
    );
    if (sort.value === "price-asc") list.sort((a,b) => a.price-b.price);
    if (sort.value === "price-desc") list.sort((a,b) => b.price-a.price);
    if (sort.value === "name") list.sort((a,b) => a.name.localeCompare(b.name,"uk"));
    target.innerHTML = list.map(productCard).join("");
    document.getElementById("results-count").textContent = `Знайдено: ${list.length}`;
    document.getElementById("empty-products").classList.toggle("hidden", list.length > 0);
    bindFavoriteButtons();
    output.textContent = money(Number(price.value));
  };
  [search,sort,price,...document.querySelectorAll('input[name="category"],.size-filter,.color-filter')].forEach(el => el.addEventListener("input",render));
  document.getElementById("reset-filters").addEventListener("click", () => {
    search.value = ""; sort.value = "featured"; price.value = 5000;
    document.querySelector('input[name="category"][value="Усі"]').checked = true;
    document.querySelectorAll(".size-filter,.color-filter").forEach(el => el.checked = false);
    render();
  });
  render();
}
function renderProduct() {
  const target = document.getElementById("product-detail");
  if (!target) return;
  const product = getProduct(new URLSearchParams(location.search).get("id"));
  if (!product) { target.innerHTML = '<p class="empty-state">Товар не знайдено. <a href="catalog.html">Повернутися до каталогу</a></p>'; return; }
  target.innerHTML = `<div class="breadcrumbs"><a href="index.html">Головна</a> / <a href="catalog.html">Каталог</a> / ${escapeHTML(product.name)}</div>
    <div class="product-detail"><div class="detail-image"><img src="${product.image}" alt="${escapeHTML(product.name)}" onerror="this.onerror=null;this.src='images/placeholder.svg'"></div>
    <div class="detail-copy"><p class="eyebrow">${product.category.toUpperCase()} / ÉLORA</p><h1>${escapeHTML(product.name)}</h1><p class="detail-price">${money(product.price)} ${product.oldPrice ? `<del>${money(product.oldPrice)}</del>` : ""}</p>
    <p class="detail-description">${escapeHTML(product.description)}</p>
    <label class="field-label">Колір<select id="detail-color"><option>${escapeHTML(product.color)}</option></select></label>
    <label class="field-label">Розмір<select id="detail-size">${product.sizes.map(size => `<option>${escapeHTML(size)}</option>`).join("")}</select></label>
    <button class="btn btn-dark full-button" id="add-to-cart">Додати до кошика — ${money(product.price)}</button>
    <button class="detail-favorite" id="detail-favorite">${readStore("elora-favorites").includes(product.id) ? "♥ У списку бажань" : "♡ Додати до обраного"}</button>
    <div class="detail-note"><span>✧</span> Демонстраційна картка товару для навчального проєкту.</div></div></div>`;
  document.getElementById("add-to-cart").addEventListener("click", () => {
    addToCart(product.id, document.getElementById("detail-size").value, document.getElementById("detail-color").value);
    const button = document.getElementById("add-to-cart");
    button.textContent = "Додано до кошика ✓";
    setTimeout(() => button.textContent = `Додати до кошика — ${money(product.price)}`, 1600);
  });
  document.getElementById("detail-favorite").addEventListener("click", () => {
    const active = toggleFavorite(product.id);
    document.getElementById("detail-favorite").textContent = active ? "♥ У списку бажань" : "♡ Додати до обраного";
  });
}
function renderFavorites() {
  const target = document.getElementById("favorites-list");
  if (!target) return;
  const list = readStore("elora-favorites").map(getProduct).filter(Boolean);
  target.innerHTML = list.map(productCard).join("");
  document.getElementById("favorites-empty").classList.toggle("hidden", list.length > 0);
  bindFavoriteButtons();
}
function renderCart() {
  const target = document.getElementById("cart-content");
  if (!target) return;
  const cart = readStore("elora-cart");
  if (!cart.length) {
    target.innerHTML = '<div class="empty-state cart-empty">Твій кошик поки порожній. <a href="catalog.html">Перейти до покупок ↗</a></div>';
    return;
  }
  const rows = cart.map((item,index) => {
    const product = getProduct(item.id);
    if (!product) return "";
    return `<div class="cart-item"><img src="${product.image}" alt="${escapeHTML(product.name)}" onerror="this.onerror=null;this.src='images/placeholder.svg'"><div class="cart-item-info"><a href="product.html?id=${product.id}">${escapeHTML(product.name)}</a><p>${escapeHTML(item.color || product.color)} · ${escapeHTML(item.size)}</p><strong>${money(product.price)}</strong><div class="quantity-control"><button data-quantity="${index}" data-change="-1">−</button><span>${item.quantity}</span><button data-quantity="${index}" data-change="1">+</button></div></div><button class="remove-item" data-remove="${index}" aria-label="Видалити">×</button></div>`;
  }).join("");
  const total = cart.reduce((sum,item) => sum + (getProduct(item.id)?.price || 0) * item.quantity,0);
  target.innerHTML = `<div class="cart-items">${rows}</div><aside class="cart-summary"><h3>Підсумок</h3><div><span>Товари</span><strong>${money(total)}</strong></div><div><span>Доставка</span><span>Розраховується окремо</span></div><div class="total-line"><span>Разом</span><strong>${money(total)}</strong></div><button class="btn btn-dark full-button" id="checkout-button">Оформити замовлення</button><p class="form-note">Демонстраційне оформлення. Реальна оплата не здійснюється.</p></aside>`;
  target.querySelectorAll("[data-quantity]").forEach(button => button.addEventListener("click", () => {
    const index = Number(button.dataset.quantity), change = Number(button.dataset.change);
    cart[index].quantity += change;
    if (cart[index].quantity <= 0) cart.splice(index,1);
    saveStore("elora-cart",cart); updateHeaderCounts(); renderCart();
  }));
  target.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
    cart.splice(Number(button.dataset.remove),1); saveStore("elora-cart",cart); updateHeaderCounts(); renderCart();
  }));
  document.getElementById("checkout-button").addEventListener("click", showCheckout);
}
function showCheckout() {
  const target = document.getElementById("cart-content");
  const total = readStore("elora-cart").reduce((sum,item) => sum + (getProduct(item.id)?.price || 0) * item.quantity,0);
  target.innerHTML = `<form class="checkout-form" id="checkout-form"><p class="eyebrow">ОСТАННІЙ КРОК</p><h2>Оформлення замовлення</h2><p>Заповни демонстраційну форму, щоб переглянути процес оформлення.</p><label>Ім’я та прізвище<input name="name" required></label><label>Телефон<input name="phone" type="tel" required placeholder="+380..."></label><label>Електронна пошта<input name="email" type="email" required></label><label>Місто та адреса доставки<input name="address" required></label><label>Коментар<textarea name="comment" rows="3"></textarea></label><div class="total-line"><span>Сума замовлення</span><strong>${money(total)}</strong></div><button class="btn btn-dark full-button" type="submit">Підтвердити (демо)</button><p class="form-note">Це навчальна симуляція: дані нікуди не надсилаються, оплата не проводиться.</p></form>`;
  document.getElementById("checkout-form").addEventListener("submit", event => {
    event.preventDefault();
    target.innerHTML = '<div class="success-message"><span>✓</span><h2>Дякуємо за замовлення!</h2><p>Демонстрацію успішно завершено. Реальне замовлення не створено.</p><a class="btn btn-dark" href="catalog.html">Повернутися до каталогу</a></div>';
    saveStore("elora-cart",[]); updateHeaderCounts();
  });
}
function bindForms() {
  const form = document.getElementById("contact-form");
  if (form) form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const subject = encodeURIComponent("Повідомлення з сайту ÉLORA Boutique");
    const body = encodeURIComponent(`Ім’я: ${data.get("name")}\\nEmail: ${data.get("email")}\\n\\n${data.get("message")}`);
    location.href = `mailto:a.ponomar_femp_17_24_b_d@knute.edu.ua?subject=${subject}&body=${body}`;
  });
}
function bindMobileMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "×" : "☰";
  });
}
document.addEventListener("DOMContentLoaded", () => {
  updateHeaderCounts(); bindMobileMenu(); renderFeatured(); renderCatalog();
  renderProduct(); renderFavorites(); renderCart(); bindForms();
});
