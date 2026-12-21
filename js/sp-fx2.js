/* ==========================================================
   sp-fx2.js — extra storefront motion
   headline word reveal + rotating hero word · magnetic buttons
   hero scroll parallax · drifting colour orbs · page fade between pages
   Loaded automatically by buddy-db.js (with css/sp-fx2.css).
   Skipped on the admin page and when the visitor prefers reduced motion.
   ========================================================== */

(function () {
  if (/admin/i.test(location.pathname)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const touch = matchMedia("(hover: none)").matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* load the stylesheet only when motion is allowed */
  const css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "css/sp-fx2.css";
  document.head.appendChild(css);
  function start() {
    /* ---------- drifting orbs ---------- */
    if (!touch) ["o1", "o2", "o3"].forEach((c) => {
      const o = document.createElement("div");
      o.className = "sx-orb " + c;
      document.body.appendChild(o);
    });

    /* ---------- hero headline: split into words ---------- */
    const h1 = $(".hero h1");
    if (h1 && !h1.dataset.sx) {
      h1.dataset.sx = "1";
      let i = 0, em = null;
      const walk = (node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((t) => {
              if (!t) return;
              if (/^\s+$/.test(t) || /^[.,!?;:]+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
              const s = document.createElement("span");
              s.className = "sx-w"; s.style.setProperty("--wi", i++); s.style.opacity = "0"; s.textContent = t;
              frag.appendChild(s);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) {
            if (n.tagName === "EM") { n.classList.add("sx-w"); n.style.setProperty("--wi", i++); n.style.opacity = "0"; em = n; }
            else walk(n);
          }
        });
      };
      walk(h1);
      /* words start hidden (inline) so there is no flash; the CSS animation reveals them */
      const unhide = () => h1.querySelectorAll(".sx-w").forEach((w) => { w.style.opacity = ""; });
      h1.addEventListener("animationend", (e) => { if (e.animationName === "sx-word") e.target.style.opacity = ""; });
      css.onerror = unhide;
      setTimeout(unhide, 5000);

      /* the highlighted word cycles: build → robot → drone … */
      if (em) {
        const words = [em.textContent.trim(), "robot", "drone", "gadget", "prototype"];
        let k = 0;
        setTimeout(() => {
          setInterval(() => {
            if (document.hidden) return;
            em.classList.add("sx-out");
            setTimeout(() => {
              k = (k + 1) % words.length;
              em.textContent = words[k];
              em.classList.remove("sx-out");
            }, 380);
          }, 3200);
        }, 3000);
      }
    }

    /* ---------- magnetic buttons ---------- */
    if (!touch) {
      const MAG = ".hero-cta .btn, .head-actions .hbtn, .btn-primary";
      document.addEventListener("pointermove", (e) => {
        const b = e.target.closest && e.target.closest(MAG);
        if (!b || b.disabled) return;
        b.classList.add("sx-mag");
        const r = b.getBoundingClientRect();
        b.style.setProperty("--mgx", ((e.clientX - r.left - r.width / 2) * 0.2).toFixed(1) + "px");
        b.style.setProperty("--mgy", ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + "px");
      }, { passive: true });
      document.addEventListener("pointerout", (e) => {
        const b = e.target.closest && e.target.closest(".sx-mag");
        if (b && !b.contains(e.relatedTarget)) { b.style.setProperty("--mgx", "0px"); b.style.setProperty("--mgy", "0px"); }
      });
    }

    /* ---------- hero parallax ---------- */
    const hc = $(".hero-cards"), hero = $(".hero");
    if (hc && hero && !touch) {
      let tick = false;
      addEventListener("scroll", () => {
        if (tick) return;
        tick = true;
        requestAnimationFrame(() => {
          const y = scrollY;
          if (y < hero.offsetHeight + 200) hc.style.setProperty("--par", (y * 0.12).toFixed(1) + "px");
          tick = false;
        });
      }, { passive: true });
    }

    /* ---------- page fade when moving between pages ---------- */
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      if (a.target && a.target !== "_self") return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      let u; try { u = new URL(a.href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault();
      document.body.classList.add("sx-leave");
      setTimeout(() => { location.href = a.href; }, 200);
    });
    addEventListener("pageshow", (e) => { if (e.persisted) document.body.classList.remove("sx-leave"); });
  }

  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
})();
