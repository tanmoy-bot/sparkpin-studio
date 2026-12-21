/* ==========================================================
   buddy-shop.js — storefront logic
   Reads products from the local IndexedDB and writes orders to it.
   ========================================================== */

(async function Shop() {
  const { money, esc, off, ICONS, imgHTML, toast } = Buddy;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const CART_KEY = "buddy.cart.v1";
  const FREE_SHIP = 999;
  const SHIP_FEE = 79;
  const GST = 18;

  let products = [];
  let cart = loadCart();
  let sort = "pop";
  let maxPrice = 4000;
  const f = { q: "", cat: "", brands: [], max: 4000, stock: false };

  /* ---------- cart storage ---------- */
  function loadCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { /* ignore */ }
  }

  const byId = (id) => products.find((p) => p.id === Number(id));
  const catName = (id) => (Buddy.CATEGORIES.find((c) => c.id === id) || {}).name || id;

  function lines() {
    return cart.map((l) => ({ p: byId(l.id), qty: l.qty })).filter((l) => l.p);
  }

  function totals() {
    const ls = lines();
    const subtotal = ls.reduce((s, l) => s + l.p.price * l.qty, 0);
    const shipping = !subtotal || subtotal >= FREE_SHIP ? 0 : SHIP_FEE;
    const total = subtotal + shipping;
    const gst = Math.round(total * GST / (100 + GST));
    return { subtotal, shipping, total, gst, toFree: Math.max(0, FREE_SHIP - subtotal), pct: Math.min(100, subtotal / FREE_SHIP * 100) };
  }

  /* ---------- cart actions ---------- */
  function addToCart(id, qty = 1) {
    const p = byId(id);
    if (!p || p.stock <= 0) { toast("This item is out of stock", "err"); return false; }
    const line = cart.find((l) => l.id === p.id);
    const next = (line ? line.qty : 0) + qty;
    if (next > p.stock) { toast(`Only ${p.stock} in stock`, "err"); return false; }
    if (next > 20) { toast("Maximum 20 per item", "err"); return false; }
    if (line) line.qty = next; else cart.push({ id: p.id, qty });
    saveCart();
    renderCart();
    toast(`Added: ${p.name}`, "good");
    return true;
  }

  function setQty(id, qty) {
    const p = byId(id);
    const line = cart.find((l) => l.id === Number(id));
    if (!line || !p) return;
    if (qty <= 0) cart = cart.filter((l) => l !== line);
    else if (qty > p.stock) { toast(`Only ${p.stock} in stock`, "err"); return; }
    else line.qty = qty;
    saveCart();
    renderCart();
  }

  /* ---------- small renderers ---------- */
  function stars(r, n) {
    const full = Math.round(r);
    return `<span class="stars">${"★".repeat(full)}${"☆".repeat(5 - full)}<small>${r.toFixed(1)} (${n.toLocaleString("en-IN")})</small></span>`;
  }

  function stockLine(p) {
    if (p.stock <= 0) return `<div class="stock none">Out of stock</div>`;
    if (p.stock <= 10) return `<div class="stock low">Only ${p.stock} left</div>`;
    return `<div class="stock ok">In stock</div>`;
  }

  function card(p) {
    const d = off(p);
    return `
      <article class="pc">
        <div class="pimg" data-open="${p.id}">
          ${p.stock <= 0 ? '<span class="tag out">SOLD OUT</span>' : d >= 20 ? `<span class="tag">${d}% OFF</span>` : ""}
          ${imgHTML(p)}
        </div>
        <div class="cat-name">${esc(p.brand)} · ${esc(catName(p.cat))}</div>
        <h3 data-open="${p.id}">${esc(p.name)}</h3>
        ${stars(p.rating, p.reviews)}
        <div class="price"><b>${money(p.price)}</b><s>${money(p.mrp)}</s><i>${d}% off</i></div>
        ${stockLine(p)}
        <button class="btn btn-dark btn-block" data-add="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>Add to cart</button>
      </article>`;
  }

  /* ---------- catalogue ---------- */
  function filtered() {
    const q = f.q.trim().toLowerCase();
    let list = products.filter((p) => {
      if (q && !`${p.name} ${p.sku} ${p.brand} ${p.desc}`.toLowerCase().includes(q)) return false;
      if (f.cat && p.cat !== f.cat) return false;
      if (f.brands.length && !f.brands.includes(p.brand)) return false;
      if (p.price > f.max) return false;
      if (f.stock && p.stock <= 0) return false;
      return true;
    });
    const s = {
      pop: (a, b) => b.reviews - a.reviews,
      lo: (a, b) => a.price - b.price,
      hi: (a, b) => b.price - a.price,
      rate: (a, b) => b.rating - a.rating,
      off: (a, b) => off(b) - off(a),
    }[sort];
    return list.sort(s);
  }

  function renderGrid() {
    const list = filtered();
    $("#resultCount").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
    $("#grid").innerHTML = list.length
      ? list.map(card).join("")
      : `<div class="empty"><h3>No products found</h3><p>Try a different search or reset the filters.</p></div>`;
  }

  function renderFeatured() {
    $("#featGrid").innerHTML = products.filter((p) => p.featured).slice(0, 4).map(card).join("");
  }

  function renderHeroCards() {
    $("#heroCards").innerHTML = products.filter((p) => p.featured).slice(0, 4).map((p) => `
      <div class="pc" style="cursor:pointer" data-open="${p.id}">
        <div class="pimg">${imgHTML(p)}</div>
        <b style="font-size:.85rem">${esc(p.name)}</b>
        <div class="muted" style="font-size:.8rem">${money(p.price)}</div>
      </div>`).join("");
  }

  function renderCategories() {
    const counts = {};
    products.forEach((p) => { counts[p.cat] = (counts[p.cat] || 0) + 1; });

    $("#navCats").innerHTML =
      `<button data-cat="" class="${f.cat === "" ? "on" : ""}">All</button>` +
      Buddy.CATEGORIES.map((c) => `<button data-cat="${c.id}" class="${f.cat === c.id ? "on" : ""}">${c.name}</button>`).join("");

    $("#catGrid").innerHTML = Buddy.CATEGORIES.map((c) => `
      <button class="cat" data-cat="${c.id}" data-scroll>
        ${ICONS[c.icon]}<b>${c.name}</b><span>${counts[c.id] || 0} products</span>
      </button>`).join("");

    $("#fCats").innerHTML = Buddy.CATEGORIES.map((c) => `
      <label class="chk"><input type="radio" name="fcat" value="${c.id}" ${f.cat === c.id ? "checked" : ""}> ${c.name}<em>${counts[c.id] || 0}</em></label>`).join("");
  }

  function renderBrands() {
    const brands = [...new Set(products.map((p) => p.brand))].sort();
    $("#fBrands").innerHTML = brands.map((b) => `
      <label class="chk"><input type="checkbox" value="${esc(b)}" ${f.brands.includes(b) ? "checked" : ""}> ${esc(b)}</label>`).join("");
  }

  /* ---------- cart UI ---------- */
  function renderCart() {
    const ls = lines();
    const t = totals();
    const n = ls.reduce((s, l) => s + l.qty, 0);
    const badge = $("#cartCount");
    badge.textContent = n;
    badge.style.display = n ? "grid" : "none";

    if (!ls.length) {
      $("#cartBody").innerHTML = `<div class="empty" style="padding:70px 0"><h3>Your cart is empty</h3><p>Add components to get started.</p></div>`;
      $("#cartFoot").style.display = "none";
      return;
    }
    $("#cartFoot").style.display = "block";
    $("#cartBody").innerHTML = `
      <p style="padding-top:12px;font-size:.85rem">${t.toFree
        ? `Add <b>${money(t.toFree)}</b> more for <b>free shipping</b>`
        : "✔ You've unlocked <b>free shipping</b>"}</p>
      <div class="meter"><i style="width:${t.pct}%"></i></div>
      ${ls.map((l) => `
        <div class="li">
          <div class="pimg">${imgHTML(l.p)}</div>
          <div>
            <h4>${esc(l.p.name)}</h4>
            <div class="sku">${esc(l.p.sku)} · ${money(l.p.price)}</div>
            <div class="qty">
              <button data-dec="${l.p.id}" aria-label="Decrease">−</button><span>${l.qty}</span><button data-inc="${l.p.id}" aria-label="Increase">+</button>
            </div>
          </div>
          <div><b>${money(l.p.price * l.qty)}</b><button class="rm" data-rm="${l.p.id}">Remove</button></div>
        </div>`).join("")}`;
    $("#cartFoot").innerHTML = `
      <div class="row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      <div class="row"><span>Shipping</span><span>${t.shipping ? money(t.shipping) : "Free"}</span></div>
      <div class="row"><span class="muted">incl. GST (18%)</span><span class="muted">${money(t.gst)}</span></div>
      <div class="row t"><span>Total</span><span>${money(t.total)}</span></div>
      <button class="btn btn-primary btn-block" id="goCheckout" style="margin-top:14px">Proceed to checkout</button>`;
  }

  /* ---------- drawers and modals ---------- */
  function openDrawer() {
    $("#cartDrawer").classList.add("open");
    $("#cartDrawer").setAttribute("aria-hidden", "false");
    $("#shade").classList.add("open");
    document.body.classList.add("lock");
  }
  function openModal(id) {
    $("#" + id).classList.add("open");
    $("#" + id).setAttribute("aria-hidden", "false");
    document.body.classList.add("lock");
  }
  function closeAll() {
    $("#cartDrawer").classList.remove("open");
    $("#shade").classList.remove("open");
    $$(".modal.open").forEach((m) => { m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); });
    document.body.classList.remove("lock");
  }

  /* ---------- product detail ---------- */
  function openProduct(id) {
    const p = byId(id);
    if (!p) return;
    const d = off(p);
    const related = products.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
    $("#pBody").innerHTML = `
      <div class="pd">
        <div class="pimg">${imgHTML(p)}</div>
        <div class="pd-info">
          <div class="cat-name" style="margin:0">${esc(p.brand)} · ${esc(catName(p.cat))}</div>
          <h2>${esc(p.name)}</h2>
          ${stars(p.rating, p.reviews)}
          <div class="sku" style="margin-top:4px">SKU: ${esc(p.sku)}</div>
          <div class="price" style="padding-top:14px"><b style="font-size:1.8rem">${money(p.price)}</b><s>${money(p.mrp)}</s><i>${d}% off</i></div>
          <div class="muted" style="font-size:.78rem">Inclusive of all taxes</div>
          <p style="margin:14px 0">${esc(p.desc)}</p>
          <table class="specs">${Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
          ${stockLine(p)}
          <div class="pd-actions">
            <div class="qty"><button id="pdMinus">−</button><span id="pdQty">1</span><button id="pdPlus">+</button></div>
            <button class="btn btn-primary" style="flex:1" id="pdAdd" ${p.stock <= 0 ? "disabled" : ""}>Add to cart</button>
          </div>
        </div>
      </div>
      ${related.length ? `<div style="padding:0 28px 28px"><h3 style="margin-bottom:12px">Related products</h3><div class="grid">${related.map(card).join("")}</div></div>` : ""}`;

    let q = 1;
    $("#pdMinus").onclick = () => { q = Math.max(1, q - 1); $("#pdQty").textContent = q; };
    $("#pdPlus").onclick = () => { q = Math.min(p.stock, q + 1); $("#pdQty").textContent = q; };
    $("#pdAdd").onclick = () => { if (addToCart(p.id, q)) { closeAll(); openDrawer(); } };
    openModal("pModal");
    $("#pModal .mcard").scrollTop = 0;
  }

  /* ---------- checkout ---------- */
  const STATES = ["Assam", "Arunachal Pradesh", "Bihar", "Delhi", "Gujarat", "Karnataka", "Kerala", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "West Bengal"];
  const rules = {
    name: (v) => v.trim().length >= 2 || "Enter your full name",
    phone: (v) => /^[6-9]\d{9}$/.test(v.trim()) || "Enter a valid 10-digit mobile number",
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Enter a valid email",
    address: (v) => v.trim().length >= 6 || "Enter your full address",
    city: (v) => v.trim().length >= 2 || "Enter your city",
    pin: (v) => /^\d{6}$/.test(v.trim()) || "PIN code must be 6 digits",
  };

  function field(id, label, attrs = "") {
    return `<div class="f"><label for="c_${id}">${label}</label><input id="c_${id}" ${attrs}><span class="e"></span></div>`;
  }

  function openCheckout() {
    if (!lines().length) { toast("Your cart is empty", "err"); return; }
    const t = totals();
    $("#coBody").innerHTML = `
      <div class="co">
        <div class="co-main">
          <h2 style="margin-bottom:4px">Checkout</h2>
          <p class="muted" style="margin-bottom:18px">Delivery details</p>
          ${field("name", "Full name", 'autocomplete="name"')}
          <div class="two">
            ${field("phone", "Mobile number", 'inputmode="numeric" maxlength="10" autocomplete="tel"')}
            ${field("email", "Email", 'type="email" autocomplete="email"')}
          </div>
          ${field("address", "Address", 'autocomplete="street-address"')}
          <div class="two">
            ${field("city", "City")}
            ${field("pin", "PIN code", 'inputmode="numeric" maxlength="6"')}
          </div>
          <div class="f"><label for="c_state">State</label>
            <select id="c_state">${STATES.map((s) => `<option>${s}</option>`).join("")}</select></div>
          <p class="muted" style="font-size:.78rem;font-weight:600;margin:6px 0">PAYMENT</p>
          <label class="chk"><input type="radio" name="pay" value="Cash on delivery" checked> Cash on delivery</label>
          <label class="chk"><input type="radio" name="pay" value="UPI on delivery"> UPI on delivery (scan QR at your door)</label>
          <button class="btn btn-primary btn-block" id="placeOrder" style="margin-top:18px">Place order · ${money(t.total)}</button>
        </div>
        <aside class="co-side">
          <h3 style="margin-bottom:14px">Order summary</h3>
          ${lines().map((l) => `<div class="row"><span>${esc(l.p.name)} × ${l.qty}</span><span>${money(l.p.price * l.qty)}</span></div>`).join("")}
          <div class="row" style="margin-top:10px"><span>Shipping</span><span>${t.shipping ? money(t.shipping) : "Free"}</span></div>
          <div class="row t"><span>Total</span><span>${money(t.total)}</span></div>
          <p class="muted" style="font-size:.76rem;margin-top:10px">Includes GST of ${money(t.gst)}.</p>
        </aside>
      </div>`;
    closeAll();
    openModal("coModal");
  }

  async function placeOrder() {
    let ok = true;
    Object.keys(rules).forEach((k) => {
      const input = $("#c_" + k);
      const res = rules[k](input.value);
      const wrap = input.closest(".f");
      wrap.classList.toggle("bad", res !== true);
      wrap.querySelector(".e").textContent = res === true ? "" : res;
      if (res !== true) ok = false;
    });
    if (!ok) { toast("Please fix the highlighted fields", "err"); return; }

    const customer = {
      name: $("#c_name").value.trim(), phone: $("#c_phone").value.trim(), email: $("#c_email").value.trim(),
      address: $("#c_address").value.trim(), city: $("#c_city").value.trim(),
      pin: $("#c_pin").value.trim(), state: $("#c_state").value,
    };
    const pay = $('input[name="pay"]:checked').value;
    $("#placeOrder").disabled = true;

    try {
      const order = await Buddy.createOrder(customer, lines(), totals(), pay);
      cart = [];
      saveCart();
      products = await Buddy.all("products");
      renderAll();
      $("#coBody").innerHTML = `
        <div class="ok-box">
          <div class="ok-ring">✓</div>
          <h2>Thank you, ${esc(customer.name.split(" ")[0])}!</h2>
          <p class="muted">Your order has been placed.</p>
          <div class="oid">${order.id}</div>
          <p>Total: <b>${money(order.totals.total)}</b> · ${esc(pay)}</p>
          <p class="muted" style="margin:8px 0 20px">Save your order ID. Use it with your phone number to track the order.</p>
          <button class="btn btn-primary" data-close>Continue shopping</button>
        </div>`;
    } catch (err) {
      products = await Buddy.all("products");
      renderAll();
      toast(err.message || "Could not place the order", "err");
      $("#placeOrder").disabled = false;
    }
  }

  /* ---------- order tracking ---------- */
  async function track() {
    const id = $("#trId").value.trim().toUpperCase();
    const phone = $("#trPhone").value.trim();
    const out = $("#trOut");
    let o = null;
    try { o = id ? await Buddy.trackOrder(id, phone) : null; }
    catch (err) { out.innerHTML = `<p style="color:var(--red)">${esc(err.message || "Could not look up the order. Try again.")}</p>`; return; }
    if (!o) {
      out.innerHTML = `<p style="color:var(--red)">No order found. Check the order ID and phone number.</p>`;
      return;
    }
    const c = o.customer || {};
    out.innerHTML = `
      <div class="card" style="margin:0">
        <div class="row"><b>${esc(o.id)}</b><span class="pill ${o.status}">${o.status.toUpperCase()}</span></div>
        <p class="muted" style="font-size:.8rem;margin-bottom:10px">${new Date(o.date).toLocaleString("en-IN")}</p>
        ${o.items.map((i) => `<div class="row"><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>`).join("")}
        <div class="row t"><span>Total</span><span>${money(o.totals.total)}</span></div>
        ${c.city ? `<p class="muted" style="font-size:.8rem;margin-top:8px">Ship to: ${esc(c.address)}, ${esc(c.city)} ${esc(c.pin)}</p>` : ""}
      </div>`;
  }

  /* ---------- search suggestions ---------- */
  function suggest() {
    const q = $("#q").value.trim().toLowerCase();
    const box = $("#suggest");
    if (q.length < 2) { box.classList.remove("open"); return; }
    const hits = products.filter((p) => `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q)).slice(0, 5);
    box.innerHTML = hits.length
      ? hits.map((p) => `<button data-open="${p.id}"><span class="pimg thumb">${imgHTML(p)}</span><span><b style="font-size:.9rem">${esc(p.name)}</b><br><small class="muted">${money(p.price)} · ${esc(p.sku)}</small></span></button>`).join("")
      : `<button disabled>No matches for “${esc(q)}”</button>`;
    box.classList.add("open");
  }

  /* ---------- filter helpers ---------- */
  function setCategory(id, scroll) {
    f.cat = id;
    renderCategories();
    renderGrid();
    if (scroll) $("#shop").scrollIntoView({ behavior: "smooth" });
  }

  function resetFilters() {
    Object.assign(f, { q: "", cat: "", brands: [], max: maxPrice, stock: false });
    $("#q").value = "";
    $("#fPrice").value = maxPrice;
    $("#priceLbl").textContent = money(maxPrice);
    $("#fStock").checked = false;
    renderCategories();
    renderBrands();
    renderGrid();
  }

  function renderAll() {
    $("#statProducts").textContent = products.length;
    renderHeroCards();
    renderFeatured();
    renderCategories();
    renderBrands();
    renderGrid();
    renderCart();
  }

  /* ---------- events ---------- */
  function bind() {
    document.addEventListener("click", (e) => {
      const t = e.target;
      const add = t.closest("[data-add]");
      if (add) { addToCart(add.dataset.add); return; }
      const open = t.closest("[data-open]");
      if (open) { $("#suggest").classList.remove("open"); closeAll(); openProduct(open.dataset.open); return; }
      const cat = t.closest("[data-cat]");
      if (cat) { setCategory(cat.dataset.cat, true); return; }
      const inc = t.closest("[data-inc]");
      if (inc) { const l = cart.find((x) => x.id === Number(inc.dataset.inc)); if (l) setQty(l.id, l.qty + 1); return; }
      const dec = t.closest("[data-dec]");
      if (dec) { const l = cart.find((x) => x.id === Number(dec.dataset.dec)); if (l) setQty(l.id, l.qty - 1); return; }
      const rm = t.closest("[data-rm]");
      if (rm) { setQty(Number(rm.dataset.rm), 0); return; }
      if (t.closest("#goCheckout")) { openCheckout(); return; }
      if (t.closest("#placeOrder")) { placeOrder(); return; }
      if (t.closest("[data-close]") || t.closest("#shade")) { closeAll(); return; }
      if (!t.closest(".search")) $("#suggest").classList.remove("open");
    });

    $("#openCart").onclick = () => { renderCart(); openDrawer(); };
    ["openTrack", "openTrack2", "openTrack3"].forEach((id) => {
      $("#" + id).addEventListener("click", (e) => { e.preventDefault(); closeAll(); openModal("trModal"); });
    });
    $("#trGo").onclick = track;

    $("#q").addEventListener("input", () => { f.q = $("#q").value; suggest(); renderGrid(); });
    $("#q").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { $("#suggest").classList.remove("open"); $("#shop").scrollIntoView({ behavior: "smooth" }); }
    });
    $("#qBtn").onclick = () => { $("#shop").scrollIntoView({ behavior: "smooth" }); };

    $("#fCats").addEventListener("change", (e) => { if (e.target.name === "fcat") setCategory(e.target.value, false); });
    $("#fBrands").addEventListener("change", (e) => {
      const v = e.target.value;
      f.brands = e.target.checked ? [...f.brands, v] : f.brands.filter((b) => b !== v);
      renderGrid();
    });
    $("#fPrice").addEventListener("input", (e) => {
      f.max = Number(e.target.value);
      $("#priceLbl").textContent = money(f.max);
      renderGrid();
    });
    $("#fStock").addEventListener("change", (e) => { f.stock = e.target.checked; renderGrid(); });
    $("#fReset").onclick = resetFilters;
    $("#sort").addEventListener("change", (e) => { sort = e.target.value; renderGrid(); });

    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  }

  /* ---------- boot ---------- */
  try {
    await Buddy.init();
    products = await Buddy.all("products");
  } catch (err) {
    console.error(err);
    $("#grid").innerHTML = `<div class="empty"><h3>Could not load the catalogue</h3><p>${esc(err && err.message ? err.message : String(err))}</p><p class="muted" style="font-size:.8rem">Press F12 and open the Console tab for details.</p></div>`;
    return;
  }

  maxPrice = Math.ceil(Math.max(...products.map((p) => p.price)) / 100) * 100;
  f.max = maxPrice;
  $("#fPrice").max = maxPrice;
  $("#fPrice").value = maxPrice;
  $("#priceLbl").textContent = money(maxPrice);

  const spLogo = ICONS.logo || ICONS.chip;
  $("#brandMark").innerHTML = spLogo;
  $("#brandMark2").innerHTML = spLogo;
  if (typeof Buddy !== "undefined" && Buddy.BRAND) {
    const w = $("#brandMark").nextElementSibling;
    if (w) { w.className = "brand-word"; w.innerHTML = 'Spark<em>pin</em><small>' + Buddy.BRAND.tag + "</small>"; }
    const w2 = $("#brandMark2").nextElementSibling;
    if (w2) { w2.className = "brand-word"; w2.innerHTML = 'Spark<em>pin</em>'; }
    document.title = "Sparkpin \u2014 Dev boards, sensors, motors & parts for makers";
  }
  $("#icoBox").innerHTML = ICONS.box;
  $("#icoCart").innerHTML = ICONS.cart;
  $("#tr1").innerHTML = ICONS.truck;
  $("#tr2").innerHTML = ICONS.shield;
  $("#tr3").innerHTML = ICONS.ret;
  $("#tr4").innerHTML = ICONS.headset;
  $("#yr").textContent = new Date().getFullYear();

  bind();
  renderAll();
})();
