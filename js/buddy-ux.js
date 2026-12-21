/* ==========================================================
   buddy-ux.js — smooth scrolling and motion for every page
   • inertial (lerp) wheel scrolling, native on touch / reduced motion
   • scroll progress bar, header shrink, back-to-top
   • reveal-on-scroll, brand strip, deep links (?q=, #cart, #track)
   ========================================================== */

(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = document.querySelector(".header");

  /* ---------- progress bar + back to top ---------- */
  const bar = document.createElement("div"); bar.id = "scrollbar"; document.body.appendChild(bar);
  const top = document.createElement("button");
  top.id = "toTop"; top.type = "button"; top.setAttribute("aria-label", "Back to top"); top.textContent = "↑";
  top.onclick = () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  document.body.appendChild(top);

  let ticking = false;
  function paint() {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    top.classList.toggle("show", scrollY > 600);
    if (header) header.classList.toggle("scrolled", scrollY > 8);
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  paint();

  /* ---------- inertial wheel scrolling ---------- */
  if (!reduce) {
    let target = scrollY, current = scrollY, raf = 0;
    const ease = 0.115;
    const maxScroll = () => document.documentElement.scrollHeight - innerHeight;

    const inScrollable = (el) => {
      for (; el && el !== document.body; el = el.parentElement) {
        const s = getComputedStyle(el);
        if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
        if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
      }
      return false;
    };

    function step() {
      current += (target - current) * ease;
      if (Math.abs(target - current) < 0.4) { current = target; scrollTo({ top: current, behavior: "instant" }); raf = 0; return; }
      scrollTo({ top: current, behavior: "instant" });
      raf = requestAnimationFrame(step);
    }

    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented || document.body.classList.contains("lock") || inScrollable(e.target)) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1;
      if (!raf) current = target = scrollY;
      target = Math.max(0, Math.min(maxScroll(), target + e.deltaY * unit));
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: false });

    /* keep in sync when the user drags the scrollbar, uses keys, or anchors jump */
    addEventListener("scroll", () => { if (!raf) target = current = scrollY; }, { passive: true });
    addEventListener("resize", () => { target = Math.min(target, maxScroll()); });
  }

  /* ---------- reveal on scroll ---------- */
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((list) => {
      list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(".sec, .trust .wrap, .page > section, .guide, .footer .fgrid").forEach((el) => {
      el.classList.add("reveal"); io.observe(el);
    });
  }

  /* ---------- helpers that need the database ---------- */
  const when = (test, fn, tries = 60) => { if (test()) fn(); else if (tries) setTimeout(() => when(test, fn, tries - 1), 120); };
  const ready = () => typeof Buddy !== "undefined" && Buddy.all;

  /* brand strip (home) */
  const strip = document.getElementById("brandRow");
  if (strip) when(ready, async () => {
    await Buddy.init();
    const ps = await Buddy.all("products");
    const counts = {};
    ps.forEach((p) => { counts[p.brand] = (counts[p.brand] || 0) + 1; });
    strip.innerHTML = Object.entries(counts).filter(([b]) => b !== "Generic").sort((a, b) => b[1] - a[1]).slice(0, 8).map(([b, n]) =>
      `<a class="brandtile" href="index.html?q=${encodeURIComponent(b)}" style="--bc:${Buddy.brandColor(b)}">${Buddy.brandBadge(b, { big: true, logo: true })}<small>${n} product${n > 1 ? "s" : ""}</small></a>`).join("");
  });

  /* deep links on the shop: ?q=term, #cart, #track */
  if (document.getElementById("grid")) {
    when(() => document.querySelector("#grid .pc"), () => {
      const q = new URLSearchParams(location.search).get("q");
      if (q) {
        const input = document.getElementById("q");
        input.value = q; input.dispatchEvent(new Event("input", { bubbles: true }));
        document.getElementById("suggest").classList.remove("open");
        setTimeout(() => document.getElementById("shop").scrollIntoView({ behavior: "smooth" }), 200);
      }
      if (location.hash === "#cart") document.getElementById("openCart").click();
      if (location.hash === "#track") document.getElementById("openTrack").click();
    });
  }
})();
