/* ==========================================================
   sp-brand.js — Sparkpin brand: name, logo, favicon
   Loaded on every page by buddy-db.js (before anything renders).
   The logo is a chip with a spark: "spark" + "pin" (the pins on a chip).
   ========================================================== */

(function () {
  const BRAND = { name: "Sparkpin", tag: "Electronics for makers", email: "hello@sparkpin.example" };
  Buddy.BRAND = BRAND;

  const LOGO =
    '<svg class="sp-logo" viewBox="0 0 48 48" aria-hidden="true">' +
    '<defs><linearGradient id="spg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc247"/><stop offset=".55" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ff3d6e"/></linearGradient></defs>' +
    '<g class="sp-pins" stroke="url(#spg)" stroke-width="3" stroke-linecap="round" fill="none">' +
    '<path d="M17 3.5v6M24 3.5v6M31 3.5v6M17 38.5v6M24 38.5v6M31 38.5v6M3.5 17h6M3.5 24h6M3.5 31h6M38.5 17h6M38.5 24h6M38.5 31h6"/></g>' +
    '<rect x="9" y="9" width="30" height="30" rx="9" fill="url(#spg)"/>' +
    '<path class="sp-bolt" d="M26.8 13.5 15.5 26.2h7.3l-2 8.3 11.7-13.3h-7.4z" fill="#0b1226"/></svg>';

  Buddy.ICONS.logo = LOGO;

  /* wordmark: Spark + pin (accent) with a small tagline */
  Buddy.brandHTML = (opt = {}) =>
    `<span class="brand-mark">${LOGO}</span><span class="brand-word">Spark<em>pin</em>${opt.small === false ? "" : `<small>${BRAND.tag}</small>`}</span>`;

  /* favicon + browser colour */
  const fav = document.createElement("link");
  fav.rel = "icon";
  fav.type = "image/svg+xml";
  fav.href = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc247"/><stop offset=".55" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ff3d6e"/></linearGradient></defs>' +
    '<rect width="48" height="48" rx="12" fill="#0b1226"/>' +
    '<g stroke="url(#g)" stroke-width="3" stroke-linecap="round"><path d="M17 5v5M24 5v5M31 5v5M17 38v5M24 38v5M31 38v5M5 17h5M5 24h5M5 31h5M38 17h5M38 24h5M38 31h5"/></g>' +
    '<rect x="10" y="10" width="28" height="28" rx="8" fill="url(#g)"/>' +
    '<path d="M26.4 14 16 25.8h6.8l-1.9 8L31.7 22h-6.9z" fill="#0b1226"/></svg>');
  document.head.appendChild(fav);

  const tc = document.createElement("meta");
  tc.name = "theme-color";
  tc.content = "#0b1226";
  document.head.appendChild(tc);
})();
