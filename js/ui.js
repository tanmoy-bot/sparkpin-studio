/* ==========================================================
   ui.js — rendering helpers for every visible piece of the shop
   Depends on: data.js, store.js
   ========================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* Escape any text that did not come from our own catalogue */
function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

const UI = (() => {
  const { money, discountPct } = Store;

  /* ---------- tiny building blocks ---------- */
  function tileStyle(p) {
    const h = p.hue;
    return `background: linear-gradient(135deg, hsl(${h} 85% 70%), hsl(${(h + 45) % 360} 80% 52%));`;
  }

  function starsHTML(rating, reviews) {
    const full = Math.floor(rating);
    const half = rating - full >= 0.5;
    let s = "";
    for (let i = 0; i < 5; i++) {
      if (i < full) s += "★";
      else if (i === full && half) s += "⯨";
      else s += "☆";
    }
    const count = reviews != null ? `<small>${rating.toFixed(1)} (${reviews.toLocaleString("en-IN")})</small>` : "";
    return `<span class="stars" aria-label="${rating} out of 5">${s}${count}</span>`;
  }

  function catName(id) {
    const c = CATEGORIES.find((x) => x.id === id);
    return c ? c.name : id;
  }

  /* ---------- toasts ---------- */
  function toast(message, type = "info", icon = "") {
    const host = $("#toasts");
    const t = document.createElement("div");
    t.className = `toast ${type}`;
    t.setAttribute("role", "status");
    t.innerHTML = `${icon ? `<span>${icon}</span>` : ""}<span>${esc(message)}</span>`;
    host.appendChild(t);
    setTimeout(() => {
      t.classList.add("out");
      setTimeout(() => t.remove(), 320);
    }, 2600);
    while (host.children.length > 3) host.firstChild.remove();
  }

  /* ---------- header badges ---------- */
  function renderBadges() {
    const cart = $("#cartBadge");
    const wish = $("#wishBadge");
    const cc = Store.cartCount();
    const wc = Store.state.wishlist.length;
    if (cart.textContent !== String(cc)) {
      cart.textContent = cc;
      cart.classList.add("bump");
      setTimeout(() => cart.classList.remove("bump"), 250);
    }
    wish.textContent = wc;
    cart.style.display = cc ? "grid" : "none";
    wish.style.display = wc ? "grid" : "none";
  }

  /* ---------- product card ---------- */
  function productCard(p, index = 0) {
    const off = discountPct(p);
    const wished = Store.isWished(p.id);
    const out = p.stock <= 0;
    const low = p.stock > 0 && p.stock <= 15;
    const tag = out ? `<span class="tag">SOLD OUT</span>`
      : p.badge === "new" ? `<span class="tag new">NEW</span>`
      : p.badge === "hot" ? `<span class="tag hot">🔥 HOT</span>`
      : off >= 25 ? `<span class="tag">-${off}%</span>` : "";

    return `
      <article class="card reveal" style="transition-delay:${Math.min(index, 8) * 45}ms" data-id="${p.id}">
        <div class="card-media" style="${tileStyle(p)}" data-open="${p.id}">
          ${tag}
          <span class="emoji" aria-hidden="true">${p.emoji}</span>
          <button class="wish ${wished ? "on" : ""}" data-wish="${p.id}"
            aria-label="${wished ? "Remove from" : "Add to"} wishlist">${wished ? "♥" : "♡"}</button>
          <button class="quick" data-open="${p.id}">Quick view</button>
        </div>
        <div class="card-body">
          <span class="card-cat">${esc(catName(p.cat))}</span>
          <h3 class="card-title" data-open="${p.id}">${esc(p.name)}</h3>
          ${starsHTML(p.rating, p.reviews)}
          <div class="price-row">
            <span class="price">${money(p.price)}</span>
            <span class="mrp">${money(p.mrp)}</span>
            <span class="off">${off}% off</span>
          </div>
          ${low ? `<span class="low-stock">Only ${p.stock} left!</span>` : ""}
          <button class="add-btn" data-add="${p.id}" ${out ? "disabled" : ""}>
            ${out ? "Out of stock" : "Add to cart"}
          </button>
        </div>
      </article>`;
  }

  /* ---------- main grid ---------- */
  function renderGrid() {
    const grid = $("#grid");
    const list = Store.visibleProducts();
    const shown = list.slice(0, Store.state.page * Store.PAGE_SIZE);

    grid.classList.toggle("list-view", Store.state.view === "list");
    $("#viewGrid").classList.toggle("active", Store.state.view === "grid");
    $("#viewList").classList.toggle("active", Store.state.view === "list");

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty">
          <div class="e-emoji">🔍</div>
          <h3>No products match</h3>
          <p>Try removing a filter or searching for something else.</p>
          <button class="btn btn-primary" style="margin-top:14px" id="emptyReset">Reset filters</button>
        </div>`;
    } else {
      grid.innerHTML = shown.map((p, i) => productCard(p, i)).join("");
    }

    $("#resultCount").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
    $("#loadMore").style.display = shown.length < list.length ? "flex" : "none";
    observeReveals();
  }

  /* ---------- active filter chips ---------- */
  function renderChips() {
    const f = Store.state.filters;
    const chips = [];
    if (f.query) chips.push({ k: "query", label: `“${f.query}”` });
    f.cats.forEach((c) => chips.push({ k: "cat:" + c, label: catName(c) }));
    if (f.maxPrice < 10000) chips.push({ k: "price", label: `Under ${money(f.maxPrice)}` });
    if (f.minRating) chips.push({ k: "rating", label: `${f.minRating}★ & up` });
    if (f.inStock) chips.push({ k: "stock", label: "In stock" });
    if (f.onlyDeals) chips.push({ k: "deals", label: "20%+ off" });

    $("#chips").innerHTML = chips.map((c) =>
      `<span class="chip">${esc(c.label)}<button data-chip="${esc(c.k)}" aria-label="Remove filter">✕</button></span>`
    ).join("");
  }

  /* ---------- category tiles + sidebar checkboxes ---------- */
  function renderCategories() {
    const active = Store.state.filters.cats;
    $("#catRow").innerHTML = CATEGORIES.map((c) => {
      const n = PRODUCTS.filter((p) => p.cat === c.id).length;
      return `
        <button class="cat-tile reveal ${active.includes(c.id) ? "active" : ""}" data-cat="${c.id}">
          <div class="c-emoji">${c.emoji}</div>
          <strong>${c.name}</strong>
          <small>${n} items</small>
        </button>`;
    }).join("");

    $("#filterCats").innerHTML = CATEGORIES.map((c) => {
      const n = PRODUCTS.filter((p) => p.cat === c.id).length;
      return `
        <label class="check">
          <input type="checkbox" value="${c.id}" ${active.includes(c.id) ? "checked" : ""}>
          <span>${c.emoji} ${c.name}</span><span class="count">${n}</span>
        </label>`;
    }).join("");
  }

  /* ---------- deals band ---------- */
  function renderDeals() {
    const deals = PRODUCTS.slice().sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 4);
    $("#dealGrid").innerHTML = deals.map((p) => `
      <button class="deal-card" data-open="${p.id}">
        <span class="d-emoji">${p.emoji}</span>
        <span>
          <strong>${esc(p.name)}</strong><br>
          <span class="d-price">${money(p.price)}</span><s>${money(p.mrp)}</s>
          <br><small>${discountPct(p)}% off</small>
        </span>
      </button>`).join("");
  }

  /* ---------- recently viewed ---------- */
  function renderRecent() {
    const ids = Store.state.recent;
    const section = $("#recentSection");
    section.style.display = ids.length ? "block" : "none";
    $("#recentGrid").innerHTML = ids.map(getProduct).filter(Boolean).slice(0, 4)
      .map((p, i) => productCard(p, i)).join("");
    observeReveals();
  }

  /* ---------- cart drawer ---------- */
  function renderCart() {
    const t = Store.totals();
    const body = $("#cartBody");
    const foot = $("#cartFoot");

    if (!t.lines.length) {
      body.innerHTML = `
        <div class="drawer-empty">
          <div class="e-emoji">🛒</div>
          <h3>Your cart is empty</h3>
          <p>Add something shiny and it will show up here.</p>
        </div>`;
      foot.style.display = "none";
      return;
    }

    foot.style.display = "block";
    const shipMsg = t.freeShip
      ? "🎉 You've unlocked <b>free shipping</b>!"
      : `Add <b>${money(t.toFree)}</b> more for free shipping`;

    body.innerHTML = `
      <div class="ship-meter">${shipMsg}<div class="meter"><i style="width:${t.progress}%"></i></div></div>
      ${t.lines.map((l) => `
        <div class="line-item">
          <div class="line-thumb" style="${tileStyle(l.product)}">${l.product.emoji}</div>
          <div>
            <h4>${esc(l.product.name)}</h4>
            <div class="unit">${money(l.product.price)} each</div>
            <div class="qty">
              <button data-dec="${l.id}" aria-label="Decrease quantity">−</button>
              <span>${l.qty}</span>
              <button data-inc="${l.id}" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div class="line-total">${money(l.product.price * l.qty)}
            <button class="rm" data-rm="${l.id}">Remove</button>
          </div>
        </div>`).join("")}`;

    const code = Store.state.coupon;
    foot.innerHTML = `
      <div class="coupon-row">
        <input id="couponInput" placeholder="Coupon code" value="${code ? esc(code) : ""}" ${code ? "readonly" : ""}>
        ${code
          ? `<button class="btn btn-ghost" id="couponRemove">Remove</button>`
          : `<button class="btn btn-ghost" id="couponApply">Apply</button>`}
      </div>
      <div class="sum-row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      ${t.discount ? `<div class="sum-row"><span>Discount (${esc(code)})</span><span class="disc">−${money(t.discount)}</span></div>` : ""}
      <div class="sum-row"><span>GST (18%)</span><span>${money(t.tax)}</span></div>
      <div class="sum-row"><span>Shipping</span><span>${t.shipping ? money(t.shipping) : "Free"}</span></div>
      <div class="sum-row total"><span>Total</span><span>${money(t.total)}</span></div>
      <p class="unit" style="margin:6px 0 12px;color:var(--ok);font-size:.82rem">
        You're saving ${money(t.savings + t.discount)} on this order
      </p>
      <button class="btn btn-primary btn-block" id="checkoutBtn">Checkout →</button>
      <p style="margin-top:8px;font-size:.75rem;color:var(--text-soft);text-align:center">
        Try codes: SAVE10 · MAKER20 · FLAT300 · FREESHIP
      </p>`;
  }

  /* ---------- wishlist drawer ---------- */
  function renderWishlist() {
    const body = $("#wishBody");
    const items = Store.state.wishlist.map(getProduct).filter(Boolean);
    if (!items.length) {
      body.innerHTML = `
        <div class="drawer-empty">
          <div class="e-emoji">💜</div>
          <h3>No favourites yet</h3>
          <p>Tap the heart on any product to save it here.</p>
        </div>`;
      return;
    }
    body.innerHTML = items.map((p) => `
      <div class="line-item">
        <div class="line-thumb" style="${tileStyle(p)}">${p.emoji}</div>
        <div>
          <h4>${esc(p.name)}</h4>
          <div class="unit">${money(p.price)}</div>
          <button class="btn btn-ghost" style="padding:6px 14px;margin-top:6px;font-size:.8rem" data-add="${p.id}">Add to cart</button>
        </div>
        <div class="line-total"><button class="rm" data-wish="${p.id}">Remove</button></div>
      </div>`).join("");
  }

  /* ---------- drawers & modals ---------- */
  let openDrawerEl = null;

  function openDrawer(id) {
    closeDrawer();
    const el = $("#" + id);
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    $("#overlay").classList.add("open");
    document.body.classList.add("no-scroll");
    openDrawerEl = el;
  }

  function closeDrawer() {
    if (openDrawerEl) {
      openDrawerEl.classList.remove("open");
      openDrawerEl.setAttribute("aria-hidden", "true");
      openDrawerEl = null;
    }
    $("#overlay").classList.remove("open");
    if (!$(".modal.open")) document.body.classList.remove("no-scroll");
  }

  function openModal(id) {
    $("#" + id).classList.add("open");
    $("#" + id).setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  }

  function closeModals() {
    $$(".modal.open").forEach((m) => {
      m.classList.remove("open");
      m.setAttribute("aria-hidden", "true");
    });
    if (!openDrawerEl) document.body.classList.remove("no-scroll");
  }

  /* ---------- product detail modal ---------- */
  function renderProductModal(id) {
    const p = getProduct(id);
    if (!p) return;
    const off = discountPct(p);
    const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 5);
    const out = p.stock <= 0;

    $("#pdContent").innerHTML = `
      <div class="pd">
        <div class="pd-media" style="${tileStyle(p)}"><span class="emoji">${p.emoji}</span></div>
        <div class="pd-info">
          <span class="card-cat">${esc(catName(p.cat))}</span>
          <h2>${esc(p.name)}</h2>
          ${starsHTML(p.rating, p.reviews)}
          <div class="price-row" style="margin-top:12px">
            <span class="price" style="font-size:1.7rem">${money(p.price)}</span>
            <span class="mrp">${money(p.mrp)}</span>
            <span class="off">${off}% off</span>
          </div>
          <p class="desc">${esc(p.desc)}</p>
          <ul class="spec-list">
            ${p.specs.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("")}
          </ul>
          <p class="${p.stock <= 15 ? "low-stock" : ""}" style="margin-bottom:12px;font-size:.85rem">
            ${out ? "Currently unavailable" : p.stock <= 15 ? `Hurry — only ${p.stock} left` : "✔ In stock, ships in 48 hours"}
          </p>
          <div class="pd-actions">
            <button class="btn btn-primary" data-add="${p.id}" style="flex:1" ${out ? "disabled" : ""}>Add to cart</button>
            <button class="icon-btn" data-wish="${p.id}" aria-label="Toggle wishlist">${Store.isWished(p.id) ? "♥" : "♡"}</button>
          </div>
        </div>
      </div>
      <div class="reviews">
        <h3>Customer reviews</h3>
        ${getReviews(p.id).map((r) => `
          <div class="review">
            <header><b>${esc(r.who)}</b>${starsHTML(r.stars)}</header>
            <p>${esc(r.text)}</p>
          </div>`).join("")}
        ${related.length ? `
          <h3 style="margin-top:18px">You may also like</h3>
          <div class="related">
            ${related.map((r) => `
              <button data-open="${r.id}">
                <div class="r-emoji">${r.emoji}</div>
                <div>${esc(r.name)}</div>
                <b>${money(r.price)}</b>
              </button>`).join("")}
          </div>` : ""}
      </div>`;
    openModal("productModal");
    $("#productModal .modal-card").scrollTop = 0;
  }

  /* ---------- search suggestions ---------- */
  function renderSuggestions(q) {
    const box = $("#suggest");
    q = q.trim().toLowerCase();
    if (q.length < 2) { box.classList.remove("open"); box.innerHTML = ""; return; }
    const hits = PRODUCTS.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5);
    if (!hits.length) {
      box.innerHTML = `<button disabled><span>No suggestions for “${esc(q)}”</span></button>`;
    } else {
      box.innerHTML = hits.map((p) => `
        <button data-open="${p.id}">
          <span class="s-emoji">${p.emoji}</span>
          <span><b>${esc(p.name)}</b><br><small>${money(p.price)} · ${esc(catName(p.cat))}</small></span>
        </button>`).join("");
    }
    box.classList.add("open");
  }

  /* ---------- scroll reveal ---------- */
  let observer = null;
  function observeReveals() {
    if (!("IntersectionObserver" in window)) {
      $$(".reveal").forEach((e) => e.classList.add("in"));
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            observer.unobserve(en.target);
          }
        });
      }, { threshold: 0.08 });
    }
    $$(".reveal:not(.in)").forEach((e) => observer.observe(e));
  }

  /* ---------- confetti ---------- */
  function confetti(count = 70) {
    const colors = ["#5b5cf0", "#00c2a8", "#ff5d8f", "#ffb020", "#8a5cf0"];
    for (let i = 0; i < count; i++) {
      const c = document.createElement("i");
      c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = Math.random() * 0.6 + "s";
      c.style.animationDuration = 2 + Math.random() * 1.8 + "s";
      c.style.transform = `rotate(${Math.random() * 360}deg)`;
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4500);
    }
  }

  return {
    toast, renderBadges, renderGrid, renderChips, renderCategories, renderDeals,
    renderRecent, renderCart, renderWishlist, renderProductModal, renderSuggestions,
    openDrawer, closeDrawer, openModal, closeModals, observeReveals, confetti,
    tileStyle, catName,
  };
})();
