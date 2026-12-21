/* ==========================================================
   buddy-master.js — storefront side of the master panel
   1. Visitor analytics (events saved in the local database)
   2. Click the logo 7 times to unlock the seller / master panel
   Only a SHA-256 hash of the master password is stored here.
   ========================================================== */

const BUDDY_MASTER_HASH = "0000000000000000000000000000000000000000000000000000000000000000";
const BUDDY_SESSION_KEY = "buddy.admin.session";

/* pure-JS SHA-256, used when the page isn't a secure context (plain http on a LAN IP etc.),
   where crypto.subtle doesn't exist. Gives the exact same hash as the browser's version. */
function buddySha256js(msg) {
  const rr = (v, a) => (v >>> a) | (v << (32 - a));
  const bytes = Array.from(new TextEncoder().encode(msg));
  const bits = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bits / 4294967296), lo = bits >>> 0;
  for (let i = 3; i >= 0; i--) bytes.push((hi >>> (i * 8)) & 255);
  for (let i = 3; i >= 0; i--) bytes.push((lo >>> (i * 8)) & 255);
  const K = [], H = [];
  for (let n = 0, p = 2; n < 64; p++) {
    let prime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) { prime = false; break; }
    if (!prime) continue;
    if (n < 8) H[n] = (Math.pow(p, 1 / 2) % 1) * 4294967296 | 0;
    K[n++] = (Math.pow(p, 1 / 3) % 1) * 4294967296 | 0;
  }
  for (let o = 0; o < bytes.length; o += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

async function buddySha(text) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("buddy:" + text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return buddySha256js("buddy:" + text);
}

/* ---------- analytics ---------- */
const BuddyStats = (() => {
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };

  const visitor = safe(() => {
    let v = localStorage.getItem("buddy.vid");
    const first = !v;
    if (first) { v = rid(); localStorage.setItem("buddy.vid", v); }
    return { id: v, returning: !first };
  }, { id: rid(), returning: false });

  const session = safe(() => {
    let s = sessionStorage.getItem("buddy.sid");
    if (!s) { s = rid(); sessionStorage.setItem("buddy.sid", s); }
    return s;
  }, rid());

  const device = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : /iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : "desktop";

  function log(type, data = {}) {
    if (typeof Buddy === "undefined" || !Buddy.put) return;
    Buddy.put("events", {
      id: rid(), t: Date.now(), type, vid: visitor.id, sid: session,
      returning: visitor.returning, device, page: location.pathname.split("/").pop() || "index.html", ...data,
    }).catch(() => {});
  }
  return { log, visitor, session, device };
})();

(function wire() {
  const ready = () => typeof Buddy !== "undefined" && Buddy.put;
    const start = () => {
    if (document.getElementById("root")) return;   // not the admin panel
    if (!ready()) return setTimeout(start, 150);
    Buddy.init().then(() => {
      BuddyStats.log("pageview", { ref: document.referrer ? safeHost(document.referrer) : "direct" });
    });

    let searchTimer;
    let lastPid = null;
    document.addEventListener("click", (e) => {
      const open = e.target.closest("[data-open]");
      if (open) { lastPid = Number(open.dataset.open); BuddyStats.log("product_view", { pid: lastPid }); }
      const add = e.target.closest("[data-add]");
      if (add) BuddyStats.log("add_to_cart", { pid: Number(add.dataset.add) });
      if (e.target.closest("#pdAdd") && lastPid) BuddyStats.log("add_to_cart", { pid: lastPid });
      if (e.target.closest("#goCheckout")) BuddyStats.log("checkout_start");
      const cat = e.target.closest("[data-cat]");
      if (cat && cat.dataset.cat) BuddyStats.log("category", { cat: cat.dataset.cat });
    });
    const q = document.getElementById("q");
    if (q) q.addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { if (q.value.trim().length >= 2) BuddyStats.log("search", { q: q.value.trim().toLowerCase().slice(0, 60) }); }, 900);
    });
    const co = document.getElementById("coBody");
    if (co) new MutationObserver(() => {
      const oid = co.querySelector(".ok-box .oid");
      if (oid && !co.dataset.logged) { co.dataset.logged = "1"; BuddyStats.log("order", { oid: oid.textContent }); }
      if (!oid) delete co.dataset.logged;
    }).observe(co, { childList: true, subtree: true });
  };
  const safeHost = (u) => { try { return new URL(u).hostname || "direct"; } catch (e) { return "direct"; } };
  start();
})();

/* ---------- 7 clicks on the logo opens the master login ---------- */
(function secretLogo() {
  const logo = document.querySelector(".header .brand");
  if (!logo) return;
  let n = 0, timer;
  logo.addEventListener("click", (e) => {
    n++;
    clearTimeout(timer);
    timer = setTimeout(() => { n = 0; }, 3000);
    if (n >= 7) { n = 0; e.preventDefault(); openGate(); }
  });

  function openGate() {
    /* Supabase mode: the admin page has its own real email + password login */
    if (window.Buddy && Buddy.cloud && Buddy.cloud.enabled) { location.href = "admin.html"; return; }
    if (sessionStorage.getItem(BUDDY_SESSION_KEY) === BUDDY_MASTER_HASH) { location.href = "admin.html"; return; }
    const box = document.createElement("div");
    box.className = "modal open";
    box.innerHTML = `<div class="mback"></div>
      <div class="mcard" style="width:min(380px,100%);padding:28px">
        <h3 style="margin-bottom:4px">Master access</h3>
        <p class="muted" style="font-size:.85rem;margin-bottom:14px">Enter the seller password.</p>
        <div class="f"><input id="gatePw" type="password" autocomplete="off" aria-label="Master password"></div>
        <div style="display:flex;gap:8px"><button class="btn btn-primary" id="gateGo" style="flex:1">Unlock</button><button class="btn btn-line" id="gateX">Cancel</button></div>
      </div>`;
    document.body.appendChild(box);
    const close = () => box.remove();
    const pw = box.querySelector("#gatePw");
    pw.focus();
    const go = async () => {
      if ((await buddySha(pw.value)) === BUDDY_MASTER_HASH) {
        sessionStorage.setItem(BUDDY_SESSION_KEY, BUDDY_MASTER_HASH);
        location.href = "admin.html";
      } else {
        Buddy.toast("Wrong password", "err");
        pw.value = "";
      }
    };
    box.querySelector("#gateGo").onclick = go;
    box.querySelector("#gateX").onclick = close;
    box.querySelector(".mback").onclick = close;
    pw.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); if (e.key === "Escape") close(); });
  }
})();
