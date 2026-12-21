/* ==========================================================
   store.js — application state, persistence and pricing logic
   No DOM code lives here, only data and calculations.
   ========================================================== */

const Store = (() => {
  const KEY = "voltcart.v1";

  const state = {
    cart: [],              // [{ id, qty }]
    wishlist: [],          // [productId]
    recent: [],            // [productId], newest first
    coupon: null,          // "SAVE10" etc.
    theme: "light",
    orders: [],            // placed orders
    newsletter: false,
    filters: {
      query: "",
      cats: [],
      maxPrice: 10000,
      minRating: 0,
      inStock: false,
      onlyDeals: false,
    },
    sort: "featured",
    view: "grid",
    page: 1,
  };

  const PAGE_SIZE = 12;
  const listeners = new Set();

  /* ---------- persistence ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      state.cart = Array.isArray(saved.cart) ? saved.cart.filter((l) => getProduct(l.id)) : [];
      state.wishlist = Array.isArray(saved.wishlist) ? saved.wishlist : [];
      state.recent = Array.isArray(saved.recent) ? saved.recent : [];
      state.coupon = COUPONS[saved.coupon] ? saved.coupon : null;
      state.theme = saved.theme === "dark" ? "dark" : "light";
      state.orders = Array.isArray(saved.orders) ? saved.orders : [];
      state.newsletter = !!saved.newsletter;
    } catch (err) {
      console.warn("Could not read saved shop state", err);
    }
  }

  function save() {
    try {
      const { cart, wishlist, recent, coupon, theme, orders, newsletter } = state;
      localStorage.setItem(KEY, JSON.stringify({ cart, wishlist, recent, coupon, theme, orders, newsletter }));
    } catch (err) {
      /* storage may be unavailable (private mode); the shop still works */
    }
  }

  function emit(topic) {
    save();
    listeners.forEach((fn) => fn(topic, state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  /* ---------- money helpers ---------- */
  function money(n) {
    return CURRENCY + Math.round(n).toLocaleString("en-IN");
  }

  function discountPct(p) {
    return Math.round(((p.mrp - p.price) / p.mrp) * 100);
  }

  /* ---------- cart ---------- */
  function cartCount() {
    return state.cart.reduce((n, l) => n + l.qty, 0);
  }

  function addToCart(id, qty = 1) {
    const p = getProduct(id);
    if (!p || p.stock <= 0) return { ok: false, reason: "Out of stock" };
    const line = state.cart.find((l) => l.id === p.id);
    const current = line ? line.qty : 0;
    if (current + qty > p.stock) {
      return { ok: false, reason: `Only ${p.stock} in stock` };
    }
    if (current + qty > 10) {
      return { ok: false, reason: "Maximum 10 per order" };
    }
    if (line) line.qty += qty;
    else state.cart.push({ id: p.id, qty });
    emit("cart");
    return { ok: true, product: p };
  }

  function setQty(id, qty) {
    const line = state.cart.find((l) => l.id === Number(id));
    if (!line) return;
    const p = getProduct(id);
    qty = Math.max(0, Math.min(qty, p.stock, 10));
    if (qty === 0) state.cart = state.cart.filter((l) => l !== line);
    else line.qty = qty;
    emit("cart");
  }

  function removeFromCart(id) {
    state.cart = state.cart.filter((l) => l.id !== Number(id));
    emit("cart");
  }

  function clearCart() {
    state.cart = [];
    state.coupon = null;
    emit("cart");
  }

  /* ---------- wishlist ---------- */
  function isWished(id) {
    return state.wishlist.includes(Number(id));
  }

  function toggleWish(id) {
    id = Number(id);
    if (isWished(id)) state.wishlist = state.wishlist.filter((x) => x !== id);
    else state.wishlist.push(id);
    emit("wishlist");
    return isWished(id);
  }

  /* ---------- recently viewed ---------- */
  function pushRecent(id) {
    id = Number(id);
    state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 8);
    emit("recent");
  }

  /* ---------- coupons ---------- */
  function applyCoupon(code) {
    code = String(code || "").trim().toUpperCase();
    const c = COUPONS[code];
    if (!c) return { ok: false, reason: "That code is not valid" };
    const subtotal = totals().subtotal;
    if (subtotal < c.min) {
      return { ok: false, reason: `Add ${money(c.min - subtotal)} more to use ${code}` };
    }
    state.coupon = code;
    emit("cart");
    return { ok: true, code, label: c.label };
  }

  function removeCoupon() {
    state.coupon = null;
    emit("cart");
  }

  /* ---------- totals ---------- */
  function totals() {
    const lines = state.cart.map((l) => ({ ...l, product: getProduct(l.id) }));
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
    const savings = lines.reduce((s, l) => s + (l.product.mrp - l.product.price) * l.qty, 0);

    let discount = 0;
    let freeShip = subtotal >= FREE_SHIP_AT;
    const c = state.coupon ? COUPONS[state.coupon] : null;

    if (c && subtotal >= c.min) {
      if (c.type === "pct") discount = Math.round(subtotal * (c.value / 100));
      if (c.type === "flat") discount = Math.min(c.value, subtotal);
      if (c.type === "ship") freeShip = true;
    }

    const taxable = subtotal - discount;
    const tax = Math.round(taxable * GST_RATE);
    const shipping = lines.length === 0 || freeShip ? 0 : SHIPPING_FEE;
    const total = taxable + tax + shipping;

    return {
      lines, subtotal, savings, discount, tax, shipping, total,
      freeShip, toFree: Math.max(0, FREE_SHIP_AT - subtotal),
      progress: Math.min(100, (subtotal / FREE_SHIP_AT) * 100),
    };
  }

  /* ---------- filtering / sorting ---------- */
  function visibleProducts() {
    const f = state.filters;
    const q = f.query.trim().toLowerCase();

    let list = PRODUCTS.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.cat} ${p.desc}`.toLowerCase();
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      if (f.cats.length && !f.cats.includes(p.cat)) return false;
      if (p.price > f.maxPrice) return false;
      if (p.rating < f.minRating) return false;
      if (f.inStock && p.stock <= 0) return false;
      if (f.onlyDeals && discountPct(p) < 20) return false;
      return true;
    });

    const sorters = {
      featured: (a, b) => b.reviews * b.rating - a.reviews * a.rating,
      priceAsc: (a, b) => a.price - b.price,
      priceDesc: (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
      discount: (a, b) => discountPct(b) - discountPct(a),
      newest: (a, b) => b.id - a.id,
    };
    list = list.slice().sort(sorters[state.sort] || sorters.featured);
    return list;
  }

  function resetFilters() {
    Object.assign(state.filters, { query: "", cats: [], maxPrice: 10000, minRating: 0, inStock: false, onlyDeals: false });
    state.sort = "featured";
    state.page = 1;
    emit("filters");
  }

  /* ---------- orders ---------- */
  function placeOrder(details) {
    const t = totals();
    const order = {
      id: "VC" + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 90 + 10),
      date: new Date().toISOString(),
      items: t.lines.map((l) => ({ id: l.id, name: l.product.name, qty: l.qty, price: l.product.price })),
      totals: { subtotal: t.subtotal, discount: t.discount, tax: t.tax, shipping: t.shipping, total: t.total },
      coupon: state.coupon,
      details,
    };
    // reduce stock in memory so the UI reflects the purchase
    t.lines.forEach((l) => { l.product.stock = Math.max(0, l.product.stock - l.qty); });
    state.orders.unshift(order);
    state.cart = [];
    state.coupon = null;
    emit("order");
    return order;
  }

  /* ---------- theme ---------- */
  function setTheme(theme) {
    state.theme = theme;
    emit("theme");
  }

  return {
    state, PAGE_SIZE, load, save, emit, subscribe, money, discountPct,
    cartCount, addToCart, setQty, removeFromCart, clearCart,
    isWished, toggleWish, pushRecent,
    applyCoupon, removeCoupon, totals,
    visibleProducts, resetFilters, placeOrder, setTheme,
  };
})();
