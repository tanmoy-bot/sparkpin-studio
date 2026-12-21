/* ==========================================================
   buddy-db.js — local database (IndexedDB) + shared helpers
   Stores:  products · orders · meta
   Everything lives in the visitor's browser; no server needed.
   ========================================================== */

const Buddy = (() => {
  const DB_NAME = "buddy-electronics";
  const DB_VERSION = 2;
  let dbPromise = null;

  /* ---------- open / upgrade ---------- */
  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("products")) {
          const s = db.createObjectStore("products", { keyPath: "id" });
          s.createIndex("cat", "cat");
        }
        if (!db.objectStoreNames.contains("orders")) {
          const s = db.createObjectStore("orders", { keyPath: "id" });
          s.createIndex("date", "date");
        }
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
        if (!db.objectStoreNames.contains("events")) {
          const s = db.createObjectStore("events", { keyPath: "id" });
          s.createIndex("t", "t");
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  /* run one request inside a transaction and resolve its result */
  async function run(store, mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  const all    = (store)      => run(store, "readonly",  (s) => s.getAll());
  const get    = (store, key) => run(store, "readonly",  (s) => s.get(key));
  const put    = (store, val) => run(store, "readwrite", (s) => s.put(val));
  const remove = (store, key) => run(store, "readwrite", (s) => s.delete(key));
  const clear  = (store)      => run(store, "readwrite", (s) => s.clear());

  async function nextProductId() {
    const list = await all("products");
    return list.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  }

  /* ---------- first-run seeding ---------- */
  async function init() {
    await open();
    const seeded = await get("meta", "seeded");
    if (!seeded) {
      for (const p of SEED_PRODUCTS) await put("products", p);
      await put("meta", { key: "seeded", value: Date.now() });
    }
  }

  async function resetCatalogue() {
    await clear("products");
    for (const p of SEED_PRODUCTS) await put("products", p);
  }

  /* ---------- orders ---------- */
  function newOrderId() {
    const d = new Date();
    const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    return `SP-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  /* create an order and reduce stock atomically */
  async function createOrder(customer, lines, totals, payment) {
    const db = await open();
    const order = {
      id: newOrderId(), date: new Date().toISOString(), status: "new",
      customer, payment, totals,
      items: lines.map((l) => ({ id: l.p.id, sku: l.p.sku, name: l.p.name, qty: l.qty, price: l.p.price })),
    };
    return new Promise((resolve, reject) => {
      const tx = db.transaction(["products", "orders"], "readwrite");
      const ps = tx.objectStore("products");
      lines.forEach((l) => {
        const r = ps.get(l.p.id);
        r.onsuccess = () => {
          const p = r.result;
          if (!p || p.stock < l.qty) { tx.abort(); return; }
          p.stock -= l.qty;
          ps.put(p);
        };
      });
      tx.objectStore("orders").put(order);
      tx.oncomplete = () => resolve(order);
      tx.onabort = () => reject(new Error("Some items are no longer in stock"));
      tx.onerror = () => reject(tx.error);
    });
  }

  async function setOrderStatus(id, status) {
    const o = await get("orders", id);
    if (!o) return;
    const wasCancelled = o.status === "cancelled";
    o.status = status;
    await put("orders", o);
    // put stock back when an order is cancelled (once)
    if (status === "cancelled" && !wasCancelled) {
      for (const it of o.items) {
        const p = await get("products", it.id);
        if (p) { p.stock += it.qty; await put("products", p); }
      }
    }
  }

  /* ---------- helpers shared by shop and admin ---------- */
  const money = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const off = (p) => Math.round(((p.mrp - p.price) / p.mrp) * 100);

  const ICONS = {
    chip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
    sensor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.5"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 4.5a10.6 10.6 0 0 0 0 15M19.5 4.5a10.6 10.6 0 0 1 0 15"/></svg>',
    motor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="18" height="10" rx="2"/><path d="M22 11v2M10 9l-2 3h4l-2 3"/></svg>',
    display: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10.5 10.5 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/></svg>',
    tool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6h13v10H1zM14 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/></svg>',
    ret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>',
    headset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3z"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg>',
  };

  /* Product image: uploaded photo → images/<slug>.jpg/.png/.webp → placeholder */
  function imgSrc(p) {
    return p.photo || `images/${p.slug}.jpg`;
  }

  function imgHTML(p) {
    return `<img src="${esc(imgSrc(p))}" alt="${esc(p.name)}" loading="lazy" data-slug="${esc(p.slug)}" data-try="0" onerror="Buddy.imgFail(this)">`;
  }

  function imgFail(img) {
    const exts = ["png", "webp"];
    const n = Number(img.dataset.try);
    if (!img.src.startsWith("data:") && n < exts.length) {
      img.dataset.try = n + 1;
      img.src = `images/${img.dataset.slug}.${exts[n]}`;
      return;
    }
    const ph = document.createElement("div");
    ph.className = "ph";
    ph.innerHTML = ICONS.chip;
    img.replaceWith(ph);
  }

  function toast(msg, type = "") {
    let host = document.getElementById("toasts");
    if (!host) {
      host = document.createElement("div");
      host.id = "toasts";
      host.className = "toasts";
      document.body.appendChild(host);
    }
    const t = document.createElement("div");
    t.className = "toast " + type;
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(() => t.remove(), 2800);
  }

  return {
    init, all, get, put, remove, clear, nextProductId, resetCatalogue,
    createOrder, setOrderStatus, money, esc, off, ICONS, imgHTML, imgFail, toast,
    CATEGORIES: [
      { id: "mcu",     name: "Microcontrollers",   icon: "chip" },
      { id: "sensor",  name: "Sensors",            icon: "sensor" },
      { id: "motor",   name: "Motors & Drivers",   icon: "motor" },
      { id: "power",   name: "Power & Batteries",  icon: "power" },
      { id: "display", name: "Displays",           icon: "display" },
      { id: "wireless",name: "Wireless Modules",   icon: "wifi" },
      { id: "tools",   name: "Tools & Prototyping",icon: "tool" },
    ],
  };
})();

/* Supabase layer: settings in js/buddy-config.js, logic in js/buddy-cloud.js.
   Written here so every page that loads buddy-db.js gets it automatically. */
document.write('<script src="js/buddy-config.js"><\/script><script src="js/buddy-cloud.js"><\/script><script src="js/sp-brand.js"><\/script><script src="js/sp-fx.js"><\/script><script src="js/sp-fx2.js"><\/script>');
