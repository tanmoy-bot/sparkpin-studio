/* ==========================================================
   sp-fx.js — Sparkpin storefront motion
   scroll reveal · 3D card tilt + spotlight · hero particle network
   count-up numbers · button ripple · fly-to-cart · order confetti
   progress bar · cursor glow · back-to-top · "/" focuses search
   Loaded automatically by buddy-db.js. Skipped on the admin page.
   ========================================================== */

(function () {
  if (/admin/i.test(location.pathname)) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(hover: none)").matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- loader ---------- */
  const pre = document.createElement("div");
  pre.className = "sp-pre";
  pre.innerHTML = Buddy.ICONS.logo;
  document.body.appendChild(pre);
  const hidePre = () => { pre.classList.add("done"); setTimeout(() => pre.remove(), 800); };
  if (document.readyState === "complete") setTimeout(hidePre, 250);
  else addEventListener("load", () => setTimeout(hidePre, 250));
  setTimeout(hidePre, 2200);

  /* ---------- progress bar, header shrink, back-to-top ---------- */
  const bar = document.createElement("div");
  bar.className = "sp-progress";
  document.body.appendChild(bar);
  const top = document.createElement("button");
  top.className = "sp-top";
  top.setAttribute("aria-label", "Back to top");
  top.textContent = "↑";
  top.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
  document.body.appendChild(top);

  let tick = false;
  const onScroll = () => {
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => {
      const h = document.documentElement;
      const max = h.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      const hd = $(".header");
      if (hd) hd.classList.toggle("scrolled", scrollY > 30);
      top.classList.toggle("show", scrollY > 700);
      tick = false;
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- cursor glow ---------- */
  if (!touch && !reduce) {
    const g = document.createElement("div");
    g.className = "sp-glow";
    document.body.appendChild(g);
    addEventListener("pointermove", (e) => {
      g.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      g.classList.add("on");
    }, { passive: true });
    document.addEventListener("pointerleave", () => g.classList.remove("on"));
  }

  /* ---------- scroll reveal (also for items rendered later) ---------- */
  const REVEAL = ".sec-head, .cat, .pc, .trust .wrap > div, .fgrid > div, .card, .gcard, .bcard, .info-card, details, h1, .eyebrow";
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((list) => {
      list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    const seen = new WeakSet();
    const scan = (root) => {
      const found = root.matches && root.matches(REVEAL) ? [root, ...root.querySelectorAll(REVEAL)] : root.querySelectorAll ? [...root.querySelectorAll(REVEAL)] : [];
      found.forEach((el, i) => {
        if (seen.has(el) || el.closest(".hero-cards, .modal, .drawer, .hero")) return;
        seen.add(el);
        el.classList.add("sp-rv");
        el.style.setProperty("--d", (i % 8) * 0.06 + "s");
        io.observe(el);
      });
    };
    scan(document.body);
    new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n))))
      .observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- 3D tilt + spotlight on product cards ---------- */
  if (!touch && !reduce) {
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest && e.target.closest(".pc");
      if (!c) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--ry", ((x - 0.5) * 9).toFixed(2) + "deg");
      c.style.setProperty("--rx", ((0.5 - y) * 9).toFixed(2) + "deg");
      c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    }, { passive: true });
    document.addEventListener("pointerout", (e) => {
      const c = e.target.closest && e.target.closest(".pc");
      if (c && !c.contains(e.relatedTarget)) { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); }
    });
  }

  /* ---------- button ripple ---------- */
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest && e.target.closest(".btn");
    if (!b || reduce) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
    const d = document.createElement("span");
    d.className = "sp-ripple";
    d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(d);
    setTimeout(() => d.remove(), 650);
  });

  /* ---------- count-up numbers ---------- */
  function countUp(el) {
    const raw = el.textContent.trim();
    const m = raw.match(/^(\D*)([\d,]+)(.*)$/);
    if (!m || el.dataset.cu === raw) return;
    el.dataset.cu = raw;
    const end = Number(m[2].replace(/,/g, ""));
    if (!end || reduce) return;
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const k = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 4);
      el.textContent = m[1] + Math.round(end * e).toLocaleString("en-IN") + m[3];
      if (k < 1) requestAnimationFrame(step); else el.dataset.cu = el.textContent;
    };
    requestAnimationFrame(step);
  }
  document.querySelectorAll(".hero-stats b").forEach((b) => {
    countUp(b);
    new MutationObserver(() => { if (b.dataset.cu !== b.textContent.trim()) countUp(b); }).observe(b, { childList: true, characterData: true, subtree: true });
  });

  /* ---------- hero particle network ---------- */
  const hero = $(".hero");
  if (hero && !reduce) {
    const cv = document.createElement("canvas");
    cv.className = "sp-canvas";
    hero.prepend(cv);
    const cx = cv.getContext("2d");
    let W, H, pts = [], mouse = { x: -999, y: -999 }, run = true;
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.width = hero.clientWidth * dpr; H = cv.height = hero.clientHeight * dpr; cv.dataset.dpr = dpr;
      const n = Math.round(Math.min(90, hero.clientWidth / 16));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35 * dpr, vy: (Math.random() - .5) * .35 * dpr, o: Math.random() > .75 }));
    };
    size();
    addEventListener("resize", size);
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect(), d = Number(cv.dataset.dpr) || 1;
      mouse.x = (e.clientX - r.left) * d; mouse.y = (e.clientY - r.top) * d;
    });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
    new IntersectionObserver((l) => { run = l[0].isIntersecting; if (run) loop(); }).observe(hero);
    const LINK = 150 * (devicePixelRatio > 1 ? 1.6 : 1);
    function loop() {
      if (!run) return;
      cx.clearRect(0, 0, W, H);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        if (dm < LINK * 1.4) { p.x += (mouse.x - p.x) * 0.012; p.y += (mouse.y - p.y) * 0.012; }
        cx.beginPath(); cx.arc(p.x, p.y, p.o ? 2.6 : 1.6, 0, 6.283);
        cx.fillStyle = p.o ? "rgba(255,150,60,.95)" : "rgba(160,200,255,.6)"; cx.fill();
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            cx.strokeStyle = `rgba(${a.o || b.o ? "255,140,50" : "140,180,255"},${(1 - d / LINK) * 0.4})`;
            cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
          }
        }
      }
      requestAnimationFrame(loop);
    }
    loop();
  }

  /* ---------- cart badge bump + fly-to-cart ---------- */
  const badge = $("#cartCount");
  if (badge) {
    let last = badge.textContent;
    new MutationObserver(() => {
      if (badge.textContent !== last) { last = badge.textContent; badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump"); }
    }).observe(badge, { childList: true, characterData: true, subtree: true });
  }
  document.addEventListener("click", (e) => {
    if (reduce) return;
    const btn = e.target.closest && e.target.closest("[data-add], #pdAdd");
    if (!btn || btn.disabled) return;
    const scope = btn.closest(".pc") || $("#pBody");
    const img = scope && scope.querySelector(".pimg img");
    const cart = $("#openCart") || $('a[aria-label="Open cart"]');
    if (!img || !cart) return;
    const a = img.getBoundingClientRect(), b = cart.getBoundingClientRect();
    const f = document.createElement("img");
    f.src = img.src; f.className = "sp-fly";
    f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
    document.body.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      f.style.left = b.left + b.width / 2 - 20 + "px"; f.style.top = b.top + b.height / 2 - 20 + "px";
      f.style.width = f.style.height = "40px"; f.style.opacity = ".2"; f.style.transform = "rotate(300deg)";
    }));
    setTimeout(() => f.remove(), 850);
  });

  /* ---------- confetti when an order is placed ---------- */
  function confetti() {
    const c = document.createElement("canvas");
    c.className = "sp-confetti";
    c.width = innerWidth; c.height = innerHeight;
    document.body.appendChild(c);
    const x = c.getContext("2d"), cols = ["#ffc247", "#ff7a1a", "#ff3d6e", "#22d3ee", "#12a150", "#ffffff"];
    const ps = Array.from({ length: 150 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.55, vx: (Math.random() - .5) * 18, vy: -Math.random() * 18 - 5, s: Math.random() * 8 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[(Math.random() * cols.length) | 0] }));
    const t0 = performance.now();
    (function f(t) {
      x.clearRect(0, 0, c.width, c.height);
      ps.forEach((p) => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (t - t0 < 3200) requestAnimationFrame(f); else c.remove();
    })(t0);
  }
  if (!reduce) new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) {
      if (n.nodeType === 1 && (n.matches(".ok-box") || n.querySelector(".ok-box"))) { confetti(); return; }
    }
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- "/" focuses the search box ---------- */
  addEventListener("keydown", (e) => {
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      const q = $("#q"); if (q) { e.preventDefault(); q.focus(); }
    }
  });
})();
