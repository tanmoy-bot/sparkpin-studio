/* ==========================================================
   app.js — boot sequence, event wiring, hero slider, countdown
   Depends on: data.js, store.js, ui.js, checkout.js
   ========================================================== */

(function App() {
  /* ---------- hero slider ---------- */
  const Hero = (() => {
    let index = 0;
    let timer = null;

    function build() {
      const hero = $("#hero");
      hero.innerHTML = HERO_SLIDES.map((s, i) => `
        <div class="slide ${i === 0 ? "active" : ""}" style="background:${s.grad}" data-slide="${i}">
          <div>
            <span class="eyebrow">${s.eyebrow}</span>
            <h1>${s.title}</h1>
            <p>${s.text}</p>
            <div class="cta-row">
              <button class="btn btn-light" data-hero-cat="${s.cat}">${s.cta} →</button>
              <button class="btn" style="background:rgba(255,255,255,.18);color:#fff" data-hero-deals>See deals</button>
            </div>
          </div>
          <div class="hero-art" aria-hidden="true">${s.emoji}</div>
        </div>`).join("") + `
        <button class="hero-arrow prev" aria-label="Previous slide">‹</button>
        <button class="hero-arrow next" aria-label="Next slide">›</button>
        <div class="hero-dots">
          ${HERO_SLIDES.map((_, i) => `<button class="${i === 0 ? "active" : ""}" data-dot="${i}" aria-label="Go to slide ${i + 1}"></button>`).join("")}
        </div>
        ${[0, 1, 2, 3, 4].map((i) =>
          `<span class="bubble" style="width:${70 + i * 40}px;height:${70 + i * 40}px;left:${8 + i * 19}%;top:${(i * 23) % 70}%;animation-delay:${i * -3}s"></span>`
        ).join("")}`;
    }

    function show(i) {
      index = (i + HERO_SLIDES.length) % HERO_SLIDES.length;
      $$(".slide", $("#hero")).forEach((el, n) => el.classList.toggle("active", n === index));
      $$("[data-dot]", $("#hero")).forEach((el, n) => el.classList.toggle("active", n === index));
    }

    function start() {
      stop();
      timer = setInterval(() => show(index + 1), 6000);
    }

    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
    }

    function init() {
      build();
      const hero = $("#hero");
      hero.addEventListener("click", (e) => {
        if (e.target.closest(".prev")) show(index - 1);
        else if (e.target.closest(".next")) show(index + 1);
        else if (e.target.closest("[data-dot]")) show(Number(e.target.closest("[data-dot]").dataset.dot));
        else if (e.target.closest("[data-hero-cat]")) {
          Filters.setOnlyCategory(e.target.closest("[data-hero-cat]").dataset.heroCat);
        } else if (e.target.closest("[data-hero-deals]")) {
          $("#deals").scrollIntoView({ behavior: "smooth" });
        }
      });
      hero.addEventListener("mouseenter", stop);
      hero.addEventListener("mouseleave", start);
      start();
    }

    return { init };
  })();

  /* ---------- flash-sale countdown (ends at local midnight) ---------- */
  const Countdown = (() => {
    function tick() {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      let diff = Math.max(0, Math.floor((end - now) / 1000));
      const h = Math.floor(diff / 3600);
      diff -= h * 3600;
      const m = Math.floor(diff / 60);
      const s = diff - m * 60;
      const pad = (n) => String(n).padStart(2, "0");
      $("#cdH").textContent = pad(h);
      $("#cdM").textContent = pad(m);
      $("#cdS").textContent = pad(s);
    }
    function init() {
      tick();
      setInterval(tick, 1000);
    }
    return { init };
  })();

  /* ---------- filters, sorting, search ---------- */
  const Filters = (() => {
    let searchTimer = null;

    function refresh(scroll = false) {
      Store.state.page = 1;
      UI.renderGrid();
      UI.renderChips();
      UI.renderCategories();
      syncSidebar();
      if (scroll) $("#shop").scrollIntoView({ behavior: "smooth" });
    }

    function syncSidebar() {
      const f = Store.state.filters;
      $("#priceRange").value = f.maxPrice;
      $("#priceLabel").textContent = Store.money(f.maxPrice);
      $("#inStock").checked = f.inStock;
      $("#onlyDeals").checked = f.onlyDeals;
      $$('input[name="rating"]').forEach((r) => { r.checked = Number(r.value) === f.minRating; });
      $("#sortSelect").value = Store.state.sort;
      if (document.activeElement !== $("#searchInput")) $("#searchInput").value = f.query;
    }

    function toggleCat(id, only = false) {
      const cats = Store.state.filters.cats;
      if (only) Store.state.filters.cats = [id];
      else if (cats.includes(id)) Store.state.filters.cats = cats.filter((c) => c !== id);
      else cats.push(id);
      refresh(true);
    }

    function setOnlyCategory(id) {
      toggleCat(id, true);
    }

    function removeChip(key) {
      const f = Store.state.filters;
      if (key === "query") f.query = "";
      else if (key.startsWith("cat:")) f.cats = f.cats.filter((c) => c !== key.slice(4));
      else if (key === "price") f.maxPrice = 10000;
      else if (key === "rating") f.minRating = 0;
      else if (key === "stock") f.inStock = false;
      else if (key === "deals") f.onlyDeals = false;
      refresh();
    }

    function init() {
      const f = Store.state.filters;

      $("#filterCats").addEventListener("change", (e) => {
        if (e.target.matches("input[type=checkbox]")) toggleCat(e.target.value);
      });

      $("#priceRange").addEventListener("input", (e) => {
        f.maxPrice = Number(e.target.value);
        $("#priceLabel").textContent = Store.money(f.maxPrice);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => refresh(), 120);
      });

      $$('input[name="rating"]').forEach((r) => r.addEventListener("change", () => {
        f.minRating = Number(r.value);
        refresh();
      }));

      $("#inStock").addEventListener("change", (e) => { f.inStock = e.target.checked; refresh(); });
      $("#onlyDeals").addEventListener("change", (e) => { f.onlyDeals = e.target.checked; refresh(); });
      $("#resetFilters").addEventListener("click", () => { Store.resetFilters(); refresh(); });
      $("#sortSelect").addEventListener("change", (e) => { Store.state.sort = e.target.value; refresh(); });
      $("#viewGrid").addEventListener("click", () => { Store.state.view = "grid"; UI.renderGrid(); });
      $("#viewList").addEventListener("click", () => { Store.state.view = "list"; UI.renderGrid(); });
      $("#chips").addEventListener("click", (e) => {
        const b = e.target.closest("[data-chip]");
        if (b) removeChip(b.dataset.chip);
      });
      $("#loadMoreBtn").addEventListener("click", () => {
        Store.state.page += 1;
        UI.renderGrid();
      });

      /* search box */
      const input = $("#searchInput");
      input.addEventListener("input", () => {
        UI.renderSuggestions(input.value);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          f.query = input.value;
          refresh();
        }, 220);
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          f.query = input.value;
          $("#suggest").classList.remove("open");
          refresh(true);
        }
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".search")) $("#suggest").classList.remove("open");
      });
    }

    return { init, refresh, setOnlyCategory, toggleCat };
  })();

  /* ---------- global click delegation ---------- */
  function handleClick(e) {
    const t = e.target;

    const wish = t.closest("[data-wish]");
    if (wish) {
      e.stopPropagation();
      const on = Store.toggleWish(wish.dataset.wish);
      UI.toast(on ? "Saved to wishlist" : "Removed from wishlist", "info", on ? "💜" : "💔");
      return;
    }

    const add = t.closest("[data-add]");
    if (add) {
      const res = Store.addToCart(add.dataset.add);
      if (res.ok) UI.toast(`Added ${res.product.name}`, "success", "🛒");
      else UI.toast(res.reason, "error", "⚠️");
      return;
    }

    const open = t.closest("[data-open]");
    if (open) {
      const id = open.dataset.open;
      $("#suggest").classList.remove("open");
      Store.pushRecent(id);
      UI.renderProductModal(id);
      return;
    }

    const cat = t.closest("[data-cat]");
    if (cat) { Filters.toggleCat(cat.dataset.cat); return; }

    const inc = t.closest("[data-inc]");
    if (inc) {
      const id = Number(inc.dataset.inc);
      const line = Store.state.cart.find((l) => l.id === id);
      const res = Store.addToCart(id, 1);
      if (!res.ok) UI.toast(res.reason, "error", "⚠️");
      return;
    }

    const dec = t.closest("[data-dec]");
    if (dec) {
      const id = Number(dec.dataset.dec);
      const line = Store.state.cart.find((l) => l.id === id);
      if (line) Store.setQty(id, line.qty - 1);
      return;
    }

    const rm = t.closest("[data-rm]");
    if (rm) { Store.removeFromCart(rm.dataset.rm); return; }

    if (t.closest("#couponApply")) {
      const res = Store.applyCoupon($("#couponInput").value);
      UI.toast(res.ok ? `Coupon applied: ${res.label}` : res.reason, res.ok ? "success" : "error", res.ok ? "🎟️" : "⚠️");
      return;
    }
    if (t.closest("#couponRemove")) { Store.removeCoupon(); UI.toast("Coupon removed"); return; }
    if (t.closest("#checkoutBtn")) { Checkout.open(); return; }
    if (t.closest("#emptyReset")) { Store.resetFilters(); Filters.refresh(); return; }

    const co = t.closest("[data-co]");
    if (co) { Checkout.handleClick(co.dataset.co); return; }

    if (t.closest("[data-close]")) { UI.closeModals(); UI.closeDrawer(); return; }
  }

  /* ---------- keep heart icons in sync without re-rendering ---------- */
  function updateHearts() {
    $$("[data-wish]").forEach((b) => {
      const on = Store.isWished(b.dataset.wish);
      b.classList.toggle("on", on);
      if (b.classList.contains("wish") || b.classList.contains("icon-btn")) b.textContent = on ? "♥" : "♡";
    });
  }

  /* ---------- theme ---------- */
  function applyTheme() {
    document.documentElement.dataset.theme = Store.state.theme;
    $("#themeBtn").textContent = Store.state.theme === "dark" ? "☀️" : "🌙";
  }

  /* ---------- newsletter ---------- */
  function initNewsletter() {
    $("#nlForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("#nlEmail").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        UI.toast("Please enter a valid email", "error", "⚠️");
        return;
      }
      Store.state.newsletter = true;
      Store.emit("newsletter");
      $("#nlEmail").value = "";
      UI.toast("You're subscribed. Use SAVE10 for 10% off!", "success", "💌");
    });
  }

  /* ---------- store → UI reactions ---------- */
  function subscribeToStore() {
    Store.subscribe((topic) => {
      switch (topic) {
        case "cart":
          UI.renderBadges();
          UI.renderCart();
          break;
        case "wishlist":
          UI.renderBadges();
          UI.renderWishlist();
          updateHearts();
          break;
        case "recent":
          UI.renderRecent();
          break;
        case "order":
          UI.renderBadges();
          UI.renderCart();
          UI.renderGrid();
          break;
        case "theme":
          applyTheme();
          break;
        default:
          break;
      }
    });
  }

  /* ---------- keyboard shortcuts ---------- */
  function initKeys() {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        UI.closeModals();
        UI.closeDrawer();
        $("#suggest").classList.remove("open");
      }
      const typing = /input|textarea|select/i.test(document.activeElement.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        $("#searchInput").focus();
      }
    });
  }

  /* ---------- scroll helpers ---------- */
  function initScroll() {
    const top = $("#toTop");
    addEventListener("scroll", () => top.classList.toggle("show", scrollY > 700), { passive: true });
    top.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  }

  /* ---------- boot ---------- */
  function boot() {
    const hadSaved = (() => { try { return !!localStorage.getItem("voltcart.v1"); } catch (e) { return false; } })();
    Store.load();
    if (!hadSaved && matchMedia("(prefers-color-scheme: dark)").matches) Store.state.theme = "dark";
    applyTheme();

    Hero.init();
    Countdown.init();
    Filters.init();
    initNewsletter();
    initKeys();
    initScroll();
    subscribeToStore();

    $("#cartBtn").addEventListener("click", () => { UI.renderCart(); UI.openDrawer("cartDrawer"); });
    $("#wishBtn").addEventListener("click", () => { UI.renderWishlist(); UI.openDrawer("wishDrawer"); });
    $("#themeBtn").addEventListener("click", () => Store.setTheme(Store.state.theme === "dark" ? "light" : "dark"));
    $("#overlay").addEventListener("click", UI.closeDrawer);
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.id === "couponInput") $("#couponApply")?.click();
    });

    /* first paint: skeleton cards, then the real grid */
    $("#grid").innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton"></div>').join("");
    UI.renderCategories();
    UI.renderDeals();
    UI.renderBadges();
    UI.renderCart();
    UI.renderWishlist();
    UI.renderRecent();
    UI.observeReveals();
    setTimeout(() => { UI.renderGrid(); UI.renderChips(); }, 500);

    $("#year").textContent = new Date().getFullYear();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
