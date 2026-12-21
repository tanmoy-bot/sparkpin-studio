/* ==========================================================
   buddy-admin.js — Sparkpin Studio (seller panel)
   Command center · Components (add / edit / restock) · Sell at the counter
   Orders · Analytics (sales + visitors) · Photo import · Settings
   Data lives in IndexedDB (buddy-db.js) or Supabase (buddy-cloud.js).
   ========================================================== */

(async function Admin() {
  const { all, get, put, remove, money, esc, imgHTML, toast, CATEGORIES } = Buddy;
  const root = document.getElementById("root");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const SESSION = "buddy.admin.session";
  const PREFIX = { mcu: "MC", sensor: "SN", motor: "MD", power: "PW", display: "DP", wireless: "WL", tools: "TL" };
  const COLORS = ["#ff7a1a", "#ff3d6e", "#22d3ee", "#7c5cff", "#12a150", "#ffc247", "#4f6bff"];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cloud = () => !!(Buddy.cloud && Buddy.cloud.enabled);
  const LOW = 10;

  /* ---------- icons ---------- */
  const P = {
    dash: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
    sell: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
    photo: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    orders: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/>',
    gear: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    ext: '<path d="M7 17L17 7M8 7h9v9"/>', logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    star: '<path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5 7.5-.7z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>', edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', check: '<path d="M5 12l5 5 9-10"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>', wallet: '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M16 13h2M2 10h20"/>',
    alert: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>', down: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0 1 14 0M17 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  const ico = (n, c = "") => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] || ""}</svg>`;

  /* ---------- small helpers ---------- */
  const sum = (a, f = (x) => x) => a.reduce((s, x) => s + f(x), 0);
  const dkey = (t) => new Date(t).toLocaleDateString("en-CA");
  const lastDays = (n) => Array.from({ length: n }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (n - 1 - i));
    return { k: d.toLocaleDateString("en-CA"), label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) };
  });
  const catName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).name || id;
  const stockState = (p) => (p.stock <= 0 ? "out" : p.stock <= LOW ? "low" : "ok");
  const stockBdg = (p) => `<span class="bdg ${stockState(p)}">${p.stock <= 0 ? "Out of stock" : p.stock <= LOW ? "Only " + p.stock + " left" : p.stock + " in stock"}</span>`;
  const csv = (rows) => rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  function download(name, text, type = "text/csv") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /* ---------- count-up, stagger ---------- */
  function countUp(el) {
    const end = Number(el.dataset.count) || 0, fmt = el.dataset.fmt || "int";
    const f = (v) => (fmt === "money" ? money(v) : fmt === "pct" ? v.toFixed(1) + "%" : Math.round(v).toLocaleString("en-IN"));
    if (reduce || !end) { el.textContent = f(end); return; }
    const t0 = performance.now();
    (function step(t) {
      const k = Math.max(0, Math.min(1, (t - t0) / 1200)), e = 1 - Math.pow(1 - k, 4);
      el.textContent = f(end * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function fx(scope) {
    $$("[data-count]", scope).forEach(countUp);
    $$(".stagger", scope).forEach((g) => Array.from(g.children).forEach((el, i) => el.style.setProperty("--i", Math.min(i, 16))));
  }

  /* ---------- tiny SVG charts ---------- */
  const CH = {};
  function area(vals, labels, { fmt = money, color = "#ff7a1a" } = {}) {
    const W = 640, H = 230, pl = 8, pr = 8, pt = 16, pb = 28, n = vals.length;
    const max = Math.max(1, ...vals);
    const x = (i) => pl + (n === 1 ? 0 : (i * (W - pl - pr)) / (n - 1));
    const y = (v) => pt + (1 - v / max) * (H - pt - pb);
    const pts = vals.map((v, i) => [x(i), y(v)]);
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < n; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], c = (x0 + x1) / 2; d += ` C${c},${y0} ${c},${y1} ${x1},${y1}`; }
    const id = "c" + Math.random().toString(36).slice(2, 8);
    CH[id] = { vals, labels, pts, W, H, l: pl, r: pr, n, fmt };
    const step = Math.ceil(n / 7);
    const grid = [0, 1, 2, 3].map((i) => { const gy = pt + (i * (H - pt - pb)) / 3; return `<line class="gl" x1="${pl}" x2="${W - pr}" y1="${gy}" y2="${gy}"/>`; }).join("");
    const xl = labels.map((l, i) => (i % step === 0 || i === n - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}">${l}</text>` : "")).join("");
    return `<div class="chart" data-id="${id}" style="--lc:${color}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      ${grid}<path class="ar" d="${d} L${x(n - 1)},${H - pb} L${x(0)},${H - pb} Z" fill="url(#${id}g)"/>
      <path class="ln" pathLength="1" d="${d}"/>${xl}<line class="xl" x1="0" x2="0" y1="${pt}" y2="${H - pb}"/><circle class="xd" r="6" cx="0" cy="0"/></svg>
      <div class="tip"></div>${sum(vals) === 0 ? `<div class="nodata">No data in this period yet</div>` : ""}</div>`;
  }
  function spark(vals, color) {
    const n = vals.length, max = Math.max(1, ...vals), W = 92, H = 38;
    const d = vals.map((v, i) => `${i ? "L" : "M"}${(i * W) / Math.max(1, n - 1)},${H - 4 - (v / max) * (H - 8)}`).join(" ");
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" style="--sc:${color}"><path pathLength="1" d="${d}"/></svg>`;
  }
  function donut(rows, fmt = money) {
    const total = sum(rows, (r) => r[1]);
    if (!total) return `<p class="muted" style="font-size:.88rem;text-align:center;padding:24px 0">No data yet.</p>`;
    const R = 62, C = 2 * Math.PI * R; let off = 0;
    const arcs = rows.map(([l, v], i) => {
      const len = (v / total) * C, s = `<circle style="--i:${i}" cx="84" cy="84" r="${R}" stroke="${COLORS[i % COLORS.length]}" stroke-dasharray="${Math.max(0, len - 2)} ${C}" stroke-dashoffset="${-off}"><title>${esc(l)}: ${fmt(v)}</title></circle>`;
      off += len; return s;
    }).join("");
    return `<div class="donut-w"><div class="donut"><svg viewBox="0 0 168 168">${arcs}</svg><div><b>${fmt(total)}</b><small>total</small></div></div>
      <div class="legend">${rows.map(([l, v], i) => `<div><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(l)}<span>${Math.round((v / total) * 100)}%</span></div>`).join("")}</div></div>`;
  }
  function hbars(rows, fmt = (v) => v, color) {
    if (!rows.length) return `<p class="muted" style="font-size:.88rem">No data yet.</p>`;
    const max = Math.max(1, rows[0][1]);
    return rows.slice(0, 7).map(([k, v], i) => `<div class="hb"><div class="r"><span>${esc(k)}</span><b>${fmt(v)}</b></div>
      <div class="m"><i style="--w:${(v / max) * 100}%;--i:${i};${color ? "--hc:" + color : ""}"></i></div></div>`).join("");
  }
  const delta = (cur, prev) => {
    if (!prev && !cur) return `<span class="dl flat">— no change</span>`;
    if (!prev) return `<span class="dl up">▲ new</span>`;
    const p = Math.round(((cur - prev) / prev) * 100);
    return `<span class="dl ${p > 0 ? "up" : p < 0 ? "dn" : "flat"}">${p > 0 ? "▲" : p < 0 ? "▼" : "•"} ${Math.abs(p)}% vs last week</span>`;
  };
  function statCard({ label, value, fmt, icon, g, vals, color, dl }) {
    return `<div class="stat tilt" style="--g:${g}"><div class="si">${ico(icon)}</div><span>${label}</span>
      <b data-count="${value}" data-fmt="${fmt}">0</b>${dl || ""}${vals ? spark(vals, color) : ""}</div>`;
  }

  /* ---------- global effects (registered once) ---------- */
  let fxReady = false;
  function initFx() {
    if (fxReady) return; fxReady = true;
    const touch = matchMedia("(hover: none)").matches;
    if (!touch && !reduce) {
      document.addEventListener("pointermove", (e) => {
        const g = $(".adm-glow"); if (g) { g.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; g.classList.add("on"); }
        const t = e.target.closest && e.target.closest(".tilt");
        if (t) {
          const r = t.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          t.style.setProperty("--ry", ((px - 0.5) * 9).toFixed(2) + "deg"); t.style.setProperty("--rx", ((0.5 - py) * 9).toFixed(2) + "deg");
        }
      }, { passive: true });
      document.addEventListener("pointerout", (e) => {
        const t = e.target.closest && e.target.closest(".tilt");
        if (t && !t.contains(e.relatedTarget)) { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); }
      });
    }
    document.addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest(".btn"); if (!b || reduce) return;
      const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), d = document.createElement("span");
      d.className = "sp-ripple"; d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      b.appendChild(d); setTimeout(() => d.remove(), 650);
    });
    /* chart hover tooltips */
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest && e.target.closest(".chart"); if (!c) return;
      const d = CH[c.dataset.id]; if (!d) return;
      const r = c.querySelector("svg").getBoundingClientRect();
      const fxp = (e.clientX - r.left) / r.width;
      const i = Math.max(0, Math.min(d.n - 1, Math.round(((fxp * d.W - d.l) / (d.W - d.l - d.r)) * (d.n - 1))));
      const [px, py] = d.pts[i];
      const line = $(".xl", c), dot = $(".xd", c), tip = $(".tip", c);
      line.setAttribute("x1", px); line.setAttribute("x2", px); dot.setAttribute("cx", px); dot.setAttribute("cy", py);
      tip.innerHTML = `<b>${d.fmt(d.vals[i])}</b><span>${d.labels[i]}</span>`;
      tip.style.left = (px / d.W) * 100 + "%"; tip.style.top = (py / d.H) * 100 + "%";
      c.classList.add("hov");
    }, { passive: true });
    document.addEventListener("pointerout", (e) => {
      const c = e.target.closest && e.target.closest(".chart");
      if (c && !c.contains(e.relatedTarget)) c.classList.remove("hov");
    });
    addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && $(".adm")) { e.preventDefault(); openPalette(); }
      if (e.key === "Escape") { closeSheet(); closeModal(); closePalette(); $(".adm") && $(".adm").classList.remove("open"); }
    });
  }

  function confetti() {
    if (reduce) return;
    const c = document.createElement("canvas"); c.className = "sp-confetti"; c.width = innerWidth; c.height = innerHeight;
    document.body.appendChild(c);
    const x = c.getContext("2d"), cols = ["#ffc247", "#ff7a1a", "#ff3d6e", "#22d3ee", "#12a150", "#ffffff"];
    const ps = Array.from({ length: 160 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.55, vx: (Math.random() - 0.5) * 20, vy: -Math.random() * 19 - 5, s: Math.random() * 8 + 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0] }));
    const t0 = performance.now();
    (function f(t) {
      x.clearRect(0, 0, c.width, c.height);
      ps.forEach((p) => { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (t - t0 < 3200) requestAnimationFrame(f); else c.remove();
    })(t0);
  }

  /* ---------- password (SHA-256 of the master password) ---------- */
  async function sha(text) { return buddySha(text); }   // shared with buddy-master.js

  await Buddy.init();
  initFx();

  async function boot() {
    document.title = "Sparkpin Studio — Seller panel";
    if (cloud()) {
      if (await Buddy.cloud.isAdmin()) return mount("dash");
      return cloudLogin();
    }
    if (sessionStorage.getItem(SESSION) === BUDDY_MASTER_HASH) return mount("dash");
    loginScreen(BUDDY_MASTER_HASH);
  }

  /* ---------- login ---------- */
  function authCard(title, sub, body) {
    root.innerHTML = `<div class="login"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span>
      <div class="lcard" id="lcard"><div class="brand">${Buddy.brandHTML({ small: false })}</div>
      <h3>${title}</h3><p class="muted" style="margin-bottom:18px;font-size:.88rem">${sub}</p>${body}</div></div>`;
  }
  const shakeCard = () => { const c = $("#lcard"); c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); };

  function cloudLogin() {
    authCard("Studio login", "Sign in with the admin email you created in Supabase.",
      `<div class="f"><label for="em">Email</label><input id="em" type="email" autocomplete="username"></div>
       <div class="f"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password"></div>
       <button class="btn btn-primary btn-block" id="go">Log in</button>
       <div id="lerr" role="alert" style="display:none;margin-top:14px;padding:12px 14px;border-radius:14px;background:#fff1f1;color:#8a1c1c;font-size:.84rem;line-height:1.5"></div>
       <p style="margin-top:16px;font-size:.85rem;text-align:center"><a class="link" href="index.html">← Back to the shop</a></p>`);
    const showErr = (html) => { const b = $("#lerr"); b.innerHTML = html; b.style.display = "block"; shakeCard(); };
    const sqlBox = (s) => `<code style="display:block;margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff;color:#222;word-break:break-all;user-select:all">${esc(s)}</code>`;
    const attempt = async () => {
      const btn = $("#go"); btn.disabled = true; btn.textContent = "Checking…"; $("#lerr").style.display = "none";
      try {
        await Buddy.cloud.signIn($("#em").value.trim(), $("#pw").value);
        const st = await Buddy.cloud.adminStatus();
        if (st.ok) return mount("dash");
        await Buddy.cloud.signOut();
        if (st.reason === "notadmin") {
          showErr(`<b>Password is correct, but this account isn't an admin yet.</b><br>Open Supabase → SQL Editor and run:${sqlBox(`insert into public.admins (user_id) values ('${st.uid}');`)}Then log in again.`);
        } else if (st.reason === "nofunction") {
          showErr(`<b>The database isn't set up yet.</b><br>Open Supabase → SQL Editor and run the whole file <code>supabase/schema.sql</code>, then log in again.`);
        } else {
          showErr(`<b>Couldn't verify admin access.</b><br>${esc(st.message || "Unknown error")}`);
        }
      } catch (err) {
        const m = err.message || "Login failed";
        showErr(/invalid login/i.test(m)
          ? `<b>Wrong email or password.</b><br>Use the email + password of the user you created in Supabase → Authentication → Users (not the old master password). You can reset it there with "Send password recovery" or by editing the user.`
          : /confirm/i.test(m)
            ? `<b>Email not confirmed.</b><br>In Supabase → Authentication → Users, open the user and confirm it (or turn off "Confirm email" in Providers → Email).`
            : `<b>${esc(m)}</b>`);
      }
      btn.disabled = false; btn.textContent = "Log in";
    };
    $("#go").onclick = attempt;
    $("#pw").addEventListener("keydown", (e) => { if (e.key === "Enter") attempt(); });
    $("#em").focus();
  }

  function loginScreen(hash) {
    authCard("Welcome back", "Enter your password to open Sparkpin Studio.",
      `<div class="f"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password"></div>
       <button class="btn btn-primary btn-block" id="go">Open studio</button>
       <p style="margin-top:16px;font-size:.85rem;text-align:center"><a class="link" href="index.html">← Back to the shop</a></p>`);
    const attempt = async () => {
      if ((await sha($("#pw").value)) === hash) { sessionStorage.setItem(SESSION, hash); mount("dash"); }
      else { shakeCard(); toast("Wrong password", "err"); }
    };
    $("#go").onclick = attempt;
    $("#pw").addEventListener("keydown", (e) => { if (e.key === "Enter") attempt(); });
    $("#pw").focus();
  }

  /* ---------- shell ---------- */
  const NAV = [["dash", "Command center", "dash"], ["products", "Components", "box"], ["sell", "Sell at counter", "sell"], ["orders", "Orders", "orders"], ["analytics", "Analytics", "chart"], ["photos", "Photo import", "photo"], ["settings", "Settings", "gear"]];
  const TITLES = {
    dash: ["Command center", "Your store at a glance"], products: ["Components", "Add, price, restock and feature your parts"],
    sell: ["Sell at counter", "Ring up an in-person sale in seconds"], orders: ["Orders", "Move every order from new to delivered"],
    analytics: ["Analytics", "Understand what sells, and who visits"], photos: ["Photo import", "Match many photos to components at once"], settings: ["Settings", "Backups, exports and connection"],
  };
  const S = { inv: { q: "", cat: "all", stock: "all", sort: "new", mode: "grid" }, ord: { st: "all", q: "" }, an: { days: 30, tab: "sales" } };
  let cur = "dash", tok = 0;
  const view = () => $("#view");

  function mount(tab) {
    root.innerHTML = `<div class="adm"><div class="adm-glow"></div>
      <aside class="adm-side">
        <a class="brand side-brand" href="index.html" target="_blank" title="Open the shop">${Buddy.brandHTML({ small: false })}</a>
        <div class="side-label">Studio</div>
        <nav id="nav">${NAV.map(([id, n, ic]) => `<button data-tab="${id}">${ico(ic)}<span>${n}</span>${id === "orders" ? `<em class="nb" id="nbOrders"></em>` : ""}</button>`).join("")}</nav>
        <div class="side-foot">
          <button id="viewShop">${ico("ext")}<span>View shop</span></button>
          <button id="logout">${ico("logout")}<span>Log out</span></button>
          <div class="side-user"><i>S</i><div><b>Seller</b><small>${cloud() ? esc(Buddy.cloud.email()) : "Local mode"}</small></div></div>
        </div>
      </aside>
      <main class="adm-main">
        <header class="topbar2"><button id="burger" aria-label="Menu">${ico("menu")}</button>
          <div><h1 id="pgTitle"></h1><p id="pgSub"></p></div>
          <div class="tb-actions">
            <button class="kbd-btn" id="cmdk">${ico("search")}<span>Search anything</span><kbd>Ctrl K</kbd></button>
            <button class="btn btn-line" id="goSell">${ico("sell")}<span>New sale</span></button>
            <button class="btn btn-primary" id="addTop">${ico("plus")}<span>Add component</span></button>
          </div></header>
        <div id="view" class="view"></div>
      </main></div>`;
    $$("[data-tab]").forEach((b) => (b.onclick = () => { $(".adm").classList.remove("open"); go(b.dataset.tab); }));
    $("#viewShop").onclick = () => window.open("index.html", "_blank");
    $("#logout").onclick = async () => {
      sessionStorage.removeItem(SESSION);
      if (cloud()) await Buddy.cloud.signOut();
      boot();
    };
    $("#burger").onclick = () => $(".adm").classList.toggle("open");
    $("#cmdk").onclick = openPalette;
    $("#goSell").onclick = () => go("sell");
    $("#addTop").onclick = () => openSheet();
    go(tab);
    all("orders").then((os) => setBadge(os.filter((o) => o.status === "new").length)).catch(() => {});
  }

  function setBadge(n) { const b = $("#nbOrders"); if (!b) return; b.textContent = n; b.classList.toggle("show", n > 0); }

  async function go(tab) {
    cur = tab; const t = ++tok;
    $$("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    $("#pgTitle").textContent = TITLES[tab][0]; $("#pgSub").textContent = TITLES[tab][1];
    const v = view(); v.style.animation = "none"; void v.offsetWidth; v.style.animation = "";
    v.onclick = null; v.onchange = null; v.oninput = null;
    v.innerHTML = `<div class="card"><p class="muted">Loading…</p></div>`;
    try { await { dash, products, sell, orders, analytics, photos, settings }[tab](t); }
    catch (err) { if (t === tok) v.innerHTML = `<div class="card"><h3>Something went wrong</h3><p class="muted" style="margin-top:6px">${esc(err.message)}</p></div>`; }
    if (t === tok) { fx(v); window.scrollTo({ top: 0 }); }
  }

  /* ---------- dashboard ---------- */
  async function dash(t) {
    const [ps, os] = await Promise.all([all("products"), all("orders")]);
    if (t !== tok) return;
    setBadge(os.filter((o) => o.status === "new").length);
    const live = os.filter((o) => o.status !== "cancelled");
    const days = lastDays(14);
    const rev = days.map((d) => sum(live.filter((o) => dkey(o.date) === d.k), (o) => o.totals.total));
    const cnt = days.map((d) => live.filter((o) => dkey(o.date) === d.k).length);
    const w = (a) => [sum(a.slice(0, 7)), sum(a.slice(7))];
    const [rp, rl] = w(rev), [cp, cl] = w(cnt);
    const revenue = sum(live, (o) => o.totals.total);
    const low = ps.filter((p) => p.stock <= LOW).sort((a, b) => a.stock - b.stock);
    const newO = os.filter((o) => o.status === "new").length;
    const hour = new Date().getHours();
    const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    /* best sellers + revenue by category */
    const byItem = {}, byCat = {};
    live.forEach((o) => o.items.forEach((i) => {
      byItem[i.name] = (byItem[i.name] || 0) + i.qty;
      const c = (ps.find((p) => p.id === i.id) || {}).cat || "other";
      byCat[c] = (byCat[c] || 0) + i.price * i.qty;
    }));
    const top = Object.entries(byItem).sort((a, b) => b[1] - a[1]);
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => [catName(k), v]);
    const recent = [...os].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

    view().innerHTML = `
      <div class="card" style="background:linear-gradient(135deg,#0b1226,#1b2866);color:#fff;position:relative;overflow:hidden">
        <div style="position:absolute;right:-40px;top:-60px;width:240px;height:240px;border-radius:50%;background:var(--grad);opacity:.35;filter:blur(40px)"></div>
        <h2 style="font-size:1.6rem;position:relative">${greet}! ⚡</h2>
        <p style="color:#c4d1ea;margin-top:6px;position:relative">${newO ? `You have <b style="color:#ffc247">${newO} new order${newO > 1 ? "s" : ""}</b> waiting to be packed.` : "No new orders waiting — a great moment to restock or add a component."}
        ${low.length ? ` <b style="color:#ff8aa6">${low.length}</b> component${low.length > 1 ? "s are" : " is"} running low.` : ""}</p>
      </div>
      <div class="stats stagger">
        ${statCard({ label: "Revenue", value: revenue, fmt: "money", icon: "wallet", g: "linear-gradient(135deg,#ffc247,#ff7a1a)", vals: rev, color: "#ff7a1a", dl: delta(rl, rp) })}
        ${statCard({ label: "Orders", value: os.length, fmt: "int", icon: "orders", g: "linear-gradient(135deg,#ff7a1a,#ff3d6e)", vals: cnt, color: "#ff3d6e", dl: delta(cl, cp) })}
        ${statCard({ label: "Awaiting action", value: newO, fmt: "int", icon: "bolt", g: "linear-gradient(135deg,#7c5cff,#4f6bff)" })}
        ${statCard({ label: "Stock value", value: sum(ps, (p) => p.price * p.stock), fmt: "money", icon: "box", g: "linear-gradient(135deg,#22d3ee,#4f6bff)" })}
        ${statCard({ label: "Low / out of stock", value: low.length, fmt: "int", icon: "alert", g: "linear-gradient(135deg,#ff3d6e,#e5484d)" })}
      </div>
      <div class="quick stagger">
        <button class="qa" id="qAdd"><i>${ico("plus")}</i><div><b>Add component</b><small>List a new part</small></div></button>
        <button class="qa" id="qSell" style="--g:linear-gradient(135deg,#7c5cff,#4f6bff)"><i>${ico("sell")}</i><div><b>Sell at counter</b><small>Ring up a walk-in sale</small></div></button>
        <button class="qa" id="qOrd" style="--g:linear-gradient(135deg,#12a150,#22d3ee)"><i>${ico("orders")}</i><div><b>Process orders</b><small>${newO} new right now</small></div></button>
        <button class="qa" id="qAn" style="--g:linear-gradient(135deg,#ff3d6e,#ff7a1a)"><i>${ico("chart")}</i><div><b>Analyse data</b><small>Sales &amp; visitors</small></div></button>
      </div>
      <div class="cols">
        <div class="card"><div class="card-h"><h3>Revenue — last 14 days</h3><small>${money(sum(rev))} total</small></div>${area(rev, days.map((d) => d.label))}</div>
        <div class="card"><div class="card-h"><h3>Sales by category</h3></div>${donut(cats)}</div>
      </div>
      <div class="cols even">
        <div class="card"><div class="card-h"><h3>Low stock alerts</h3><small>${low.length} item${low.length === 1 ? "" : "s"}</small></div>
          ${low.length ? `<div class="tw"><table class="t"><tr><th>Component</th><th>Stock</th><th>Restock</th></tr>${low.slice(0, 7).map((p) => `<tr><td><b>${esc(p.name)}</b><br><span class="sku">${esc(p.sku)}</span></td><td>${stockBdg(p)}</td>
            <td><span class="rs"><button data-rs="${p.id}:10">+10</button><button data-rs="${p.id}:25">+25</button></span></td></tr>`).join("")}</table></div>` : `<p class="muted">🎉 Everything is well stocked.</p>`}</div>
        <div class="card"><div class="card-h"><h3>Best sellers</h3><small>units sold</small></div>${hbars(top, (v) => v + " sold")}</div>
      </div>
      <div class="card"><div class="card-h"><h3>Recent orders</h3><button class="btn btn-line btn-sm" id="allOrd">View all</button></div>
        ${recent.length ? `<div class="tw"><table class="t"><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr>${recent.map((o) =>
          `<tr><td><b>${esc(o.id)}</b></td><td>${esc(o.customer.name)}</td><td>${money(o.totals.total)}</td><td><span class="pill ${o.status}">${o.status.toUpperCase()}</span></td></tr>`).join("")}</table></div>`
          : `<p class="muted">No orders yet. They appear here when customers check out, or when you sell at the counter.</p>`}</div>`;
    $("#qAdd").onclick = () => openSheet(); $("#qSell").onclick = () => go("sell"); $("#qOrd").onclick = () => go("orders"); $("#qAn").onclick = () => go("analytics");
    $("#allOrd").onclick = () => go("orders");
    view().onclick = async (e) => {
      const r = e.target.closest("[data-rs]"); if (!r) return;
      const [id, n] = r.dataset.rs.split(":").map(Number);
      const p = await get("products", id); await put("products", { ...p, stock: p.stock + n });
      toast(`+${n} added to ${p.name}`, "good"); go("dash");
    };
  }

  /* ---------- components (products) ---------- */
  async function products(t) {
    const ps = (await all("products")).sort((a, b) => a.id - b.id);
    if (t !== tok) return;
    const byId = new Map(ps.map((p) => [p.id, p]));
    const f = S.inv;
    const counts = { all: ps.length }; CATEGORIES.forEach((c) => (counts[c.id] = ps.filter((p) => p.cat === c.id).length));
    view().innerHTML = `
      <div class="toolbar"><input type="search" id="pq" placeholder="Search by name, SKU or brand…" value="${esc(f.q)}">
        <select id="pst"><option value="all">All stock levels</option><option value="in">In stock</option><option value="low">Running low</option><option value="out">Out of stock</option></select>
        <select id="psort"><option value="new">Newest first</option><option value="name">Name A–Z</option><option value="pdesc">Price high → low</option><option value="pasc">Price low → high</option><option value="stock">Lowest stock</option></select>
        <span class="grow"></span>
        <div class="seg" id="mode"><button data-m="grid">Cards</button><button data-m="table">Table</button></div></div>
      <div class="chips">${[["all", "All"], ...CATEGORIES.map((c) => [c.id, c.name])].map(([id, n]) => `<button class="chip ${f.cat === id ? "on" : ""}" data-cat="${id}">${n}<em>${counts[id]}</em></button>`).join("")}</div>
      <div id="invList"></div>`;
    $("#pst").value = f.stock; $("#psort").value = f.sort;
    $$("#mode button").forEach((b) => b.classList.toggle("on", b.dataset.m === f.mode));

    const draw = () => {
      const q = f.q.toLowerCase();
      let list = ps.filter((p) => (!q || `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q)) && (f.cat === "all" || p.cat === f.cat) &&
        ({ all: true, in: p.stock > LOW, low: p.stock > 0 && p.stock <= LOW, out: p.stock <= 0 }[f.stock]));
      list.sort({ new: (a, b) => b.id - a.id, name: (a, b) => a.name.localeCompare(b.name), pdesc: (a, b) => b.price - a.price, pasc: (a, b) => a.price - b.price, stock: (a, b) => a.stock - b.stock }[f.sort]);
      const host = $("#invList");
      if (f.mode === "table") {
        host.innerHTML = `<div class="card" style="padding:10px"><div class="tw"><table class="t"><tr><th></th><th>Component</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr>
          ${list.map((p) => `<tr><td><div class="pimg">${imgHTML(p)}</div></td><td><b>${esc(p.name)}</b><br><span class="sku">${esc(p.sku)} · ${esc(p.brand)}</span></td>
            <td>${esc(catName(p.cat))}</td><td>${money(p.price)}<br><span class="sku"><s>${money(p.mrp)}</s></span></td>
            <td>${stockBdg(p)}<br><span class="rs" style="margin-top:6px"><button data-rs="${p.id}:10">+10</button></span></td>
            <td><span class="act"><button class="ib" data-edit="${p.id}" title="Edit">${ico("edit")}</button><button class="ib del" data-del="${p.id}" title="Delete">${ico("trash")}</button></span></td></tr>`).join("") ||
            `<tr><td colspan="6" class="muted" style="padding:30px;text-align:center">No components match.</td></tr>`}</table></div></div>`;
      } else {
        host.innerHTML = `<div class="pgrid stagger"><button class="pcard add" data-add><i>${ico("plus")}</i>Add a component</button>${list.map((p) => {
          const m = p.cost ? Math.round(((p.price - p.cost) / p.price) * 100) : 0, dsc = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
          return `<div class="pcard" data-id="${p.id}">
            <span class="tl">${stockBdg(p)}</span><button class="ib fav ${p.featured ? "on" : ""}" data-fav="${p.id}" title="Show in best sellers">${ico("star")}</button>
            <div class="pimg">${imgHTML(p)}</div>
            <div><span class="sku">${esc(catName(p.cat))} · ${esc(p.sku)}</span><h3>${esc(p.name)}</h3></div>
            <div class="meta"><div><b>${money(p.price)}</b> ${p.mrp > p.price ? `<s>${money(p.mrp)}</s>` : ""}</div>${m > 0 ? `<span class="mg" title="Margin">${m}% margin</span>` : dsc ? `<span class="mg">${dsc}% off</span>` : ""}</div>
            <div class="bt"><div class="step"><button data-step="${p.id}:-1" aria-label="Less">−</button><span id="sv${p.id}">${p.stock}</span><button data-step="${p.id}:1" aria-label="More">+</button></div>
              <span class="act"><button class="ib" data-edit="${p.id}" title="Edit">${ico("edit")}</button><button class="ib del" data-del="${p.id}" title="Delete">${ico("trash")}</button></span></div></div>`;
        }).join("")}</div>`;
        fx(host);
      }
    };
    draw();

    const saveStock = debounce(async (id) => {
      try { await put("products", { ...byId.get(id) }); } catch (err) { toast(err.message, "err"); }
    }, 600);

    $("#pq").oninput = (e) => { f.q = e.target.value; draw(); };
    $("#pst").onchange = (e) => { f.stock = e.target.value; draw(); };
    $("#psort").onchange = (e) => { f.sort = e.target.value; draw(); };
    $("#mode").onclick = (e) => { const b = e.target.closest("[data-m]"); if (!b) return; f.mode = b.dataset.m; $$("#mode button").forEach((x) => x.classList.toggle("on", x === b)); draw(); };
    view().onclick = async (e) => {
      const c = e.target.closest("[data-cat]");
      if (c) { f.cat = c.dataset.cat; $$("[data-cat]").forEach((x) => x.classList.toggle("on", x === c)); return draw(); }
      if (e.target.closest("[data-add]")) return openSheet();
      const ed = e.target.closest("[data-edit]"); if (ed) return openSheet(byId.get(Number(ed.dataset.edit)));
      const st = e.target.closest("[data-step]");
      if (st) {
        const [id, d] = st.dataset.step.split(":").map(Number), p = byId.get(id);
        p.stock = Math.max(0, p.stock + d);
        const el = $("#sv" + id); el.textContent = p.stock; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
        return saveStock(id);
      }
      const rs = e.target.closest("[data-rs]");
      if (rs) { const [id, n] = rs.dataset.rs.split(":").map(Number); const p = byId.get(id); p.stock += n; await put("products", p); toast(`+${n} added to ${p.name}`, "good"); return draw(); }
      const fv = e.target.closest("[data-fav]");
      if (fv) { const p = byId.get(Number(fv.dataset.fav)); p.featured = !p.featured; await put("products", p); fv.classList.toggle("on", p.featured); return toast(p.featured ? "Added to Best sellers" : "Removed from Best sellers", "good"); }
      const dl = e.target.closest("[data-del]");
      if (dl) {
        const p = byId.get(Number(dl.dataset.del));
        if (confirm(`Delete "${p.name}"? This cannot be undone.`)) { await remove("products", p.id); toast("Component deleted"); go("products"); }
      }
    };
  }

  /* ---------- slide-over editor: add / edit a component ---------- */
  function closeSheet() { const s = $(".sheet-back"); if (!s) return; const sh = $(".sheet", s); sh.classList.add("out"); setTimeout(() => s.remove(), 260); document.body.classList.remove("lock"); }

  function openSheet(p) {
    closeSheet(); $$(".sheet-back").forEach((s) => s.remove());
    const isNew = !p;
    p = p || { name: "", brand: "", cat: "mcu", price: 0, mrp: 0, stock: 0, featured: false, desc: "", specs: {}, rating: 0, reviews: 0 };
    let photo = p.photo || "", featured = !!p.featured;
    const back = document.createElement("div");
    back.className = "sheet-back";
    back.innerHTML = `<div class="sheet" role="dialog" aria-label="${isNew ? "Add component" : "Edit component"}">
      <div class="sh-h"><div><h2>${isNew ? "Add a component" : "Edit component"}</h2><p class="sub">${isNew ? "It goes live in the shop as soon as you save." : esc(p.sku || "")}</p></div><button class="x" id="shX" aria-label="Close">${ico("x")}</button></div>
      <div class="sh-b">
        <div class="live"><div class="pimg" id="prev"></div><div><b id="lvName">New component</b><div class="lp" id="lvPrice">₹0</div><small id="lvMeta"></small></div></div>
        <div class="fg"><h4>${ico("box")} Basics</h4><div class="form-grid">
          <div class="f full"><label>Component name</label><input id="f_name" value="${esc(p.name)}" placeholder="e.g. ESP32 DevKit V1"></div>
          <div class="f"><label>Brand</label><input id="f_brand" value="${esc(p.brand)}" placeholder="e.g. Espressif"></div>
          <div class="f"><label>Category</label><select id="f_cat">${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === p.cat ? "selected" : ""}>${c.name}</option>`).join("")}</select></div>
        </div></div>
        <div class="fg"><h4>${ico("tag")} Pricing &amp; stock</h4><div class="form-grid">
          <div class="f"><label>MRP (₹)</label><input id="f_mrp" type="number" min="0" value="${p.mrp || ""}"></div>
          <div class="f"><label>Selling price (₹, incl. GST)</label><input id="f_price" type="number" min="0" value="${p.price || ""}"></div>
          <div class="f full"><div class="dchips"><small class="muted" style="align-self:center">Quick sale price:</small>${[10, 15, 20, 30].map((d) => `<button type="button" data-disc="${d}">${d}% off</button>`).join("")}</div></div>
          ${cloud() ? "" : `<div class="f"><label>Your cost (₹, optional — for profit)</label><input id="f_cost" type="number" min="0" value="${p.cost || ""}"></div>`}
          <div class="f"><label>Stock quantity</label><input id="f_stock" type="number" min="0" value="${p.stock}"></div>
        </div>
        <div class="swr"><div>Show in “Best sellers”<small>Highlights this component on the shop home page</small></div><button type="button" class="sw ${featured ? "on" : ""}" id="f_feat" role="switch" aria-checked="${featured}" aria-label="Best seller"></button></div></div>
        <div class="fg"><h4>${ico("photo")} Photo</h4>
          <div class="dz" id="dz"><div class="pimg" id="prev2"></div><div><input type="file" id="f_file" accept="image/*"> <button class="btn btn-line btn-sm" id="clrPhoto" type="button">Remove</button>
            <p>Drop, choose or paste an image. Clear photo on a white background works best.</p></div></div></div>
        <div class="fg"><h4>${ico("edit")} Details</h4><div class="form-grid">
          <div class="f full"><label>Description</label><textarea id="f_desc" rows="3">${esc(p.desc)}</textarea></div>
          <div class="f full"><label>Specifications (one per line, “Name: value”)</label><textarea id="f_specs" rows="5">${esc(Object.entries(p.specs || {}).map(([k, v]) => `${k}: ${v}`).join("\n"))}</textarea></div>
        </div></div>
      </div>
      <div class="sh-f"><button class="btn btn-line" id="cancel">Cancel</button><button class="btn btn-primary" id="save">${isNew ? "Add to shop" : "Save changes"}</button></div></div>`;
    document.body.appendChild(back); document.body.classList.add("lock");
    const sh = $(".sheet", back);

    const live = () => {
      const name = $("#f_name").value || "New component", price = Number($("#f_price").value) || 0, mrp = Number($("#f_mrp").value) || 0, stock = Number($("#f_stock").value) || 0;
      $("#lvName").textContent = name; $("#lvPrice").innerHTML = `${money(price)}${mrp > price && price ? `<em>${Math.round(((mrp - price) / mrp) * 100)}% off</em>` : ""}`;
      $("#lvMeta").textContent = `${catName($("#f_cat").value)} · ${stock} in stock`;
      const html = imgHTML({ ...p, photo, name, cat: $("#f_cat").value, slug: p.slug || "new" });
      $("#prev").innerHTML = html; $("#prev2").innerHTML = html;
    };
    live();
    sh.addEventListener("input", (e) => { if (e.target.id !== "f_file") live(); });
    sh.addEventListener("change", (e) => { if (e.target.id === "f_cat") live(); });
    $("#shX").onclick = closeSheet; $("#cancel").onclick = closeSheet;
    back.addEventListener("pointerdown", (e) => { if (e.target === back) closeSheet(); });
    $("#f_feat").onclick = (e) => { featured = !featured; e.currentTarget.classList.toggle("on", featured); e.currentTarget.setAttribute("aria-checked", featured); };
    $$("[data-disc]", sh).forEach((b) => (b.onclick = () => {
      const mrp = Number($("#f_mrp").value) || Number($("#f_price").value);
      if (!mrp) return toast("Enter the MRP first", "err");
      if (!$("#f_mrp").value) $("#f_mrp").value = mrp;
      $("#f_price").value = Math.round(mrp * (1 - Number(b.dataset.disc) / 100)); live();
    }));
    const setFile = async (file) => {
      if (!file || !file.type.startsWith("image/")) return;
      try { photo = await Buddy.photoFromFile(file); live(); } catch (err) { toast(err.message, "err"); }
    };
    $("#f_file").onchange = (e) => setFile(e.target.files[0]);
    $("#clrPhoto").onclick = () => { photo = ""; live(); };
    const dz = $("#dz");
    ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("over"); }));
    dz.addEventListener("drop", (e) => setFile(e.dataTransfer.files[0]));
    sh.addEventListener("paste", (e) => { const it = Array.from(e.clipboardData.items).find((i) => i.type.startsWith("image/")); if (it) setFile(it.getAsFile()); });
    setTimeout(() => $("#f_name").focus(), 400);

    $("#save").onclick = async () => {
      const name = $("#f_name").value.trim(), price = Number($("#f_price").value), mrp = Number($("#f_mrp").value) || price;
      if (name.length < 3) return toast("Enter a component name", "err");
      if (!(price > 0)) return toast("Enter a valid selling price", "err");
      if (mrp < price) return toast("MRP cannot be lower than the selling price", "err");
      const btn = $("#save"); btn.disabled = true;
      try {
        const specs = {};
        $("#f_specs").value.split("\n").forEach((l) => { const i = l.indexOf(":"); if (i > 0) specs[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
        const id = p.id || (await Buddy.nextProductId()), cat = $("#f_cat").value;
        const slug = p.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + id;
        const rec = { ...p, id, slug, name, cat, brand: $("#f_brand").value.trim() || "Generic", price, mrp,
          sku: p.sku || `BE-${PREFIX[cat]}-${String(id).padStart(4, "0")}`,
          stock: Math.max(0, Math.floor(Number($("#f_stock").value) || 0)), featured, desc: $("#f_desc").value.trim(), specs, photo };
        if (!photo) delete rec.photo;
        if (!cloud()) { const cost = Number($("#f_cost").value) || 0; if (cost) rec.cost = cost; else delete rec.cost; }
        await put("products", rec);
        toast(isNew ? "Component added to the shop 🎉" : "Changes saved", "good");
        if (isNew) confetti();
        closeSheet(); go(cur);
      } catch (err) { toast(err.message, "err"); btn.disabled = false; }
    };
  }

  /* ---------- modal helpers ---------- */
  function openModal(html) {
    closeModal();
    const m = document.createElement("div"); m.className = "mdl"; m.innerHTML = html; document.body.appendChild(m);
    m.addEventListener("pointerdown", (e) => { if (e.target === m) closeModal(); });
    return m;
  }
  function closeModal() { $$(".mdl").forEach((m) => m.remove()); }

  /* ---------- invoice ---------- */
  function printInvoice(o) {
    const walk = o.customer.address === "In-store sale";
    const w = window.open("", "_blank");
    w.document.write(`<title>Invoice ${esc(o.id)}</title><body style="font-family:Arial;max-width:680px;margin:30px auto"><h2 style="margin-bottom:0">⚡ Sparkpin — Invoice</h2><p style="color:#666;margin-top:2px">Electronics for makers</p>
      <p>Order <b>${esc(o.id)}</b> · ${new Date(o.date).toLocaleDateString("en-IN")}<br>Bill to: ${esc(o.customer.name)}${walk ? " (in-store sale)" : `, ${esc(o.customer.address)}, ${esc(o.customer.city)} ${esc(o.customer.pin)}`}${o.customer.phone ? `<br>Phone: ${esc(o.customer.phone)}` : ""}</p>
      <table width="100%" cellpadding="6" style="border-collapse:collapse" border="1"><tr><th align="left">Item</th><th>Qty</th><th align="right">Amount</th></tr>
      ${o.items.map((i) => `<tr><td>${esc(i.name)}<br><small>${esc(i.sku)}</small></td><td align="center">${i.qty}</td><td align="right">${money(i.price * i.qty)}</td></tr>`).join("")}
      ${o.totals.discount ? `<tr><td colspan="2">Discount</td><td align="right">− ${money(o.totals.discount)}</td></tr>` : ""}
      <tr><td colspan="2">Shipping</td><td align="right">${o.totals.shipping ? money(o.totals.shipping) : "Free"}</td></tr>
      <tr><td colspan="2"><b>Total (incl. GST ${money(o.totals.gst)})</b></td><td align="right"><b>${money(o.totals.total)}</b></td></tr></table>
      <p>Payment: ${esc(o.payment)}</p><script>window.print()<\/script></body>`);
    w.document.close();
  }

  /* ---------- sell at the counter ---------- */
  async function sell(t) {
    const ps = await all("products");
    if (t !== tok) return;
    const byId = new Map(ps.map((p) => [p.id, p]));
    const bill = new Map();
    let pay = "Counter · Cash", dmode = "₹", cat = "all", q = "";
    view().innerHTML = `<div class="pos"><section>
        <div class="toolbar"><input type="search" id="sq" placeholder="Search components…  (press / )" autocomplete="off"></div>
        <div class="chips">${[["all", "All"], ...CATEGORIES.map((c) => [c.id, c.name])].map(([id, n]) => `<button class="chip ${id === "all" ? "on" : ""}" data-c="${id}">${n}</button>`).join("")}</div>
        <div class="ptiles stagger" id="tiles"></div></section>
      <aside class="bill card tilt-off"><div class="bill-h"><h3>Current bill</h3><button class="btn btn-sm" id="clr">Clear</button></div>
        <div class="bill-b"><div id="lines"></div>
          <div class="f2"><input id="cn" placeholder="Customer name (optional)"><input id="cp" inputmode="numeric" maxlength="10" placeholder="Phone (optional)"></div>
          <div class="pay" id="pay">${["Cash", "UPI", "Card"].map((m, i) => `<button class="${i ? "" : "on"}" data-p="Counter · ${m}">${m}</button>`).join("")}</div>
          <div class="disc"><label for="dv">Discount</label><input id="dv" type="number" min="0" value="0"><div class="seg" id="dm"><button class="on" data-m="₹">₹</button><button data-m="%">%</button></div></div>
          <div id="totals"></div>
          <button class="btn btn-primary btn-block btn-sell" id="done" disabled>Complete sale</button></div></aside></div>`;

    const drawTiles = () => {
      const l = ps.filter((p) => (cat === "all" || p.cat === cat) && (!q || `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q)));
      $("#tiles").innerHTML = l.map((p) => `<button class="ptile" data-add="${p.id}" ${p.stock <= 0 ? "disabled" : ""}><span class="inb ${bill.has(p.id) ? "show" : ""}">${bill.get(p.id) || ""}</span>
        <div class="pimg">${imgHTML(p)}</div><b>${esc(p.name)}</b><span class="pr">${money(p.price)}</span><small>${p.stock <= 0 ? "Out of stock" : p.stock + " in stock"}</small></button>`).join("") ||
        `<p class="muted" style="grid-column:1/-1;padding:30px;text-align:center">No components match.</p>`;
      fx($("#tiles").parentNode);
    };
    const calc = () => {
      const subtotal = sum([...bill], ([id, n]) => byId.get(id).price * n);
      const dv = Math.max(0, Number($("#dv").value) || 0);
      const discount = Math.min(subtotal, dmode === "%" ? Math.round((subtotal * Math.min(dv, 100)) / 100) : Math.round(dv));
      const total = subtotal - discount;
      return { subtotal, discount, shipping: 0, total, gst: Math.round((total * 18) / 118) };
    };
    const drawBill = () => {
      const lines = [...bill];
      $("#lines").innerHTML = lines.length ? lines.map(([id, n]) => { const p = byId.get(id); return `<div class="bl"><div class="pimg">${imgHTML(p)}</div>
          <div><b>${esc(p.name)}</b><small>${money(p.price)} each</small></div>
          <div style="text-align:right"><div class="step"><button data-q="${id}:-1">−</button><span>${n}</span><button data-q="${id}:1">+</button></div><b style="display:block;margin-top:4px;font-size:.84rem">${money(p.price * n)}</b></div></div>`; }).join("")
        : `<div class="bl-empty">${ico("sell")}Tap a component to add it to the bill</div>`;
      const c = calc();
      $("#totals").innerHTML = `<div class="row"><span>Subtotal</span><span>${money(c.subtotal)}</span></div>${c.discount ? `<div class="row" style="color:var(--green)"><span>Discount</span><span>− ${money(c.discount)}</span></div>` : ""}
        <div class="row muted"><span>GST included (18%)</span><span>${money(c.gst)}</span></div><div class="row t"><span>Total</span><span>${money(c.total)}</span></div>`;
      $("#done").disabled = !lines.length;
      $("#done").textContent = lines.length ? `Complete sale · ${money(c.total)}` : "Complete sale";
    };
    const mark = (id) => { const b = $(`[data-add="${id}"] .inb`); if (!b) return; const n = bill.get(id); b.textContent = n || ""; b.classList.toggle("show", !!n); if (n) { b.classList.remove("show"); void b.offsetWidth; b.classList.add("show"); } };
    const add = (id, d) => {
      const p = byId.get(id), n = (bill.get(id) || 0) + d;
      if (n > p.stock) return toast(`Only ${p.stock} of ${p.name} in stock`, "err");
      if (n <= 0) bill.delete(id); else bill.set(id, n);
      mark(id); drawBill();
    };
    drawTiles(); drawBill();

    $("#sq").oninput = (e) => { q = e.target.value.toLowerCase(); drawTiles(); };
    $("#sq").onkeydown = (e) => { if (e.key === "Enter") { const f = $(".ptile:not(:disabled)"); if (f) add(Number(f.dataset.add), 1); } };
    view().onclick = (e) => {
      const c = e.target.closest("[data-c]"); if (c) { cat = c.dataset.c; $$("[data-c]").forEach((x) => x.classList.toggle("on", x === c)); return drawTiles(); }
      const a = e.target.closest("[data-add]"); if (a) return add(Number(a.dataset.add), 1);
      const qn = e.target.closest("[data-q]"); if (qn) { const [id, d] = qn.dataset.q.split(":").map(Number); return add(id, d); }
      const pm = e.target.closest("[data-p]"); if (pm) { pay = pm.dataset.p; $$("[data-p]").forEach((x) => x.classList.toggle("on", x === pm)); return; }
      const dm = e.target.closest("#dm [data-m]"); if (dm) { dmode = dm.dataset.m; $$("#dm button").forEach((x) => x.classList.toggle("on", x === dm)); return drawBill(); }
    };
    $("#dv").oninput = drawBill;
    $("#clr").onclick = () => { const ids = [...bill.keys()]; bill.clear(); ids.forEach(mark); drawBill(); };
    const slash = (e) => { if (e.key === "/" && cur === "sell" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $("#sq") && $("#sq").focus(); } };
    document.removeEventListener("keydown", window.__spSlash); window.__spSlash = slash; document.addEventListener("keydown", slash);

    $("#done").onclick = async () => {
      const btn = $("#done"), lines = [...bill].map(([id, qty]) => ({ p: byId.get(id), qty })), c = calc();
      const name = $("#cn").value.trim() || "Walk-in customer", phone = $("#cp").value.trim();
      if (cloud() && phone && !/^[6-9]\d{9}$/.test(phone)) return toast("Enter a valid 10-digit mobile number or leave it empty", "err");
      btn.disabled = true; btn.classList.add("busy");
      try {
        const customer = { name, phone, email: "", address: "In-store sale", city: "Counter", state: "Assam", pin: "781001" };
        let order;
        if (cloud()) {
          const id = await Buddy.cloud.counterSale({ items: lines.map((l) => ({ id: l.p.id, qty: l.qty })), payment: pay, name, phone, discount: c.discount });
          order = { id, date: new Date().toISOString(), status: "delivered", customer, payment: pay, totals: c, items: lines.map((l) => ({ id: l.p.id, sku: l.p.sku, name: l.p.name, qty: l.qty, price: l.p.price })) };
        } else {
          order = await Buddy.createOrder(customer, lines, c, pay);
          await Buddy.setOrderStatus(order.id, "delivered"); order.status = "delivered";
        }
        confetti();
        const m = openModal(`<div class="rcpt"><div class="ok-ring">${ico("check")}</div><h2>Sale complete!</h2><div class="big">${money(c.total)}</div>
          <p class="muted">${esc(order.id)} · ${esc(pay)}<br>${lines.reduce((s, l) => s + l.qty, 0)} item(s) sold to ${esc(name)}</p>
          <div class="acts"><button class="btn btn-line" id="rcPrint">${ico("print")} Invoice</button><button class="btn btn-primary" id="rcNew">New sale</button></div></div>`);
        $("#rcPrint", m).onclick = () => printInvoice(order);
        $("#rcNew", m).onclick = () => { closeModal(); go("sell"); };
      } catch (err) { toast(err.message, "err"); btn.disabled = false; btn.classList.remove("busy"); }
    };
  }

  /* ---------- orders ---------- */
  const FLOW = ["new", "packed", "shipped", "delivered"];
  async function orders(t) {
    const os = (await all("orders")).sort((a, b) => b.date.localeCompare(a.date));
    if (t !== tok) return;
    setBadge(os.filter((o) => o.status === "new").length);
    const f = S.ord;
    const count = (s) => (s === "all" ? os.length : os.filter((o) => o.status === s).length);
    view().innerHTML = `<div class="toolbar"><input type="search" id="oq" placeholder="Search order ID, name or phone…" value="${esc(f.q)}"></div>
      <div class="chips">${["all", ...FLOW, "cancelled"].map((s) => `<button class="chip ${f.st === s ? "on" : ""}" data-st="${s}">${s[0].toUpperCase() + s.slice(1)}<em>${count(s)}</em></button>`).join("")}</div>
      <div id="oList"></div>`;
    const draw = () => {
      const q = f.q.toLowerCase();
      const l = os.filter((o) => (f.st === "all" || o.status === f.st) && (!q || `${o.id} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(q)));
      $("#oList").innerHTML = l.length ? `<div class="stagger">${l.map((o) => {
        const idx = FLOW.indexOf(o.status), can = o.status !== "cancelled";
        return `<div class="card ocard"><div class="oh"><b>${esc(o.id)}</b><span class="pill ${o.status}">${o.status.toUpperCase()}</span></div>
          <p class="sub">${new Date(o.date).toLocaleString("en-IN")} · ${esc(o.payment)}</p>
          <p style="font-size:.9rem;margin-top:8px"><b>${esc(o.customer.name)}</b>${o.customer.phone ? ` · ${esc(o.customer.phone)}` : ""}${o.customer.email ? ` · ${esc(o.customer.email)}` : ""}<br>
          <span class="muted">${o.customer.address === "In-store sale" ? "In-store sale at the counter" : `${esc(o.customer.address)}, ${esc(o.customer.city)}, ${esc(o.customer.state)} ${esc(o.customer.pin)}`}</span></p>
          <div class="ochips">${o.items.map((i) => `<span>${esc(i.name)} <b>× ${i.qty}</b></span>`).join("")}</div>
          <div class="row t"><span>Total</span><span>${money(o.totals.total)}</span></div>
          ${can ? `<div class="steps">${FLOW.map((s, i) => `<button data-set="${esc(o.id)}:${s}" class="${i < idx ? "done" : i === idx ? "cur" : ""}" ${i === idx ? "disabled" : ""}><i>${i <= idx ? ico("check") : i + 1}</i>${s[0].toUpperCase() + s.slice(1)}</button>`).join("")}</div>`
            : `<div class="cxl">Cancelled — stock was returned to the shelf.</div>`}
          <div class="toolbar" style="margin:14px 0 0"><button class="btn btn-line btn-sm" data-print="${esc(o.id)}">${ico("print")} Print invoice</button>
            ${can && o.status !== "delivered" ? `<button class="btn btn-danger btn-sm" data-cancel="${esc(o.id)}">Cancel order</button>` : ""}</div></div>`;
      }).join("")}</div>` : `<div class="card"><p class="muted">No orders here yet.</p></div>`;
      fx($("#oList"));
    };
    draw();
    $("#oq").oninput = (e) => { f.q = e.target.value; draw(); };
    view().onclick = async (e) => {
      const c = e.target.closest("[data-st]"); if (c) { f.st = c.dataset.st; $$("[data-st]").forEach((x) => x.classList.toggle("on", x === c)); return draw(); }
      const s = e.target.closest("[data-set]");
      if (s) { const [id, st] = s.dataset.set.split(":"); await Buddy.setOrderStatus(id, st); toast(`Order moved to ${st}`, "good"); if (st === "delivered") confetti(); return go("orders"); }
      const cx = e.target.closest("[data-cancel]");
      if (cx && confirm("Cancel this order? Stock goes back on the shelf and this cannot be undone.")) { await Buddy.setOrderStatus(cx.dataset.cancel, "cancelled"); toast("Order cancelled"); return go("orders"); }
      const pr = e.target.closest("[data-print]"); if (pr) printInvoice(await get("orders", pr.dataset.print));
    };
  }

  /* ---------- analytics ---------- */
  async function analytics(t) {
    const f = S.an;
    view().innerHTML = `<div class="toolbar"><div class="seg" id="atab"><button data-t="sales" class="${f.tab === "sales" ? "on" : ""}">Sales &amp; stock</button><button data-t="visitors" class="${f.tab === "visitors" ? "on" : ""}">Visitors</button></div>
      <select id="rng">${[[7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"], [0, "All time"]].map(([v, n]) => `<option value="${v}" ${v === f.days ? "selected" : ""}>${n}</option>`).join("")}</select></div><div id="aBody"></div>`;
    $("#atab").onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) { f.tab = b.dataset.t; go("analytics"); } };
    $("#rng").onchange = (e) => { f.days = Number(e.target.value); go("analytics"); };
    if (f.tab === "sales") await salesTab(t, f.days); else await visitorsTab(t, f.days);
    if (t === tok) fx($("#aBody"));
  }

  async function salesTab(t, days) {
    const [ps, osAll] = await Promise.all([all("products"), all("orders")]);
    if (t !== tok) return;
    const since = days ? Date.now() - days * 864e5 : 0;
    const os = osAll.filter((o) => o.status !== "cancelled" && new Date(o.date).getTime() >= since);
    const revenue = sum(os, (o) => o.totals.total), units = sum(os, (o) => sum(o.items, (i) => i.qty)), aov = os.length ? revenue / os.length : 0;
    const pById = new Map(ps.map((p) => [p.id, p]));
    let profit = 0, costed = 0;
    const byProd = {}, byCat = {}, byPay = {}, sold = new Set();
    os.forEach((o) => {
      byPay[o.payment] = (byPay[o.payment] || 0) + o.totals.total;
      o.items.forEach((i) => {
        const p = pById.get(i.id); sold.add(i.id);
        byProd[i.name] = (byProd[i.name] || 0) + i.qty;
        const c = p ? p.cat : "other"; byCat[c] = (byCat[c] || 0) + i.price * i.qty;
        if (p && p.cost) { profit += (i.price - p.cost) * i.qty; costed += i.price * i.qty; }
      });
    });
    const n = days ? Math.min(days, 90) : 60, d = lastDays(n);
    const series = d.map((x) => sum(os.filter((o) => dkey(o.date) === x.k), (o) => o.totals.total));
    const top = Object.entries(byProd).sort((a, b) => b[1] - a[1]);
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => [catName(k), v]);
    const pays = Object.entries(byPay).sort((a, b) => b[1] - a[1]);
    const dead = ps.filter((p) => p.stock > 0 && !sold.has(p.id)), deadVal = sum(dead, (p) => p.price * p.stock);
    const bestIdx = series.indexOf(Math.max(...series)), low = ps.filter((p) => p.stock <= LOW);
    const ins = [];
    if (revenue) ins.push(["trend", "linear-gradient(135deg,#12a150,#22d3ee)", "Best day", `${d[bestIdx].label} brought in ${money(series[bestIdx])}.`]);
    if (top[0]) ins.push(["star", "linear-gradient(135deg,#ffc247,#ff7a1a)", "Top component", `${top[0][0]} — ${top[0][1]} sold in this period.`]);
    if (dead.length) ins.push(["alert", "linear-gradient(135deg,#ff3d6e,#7c5cff)", `${dead.length} slow mover${dead.length > 1 ? "s" : ""}`, `${money(deadVal)} of stock sat unsold. Try a quick sale price on ${esc(dead[0].name)}.`]);
    if (low.length) ins.push(["box", "linear-gradient(135deg,#ff7a1a,#e5484d)", "Restock soon", `${low.length} component${low.length > 1 ? "s are" : " is"} at ${LOW} units or fewer.`]);
    if (costed) ins.push(["wallet", "linear-gradient(135deg,#7c5cff,#4f6bff)", "Profit margin", `About ${Math.round((profit / costed) * 100)}% on items where you entered a cost.`]);
    if (!ins.length) ins.push(["bolt", "var(--grad)", "Nothing to analyse yet", "Make a sale or take an order and insights will appear here."]);

    $("#aBody").innerHTML = `
      <div class="stats stagger">
        ${statCard({ label: "Revenue", value: revenue, fmt: "money", icon: "wallet", g: "linear-gradient(135deg,#ffc247,#ff7a1a)" })}
        ${statCard({ label: "Orders", value: os.length, fmt: "int", icon: "orders", g: "linear-gradient(135deg,#ff7a1a,#ff3d6e)" })}
        ${statCard({ label: "Units sold", value: units, fmt: "int", icon: "box", g: "linear-gradient(135deg,#22d3ee,#4f6bff)" })}
        ${statCard({ label: "Avg. order value", value: aov, fmt: "money", icon: "trend", g: "linear-gradient(135deg,#12a150,#22d3ee)" })}
        ${statCard({ label: "Est. profit", value: profit, fmt: "money", icon: "tag", g: "linear-gradient(135deg,#7c5cff,#ff3d6e)" })}
      </div>
      <div class="insights stagger">${ins.map(([ic, g, h, p]) => `<div class="ins" style="--g:${g}"><i>${ico(ic)}</i><div><b>${h}</b><p>${p}</p></div></div>`).join("")}</div>
      <div class="card"><div class="card-h"><h3>Revenue over time</h3><small>${days ? "last " + n + " days" : "last 60 days"}</small></div>${area(series, d.map((x) => x.label))}</div>
      <div class="cols even">
        <div class="card"><div class="card-h"><h3>Revenue by category</h3></div>${donut(cats)}</div>
        <div class="card"><div class="card-h"><h3>Best-selling components</h3><small>units</small></div>${hbars(top, (v) => v + " sold")}</div>
      </div>
      <div class="cols even">
        <div class="card"><div class="card-h"><h3>Payment methods</h3></div>${donut(pays)}</div>
        <div class="card"><div class="card-h"><h3>Slow movers</h3><small>in stock, no sales</small></div>
          ${dead.length ? `<div class="tw"><table class="t"><tr><th>Component</th><th>Stock</th><th>Tied up</th></tr>${dead.slice(0, 6).map((p) => `<tr><td>${esc(p.name)}</td><td>${p.stock}</td><td>${money(p.price * p.stock)}</td></tr>`).join("")}</table></div>` : `<p class="muted">Every component in stock has sold in this period. 🔥</p>`}</div>
      </div>`;
  }

  async function visitorsTab(t, days) {
    const [evAll, ps] = await Promise.all([all("events"), all("products")]);
    if (t !== tok) return;
    const since = days ? Date.now() - days * 864e5 : 0, ev = evAll.filter((e) => e.t >= since);
    const of = (x) => ev.filter((e) => e.type === x);
    const uniq = (l) => new Set(l.map((e) => e.vid)).size;
    const visitors = uniq(ev), sessions = new Set(ev.map((e) => e.sid)).size, views = of("pageview").length;
    const returning = new Set(ev.filter((e) => e.returning).map((e) => e.vid)).size;
    const name = (id) => (ps.find((p) => p.id === id) || { name: "Deleted product #" + id }).name;
    const count = (list, key) => { const m = {}; list.forEach((e) => { const k = key(e); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const d14 = lastDays(14), series = d14.map((d) => new Set(evAll.filter((e) => dkey(e.t) === d.k).map((e) => e.vid)).size), topv = Math.max(1, ...series);
    const funnel = [["Visitors", visitors], ["Viewed a component", uniq(of("product_view"))], ["Added to cart", uniq(of("add_to_cart"))], ["Started checkout", uniq(of("checkout_start"))], ["Placed an order", uniq(of("order"))]];
    const recent = [...ev].sort((a, b) => b.t - a.t).slice(0, 15);
    const label = (e) => ({ pageview: "Visited the shop", product_view: "Viewed " + name(e.pid), add_to_cart: "Added " + name(e.pid) + " to cart", checkout_start: "Started checkout",
      order: "Placed order " + (e.oid || ""), search: "Searched “" + (e.q || "") + "”", category: "Browsed " + catName(e.cat) }[e.type] || e.type);
    $("#aBody").innerHTML = `<p class="sub" style="margin:-4px 0 16px">Counts visits made in <b>this browser</b> only (local database).</p>
      <div class="stats stagger">
        ${statCard({ label: "Unique visitors", value: visitors, fmt: "int", icon: "users", g: "linear-gradient(135deg,#22d3ee,#4f6bff)" })}
        ${statCard({ label: "Sessions", value: sessions, fmt: "int", icon: "clock", g: "linear-gradient(135deg,#7c5cff,#ff3d6e)" })}
        ${statCard({ label: "Page views", value: views, fmt: "int", icon: "dash", g: "linear-gradient(135deg,#ffc247,#ff7a1a)" })}
        ${statCard({ label: "Returning", value: visitors ? (returning / visitors) * 100 : 0, fmt: "pct", icon: "trend", g: "linear-gradient(135deg,#12a150,#22d3ee)" })}
        ${statCard({ label: "Conversion", value: visitors ? (funnel[4][1] / visitors) * 100 : 0, fmt: "pct", icon: "bolt", g: "linear-gradient(135deg,#ff7a1a,#ff3d6e)" })}
      </div>
      <div class="card"><div class="card-h"><h3>Visitors per day</h3><small>last 14 days</small></div>
        <div class="bars-v">${series.map((n, i) => `<div title="${d14[i].k}: ${n}"><i style="height:${Math.max(4, (n / topv) * 100)}%;--i:${i}"></i>${d14[i].label.split(" ")[0]}</div>`).join("")}</div></div>
      <div class="cols even">
        <div class="card"><div class="card-h"><h3>Shopping funnel</h3></div>${hbars(funnel)}</div>
        <div class="card"><div class="card-h"><h3>Devices &amp; sources</h3></div>${hbars(count(of("pageview"), (e) => e.device).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v]))}
          <h3 style="margin:18px 0 6px;font-size:.95rem">Traffic sources</h3>${hbars(count(of("pageview"), (e) => e.ref), (v) => v, "linear-gradient(90deg,#22d3ee,#7c5cff)")}</div>
        <div class="card"><div class="card-h"><h3>Most viewed</h3></div>${hbars(count(of("product_view"), (e) => e.pid).map(([k, v]) => [name(Number(k)), v]))}</div>
        <div class="card"><div class="card-h"><h3>Most added to cart</h3></div>${hbars(count(of("add_to_cart"), (e) => e.pid).map(([k, v]) => [name(Number(k)), v]))}</div>
        <div class="card"><div class="card-h"><h3>Top searches</h3></div>${hbars(count(of("search"), (e) => e.q))}</div>
        <div class="card"><div class="card-h"><h3>Popular categories</h3></div>${hbars(count(of("category"), (e) => e.cat).map(([k, v]) => [catName(k), v]))}</div>
      </div>
      <div class="card"><div class="card-h"><h3>Live activity</h3></div>
        ${recent.length ? `<div class="tw"><table class="t"><tr><th>Time</th><th>Visitor</th><th>Device</th><th>Action</th></tr>${recent.map((e) =>
          `<tr><td>${new Date(e.t).toLocaleString("en-IN")}</td><td><code>${esc(e.vid.slice(-6))}</code>${e.returning ? " ↩" : ""}</td><td>${esc(e.device)}</td><td>${esc(label(e))}</td></tr>`).join("")}</table></div>`
          : `<p class="muted">No activity recorded yet. Open the shop and browse around.</p>`}</div>
      <button class="btn btn-danger btn-sm" id="clrEv">Clear analytics data</button>`;
    $("#clrEv").onclick = async () => { if (confirm("Delete all recorded visitor activity?")) { await Buddy.clear("events"); go("analytics"); } };
  }

  /* ---------- bulk photo import ---------- */
  const norm = (s) => String(s).toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]/g, "");
  async function photos(t) {
    const ps = await all("products");
    if (t !== tok) return;
    const missing = ps.filter((p) => !p.photo);
    view().innerHTML = `<div class="card"><p style="margin-bottom:14px">Select many photos at once. Each file is matched to a component by its <b>file name</b> — use the slug, SKU or name, e.g. <code>esp32-devkit-v1.jpg</code> or <code>BE-MC-0004.jpg</code>.</p>
        <div class="drop" id="drop" style="text-align:center"><p style="margin-bottom:12px"><b>Drop images here</b> or choose files</p><input type="file" id="bulk" accept="image/*" multiple></div>
        <div class="report" id="rep"></div></div>
      <div class="card"><div class="card-h"><h3>Components still without a photo</h3><small>${missing.length}</small></div>
        <div class="tw"><table class="t"><tr><th>Slug (use as file name)</th><th>SKU</th><th>Name</th></tr>
        ${missing.map((p) => `<tr><td><code>${esc(p.slug)}</code></td><td>${esc(p.sku)}</td><td>${esc(p.name)}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">All components have photos. 🎉</td></tr>`}</table></div></div>`;
    const run = async (files) => {
      const list = await all("products"), rep = $("#rep"); rep.innerHTML = ""; let done = 0;
      for (const file of files) {
        const n = norm(file.name);
        let hit = list.find((p) => norm(p.slug) === n || norm(p.sku) === n || norm(p.name) === n);
        if (!hit) hit = list.filter((p) => n.includes(norm(p.slug)) || n.includes(norm(p.sku))).sort((a, b) => b.slug.length - a.slug.length)[0];
        if (!hit) { rep.insertAdjacentHTML("beforeend", `<div class="no">✕ ${esc(file.name)} — no matching component</div>`); continue; }
        try {
          hit.photo = await Buddy.photoFromFile(file); await put("products", hit); done++;
          rep.insertAdjacentHTML("beforeend", `<div class="ok">✔ ${esc(file.name)} → ${esc(hit.name)}</div>`);
        } catch (err) { rep.insertAdjacentHTML("beforeend", `<div class="no">✕ ${esc(file.name)} — ${esc(err.message)}</div>`); }
      }
      toast(`${done} photo${done === 1 ? "" : "s"} saved`, done ? "good" : "err");
      if (done) confetti();
    };
    $("#bulk").onchange = (e) => run(Array.from(e.target.files));
    const drop = $("#drop");
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
    drop.addEventListener("drop", (e) => run(Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"))));
  }

  /* ---------- settings / backup / exports ---------- */
  function settings() {
    const c = cloud();
    view().innerHTML = `<div class="setg stagger">
      ${c ? `<div class="card"><h3>Supabase connected</h3><p class="muted" style="margin:6px 0 12px">Signed in as <b>${esc(Buddy.cloud.email())}</b>. Components, orders and photos are stored online.</p>
        <button class="btn btn-primary" id="seedCloud">Upload starter components</button>
        <p class="muted" style="font-size:.78rem;margin-top:8px">Do this once on a new project. Matching components get their price and stock reset.</p></div>` : ""}
      <div class="card"><h3>Backup</h3><p class="muted" style="margin:6px 0 14px">${c ? "Download a copy of your components and orders." : "Your catalogue and orders live only in this browser. Download a backup regularly."}</p>
        <div class="toolbar"><button class="btn btn-dark" id="exp">${ico("down")} Backup (.json)</button>
        ${c ? "" : `<label class="btn btn-line">Restore backup<input type="file" id="imp" accept="application/json" hidden></label>`}</div></div>
      <div class="card"><h3>Export to spreadsheet</h3><p class="muted" style="margin:6px 0 14px">Open in Excel or Google Sheets.</p>
        <div class="toolbar"><button class="btn btn-line" id="csvP">${ico("down")} Components (.csv)</button><button class="btn btn-line" id="csvO">${ico("down")} Orders (.csv)</button></div></div>
      ${c ? "" : `<div class="card"><h3>Reset demo catalogue</h3><p class="muted" style="margin:6px 0 14px">Restores the starter components. Your uploaded photos and custom components are removed. Orders are kept.</p>
        <button class="btn btn-danger" id="rst">Reset catalogue</button></div>`}</div>`;
    if (c) $("#seedCloud").onclick = async () => {
      const n = (await all("products")).length;
      if (n && !confirm(`Supabase already has ${n} components. Upload anyway? Matching ones get their price and stock reset.`)) return;
      toast(`${await Buddy.cloud.seedCatalogue()} components uploaded`, "good");
    };
    $("#exp").onclick = async () => download(`sparkpin-backup-${dkey(Date.now())}.json`, JSON.stringify({ products: await all("products"), orders: await all("orders"), exported: new Date().toISOString() }), "application/json");
    $("#csvP").onclick = async () => download(`sparkpin-components-${dkey(Date.now())}.csv`, csv([["SKU", "Name", "Brand", "Category", "Price", "MRP", "Cost", "Stock"], ...(await all("products")).map((p) => [p.sku, p.name, p.brand, catName(p.cat), p.price, p.mrp, p.cost || "", p.stock])]));
    $("#csvO").onclick = async () => download(`sparkpin-orders-${dkey(Date.now())}.csv`, csv([["Order", "Date", "Status", "Customer", "Phone", "Payment", "Items", "Total"], ...(await all("orders")).map((o) => [o.id, o.date, o.status, o.customer.name, o.customer.phone, o.payment, o.items.map((i) => `${i.name} x${i.qty}`).join("; "), o.totals.total])]));
    if ($("#imp")) $("#imp").onchange = async (e) => {
      try {
        const d = JSON.parse(await e.target.files[0].text());
        if (!Array.isArray(d.products) || !Array.isArray(d.orders)) throw new Error("Not a Sparkpin backup file");
        if (!confirm("Replace current components and orders with this backup?")) return;
        await Buddy.clear("products"); await Buddy.clear("orders");
        for (const p of d.products) await put("products", p);
        for (const o of d.orders) await put("orders", o);
        toast("Backup restored", "good");
      } catch (err) { toast(err.message, "err"); }
    };
    if ($("#rst")) $("#rst").onclick = async () => { if (confirm("Reset the catalogue to the starter components?")) { await Buddy.resetCatalogue(); toast("Catalogue reset", "good"); } };
  }

  /* ---------- command palette (Ctrl/⌘ + K) ---------- */
  function closePalette() { $$(".pal").forEach((p) => p.remove()); }
  async function openPalette() {
    closePalette(); closeModal();
    const ps = await all("products");
    const acts = [["Add a component", "plus", () => openSheet(), "Action"], ["New counter sale", "sell", () => go("sell"), "Action"],
      ...NAV.map(([id, n, ic]) => ["Go to " + n, ic, () => go(id), "Navigate"])];
    const el = document.createElement("div"); el.className = "pal";
    el.innerHTML = `<div class="pal-box"><input id="pin" placeholder="Search components, or type a command…" autocomplete="off"><div class="pal-l" id="pl"></div>
      <div class="pal-f"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>`;
    document.body.appendChild(el);
    let items = [], sel = 0;
    const draw = (q = "") => {
      q = q.toLowerCase();
      const a = acts.filter((x) => !q || x[0].toLowerCase().includes(q));
      const pr = q ? ps.filter((p) => `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q)).slice(0, 6) : [];
      items = [...a.map((x) => ({ html: `${ico(x[1])}<span>${x[0]}</span><small>${x[3]}</small>`, run: x[2] })),
        ...pr.map((p) => ({ html: `<div class="pimg">${imgHTML(p)}</div><span>${esc(p.name)}</span><small>${money(p.price)} · ${p.stock} left</small>`, run: () => openSheet(p) }))];
      sel = Math.min(sel, Math.max(0, items.length - 1));
      $("#pl").innerHTML = items.length ? items.map((it, i) => `<button class="pi ${i === sel ? "sel" : ""}" data-i="${i}">${it.html}</button>`).join("") : `<p class="muted" style="padding:20px;text-align:center">Nothing found.</p>`;
    };
    const run = (i) => { const it = items[i]; if (!it) return; closePalette(); it.run(); };
    draw();
    const inp = $("#pin"); inp.focus();
    inp.oninput = () => { sel = 0; draw(inp.value); };
    inp.onkeydown = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!items.length) return; sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; draw(inp.value); const s = $(".pi.sel"); s && s.scrollIntoView({ block: "nearest" }); }
      if (e.key === "Enter") run(sel);
    };
    $("#pl").onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) run(Number(b.dataset.i)); };
    el.addEventListener("pointerdown", (e) => { if (e.target === el) closePalette(); });
  }

  boot();
})();
