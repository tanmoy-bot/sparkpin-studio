/* ==========================================================
   buddy-cloud.js — Supabase data layer
   Loaded automatically by buddy-db.js. When USE_SUPABASE is true
   (js/buddy-config.js) it replaces the browser database for
   products and orders; analytics events stay local.

   No library needed: it talks to Supabase's REST endpoints with fetch().
   Security lives in the database (supabase/schema.sql): shoppers can
   only read products, create orders via place_order() and look up an
   order via track_order(). Everything else needs the admin login.
   ========================================================== */

(function () {
  const C = window.BUDDY_CONFIG || {};
  const enabled = !!(C.USE_SUPABASE && C.SUPABASE_URL && C.SUPABASE_KEY);

  const local = {
    all: Buddy.all, get: Buddy.get, put: Buddy.put, clear: Buddy.clear,
  };

  /* order lookup: used by the "Track your order" box */
  Buddy.trackOrder = async (id, phone) => {
    const o = await local.get("orders", id);
    return o && o.customer.phone === phone ? o : null;
  };
  Buddy.cloud = { enabled: false };
  if (!enabled) return;

  const BASE = C.SUPABASE_URL.replace(/\/+$/, "");
  const KEY = C.SUPABASE_KEY;
  const BUCKET = C.PHOTO_BUCKET || "product-photos";
  const SK = "buddy.sb.session";

  /* ---------- session (admin login) ---------- */
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) { /* ignore */ }
  const saveSession = (s) => {
    session = s;
    try { s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK); } catch (e) { /* ignore */ }
  };
  const toSession = (d) => ({
    access_token: d.access_token, refresh_token: d.refresh_token,
    expires_at: Date.now() + Math.max(60, (d.expires_in || 3600) - 30) * 1000,
    email: d.user && d.user.email,
  });

  let refreshing = null;
  function refresh() {
    if (!session || !session.refresh_token) return Promise.reject(new Error("Please log in again."));
    if (!refreshing) {
      refreshing = fetch(`${BASE}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      }).then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.access_token) { saveSession(null); throw new Error("Session expired. Please log in again."); }
        saveSession(toSession(d));
      }).finally(() => { refreshing = null; });
    }
    return refreshing;
  }

  /* ---------- tiny REST helper ---------- */
  async function api(path, opts = {}) {
    if (session && Date.now() > session.expires_at) await refresh();
    const headers = { apikey: KEY, ...(opts.headers || {}) };
    if (session) headers.Authorization = "Bearer " + session.access_token;
    let body = opts.body;
    if (body !== undefined && !(body instanceof Blob)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(BASE + path, { method: opts.method || "GET", headers, body });
    } catch (e) {
      const err = new Error("Network error. Check your internet connection.");
      err.network = true;
      throw err;
    }
    const text = await res.text();
    let data = null;
    if (text) { try { data = JSON.parse(text); } catch (e) { data = text; } }
    if (!res.ok) {
      const msg = data && (data.message || data.msg || data.error_description || data.error);
      const err = new Error(msg || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = data && data.code;
      throw err;
    }
    return data;
  }

  /* ---------- row <-> app shape ---------- */
  const photoUrl = (path, stamp) =>
    `${BASE}/storage/v1/object/public/${BUCKET}/${encodeURI(path)}${stamp ? "?v=" + Date.parse(stamp) : ""}`;

  const fromRow = (r) => ({
    id: r.id, sku: r.sku, slug: r.slug, name: r.name, cat: r.cat, brand: r.brand || "Generic",
    price: r.price, mrp: r.mrp, stock: r.stock, rating: Number(r.rating) || 0, reviews: r.reviews || 0,
    featured: !!r.featured, active: r.active !== false, desc: r.description || "", specs: r.specs || {},
    ...(r.photo_path ? { photo: photoUrl(r.photo_path, r.updated_at), photoPath: r.photo_path } : {}),
  });

  const toRow = (p, photoPath) => ({
    id: p.id, sku: p.sku, slug: p.slug, name: p.name, cat: p.cat, brand: p.brand || null,
    price: p.price, mrp: p.mrp, stock: p.stock, rating: p.rating || 0, reviews: p.reviews || 0,
    featured: !!p.featured, active: p.active !== false, description: p.desc || "", specs: p.specs || {},
    photo_path: photoPath,
  });

  const toOrder = (r) => ({
    id: r.id, date: r.created_at, status: r.status, payment: r.payment,
    customer: { name: r.name, phone: r.phone, email: r.email || "", address: r.address, city: r.city, pin: r.pin, state: r.state },
    totals: { subtotal: r.subtotal, shipping: r.shipping, gst: r.gst, total: r.total },
    items: (r.order_items || []).map((i) => ({ id: i.product_id, sku: i.sku, name: i.name, qty: i.qty, price: i.price })),
  });

  /* ---------- products ---------- */
  async function saveProduct(p) {
    let path = null;
    if (p.photo && p.photo.startsWith("data:")) {
      const blob = await (await fetch(p.photo)).blob();
      path = `${p.slug}.jpg`;
      await api(`/storage/v1/object/${BUCKET}/${encodeURIComponent(path)}`, {
        method: "POST", body: blob,
        headers: { "Content-Type": blob.type || "image/jpeg", "x-upsert": "true" },
      });
    } else if (p.photo) {
      path = p.photoPath || null;
    }
    const r = await api("/rest/v1/products?on_conflict=id", {
      method: "POST", body: toRow(p, path),
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    });
    if (!r || !r.length) throw new Error("Not allowed. Log in as admin to change products.");
    return fromRow(r[0]);
  }

  Buddy.init = async () => {};

  Buddy.all = async (store) => {
    if (store === "products") {
      try {
        return (await api("/rest/v1/products?select=*&order=id.asc")).map(fromRow);
      } catch (e) {
        if (session && /admin/i.test(location.pathname)) throw e;
        console.warn("[buddy] Supabase unavailable, showing the starter catalogue:", e.message);
        return SEED_PRODUCTS.map((p) => ({ ...p }));
      }
    }
    if (store === "orders") {
      return (await api("/rest/v1/orders?select=*,order_items(*)&order=created_at.desc")).map(toOrder);
    }
    return local.all(store);
  };

  Buddy.get = async (store, key) => {
    if (store === "products") {
      const r = await api(`/rest/v1/products?id=eq.${Number(key)}&select=*`);
      return r[0] ? fromRow(r[0]) : undefined;
    }
    if (store === "orders") {
      const r = await api(`/rest/v1/orders?id=eq.${encodeURIComponent(key)}&select=*,order_items(*)`);
      return r[0] ? toOrder(r[0]) : undefined;
    }
    return local.get(store, key);
  };

  Buddy.put = async (store, val) => {
    if (store === "products") return saveProduct(val);
    if (store === "orders") throw new Error("Orders live in Supabase and cannot be imported here.");
    return local.put(store, val);
  };

  Buddy.remove = async (store, key) => {
    if (store !== "products") throw new Error("Not supported.");
    const r = await api(`/rest/v1/products?id=eq.${Number(key)}`, { method: "DELETE", headers: { Prefer: "return=representation" } });
    if (!r || !r.length) throw new Error("Not allowed. Log in as admin to delete products.");
  };

  Buddy.clear = async (store) => {
    if (store === "products" || store === "orders") throw new Error("Not available while Supabase is connected.");
    return local.clear(store);
  };

  Buddy.resetCatalogue = async () => {
    throw new Error("Reset is disabled while Supabase is connected. Edit products in the Products tab.");
  };

  Buddy.nextProductId = async () => {
    const r = await api("/rest/v1/products?select=id&order=id.desc&limit=1");
    return ((r[0] && r[0].id) || 0) + 1;
  };

  /* ---------- orders ---------- */
  Buddy.createOrder = async (customer, lines, totals, payment) => {
    const id = await api("/rest/v1/rpc/place_order", {
      method: "POST",
      body: { p_customer: customer, p_items: lines.map((l) => ({ id: l.p.id, qty: l.qty })), p_payment: payment },
    });
    return {
      id, date: new Date().toISOString(), status: "new", customer, payment, totals,
      items: lines.map((l) => ({ id: l.p.id, sku: l.p.sku, name: l.p.name, qty: l.qty, price: l.p.price })),
    };
  };

  Buddy.setOrderStatus = async (id, status) => {
    const r = await api(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH", body: { status }, headers: { Prefer: "return=representation" },
    });
    if (!r || !r.length) throw new Error("Not allowed. Log in as admin to update orders.");
  };

  Buddy.trackOrder = async (id, phone) => {
    const o = await api("/rest/v1/rpc/track_order", { method: "POST", body: { p_id: id, p_phone: phone } });
    if (!o) return null;
    return {
      id: o.id, date: o.created_at, status: o.status,
      customer: o.customer || {},
      totals: { total: o.total },
      items: o.items || [],
    };
  };

  /* ---------- admin login ---------- */
  Buddy.cloud = {
    enabled: true,
    email: () => (session && session.email) || "",
    async signIn(email, password) {
      let res;
      try {
        res = await fetch(`${BASE}/auth/v1/token?grant_type=password`, {
          method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
      } catch (e) { throw new Error("Network error. Check your internet connection."); }
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.access_token) throw new Error(d.error_description || d.msg || "Login failed");
      saveSession(toSession(d));
    },
    async signOut() {
      try { if (session) await api("/auth/v1/logout", { method: "POST" }); } catch (e) { /* ignore */ }
      saveSession(null);
    },
    async isAdmin() {
      if (!session) return false;
      try { return (await api("/rest/v1/rpc/is_admin", { method: "POST", body: {} })) === true; }
      catch (e) { return false; }
    },
    /* explains WHY a login is not an admin (shown on the login screen) */
    async adminStatus() {
      if (!session) return { ok: false, reason: "nosession" };
      let uid = "";
      try { uid = JSON.parse(atob(session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub || ""; } catch (e) { /* ignore */ }
      try {
        const r = await api("/rest/v1/rpc/is_admin", { method: "POST", body: {} });
        return r === true ? { ok: true, uid } : { ok: false, reason: "notadmin", uid };
      } catch (e) {
        return { ok: false, reason: e.status === 404 ? "nofunction" : "error", uid, message: e.message };
      }
    },
    /* in-person sale from the seller panel (needs supabase/counter-sale.sql) */
    async counterSale({ items, payment, name, phone, discount }) {
      try {
        return await api("/rest/v1/rpc/counter_sale", {
          method: "POST",
          body: { p_items: items, p_payment: payment, p_name: name || null, p_phone: phone || null, p_discount: discount || 0 },
        });
      } catch (err) {
        if (err.status === 404) throw new Error("Counter sales need one extra step: run supabase/counter-sale.sql in the Supabase SQL Editor.");
        throw err;
      }
    },
    /* one-off: copy the starter catalogue (js/buddy-seed.js) into Supabase */
    async seedCatalogue() {
      const rows = SEED_PRODUCTS.map((p) => { const r = toRow(p, null); delete r.photo_path; return r; });
      await api("/rest/v1/products?on_conflict=id", {
        method: "POST", body: rows, headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      });
      return rows.length;
    },
  };

  /* any failed save/delete in the admin panel shows its message */
  window.addEventListener("unhandledrejection", (e) => {
    if (e.reason instanceof Error && document.body) { Buddy.toast(e.reason.message, "err"); e.preventDefault(); }
  });
})();
