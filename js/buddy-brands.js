/* ==========================================================
   buddy-brands.js — logos
   • Buddy Electronics logo mark (Buddy.ICONS.logo, favicon)
   • Brand badges for every manufacturer (Buddy.brandBadge)
   Official brand logos: drop images/brands/<brand-slug>.svg (or .png)
   and pass {logo:true} — they replace the lettermark automatically.
   ========================================================== */

(function () {
  const COLORS = {
    "Arduino": "#00979d", "Raspberry Pi": "#c51a4a", "Espressif": "#e7352c", "Benewake": "#1f6feb",
    "Hanwei": "#64748b", "Aosong": "#0d9488", "DFRobot": "#1d4ed8", "InvenSense": "#1f2937",
    "Generic": "#475569", "STMicro": "#03234b", "Tower Pro": "#b45309", "StepperOnline": "#0f766e",
    "Samsung": "#1428a0", "Texas Instruments": "#cc0000", "Solomon Systech": "#0369a1",
    "Hitachi": "#e60012", "Nordic": "#00a9ce", "Mastech": "#ea580c", "Quick": "#7c3aed",
  };

  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const initials = (n) => {
    const w = String(n).trim().split(/\s+/);
    return (w.length > 1 ? w[0][0] + w[1][0] : n.slice(0, 2)).toUpperCase();
  };

  Buddy.brandSlug = slug;
  Buddy.brandColor = (n) => COLORS[n] || "#475569";

  /* badge: lettermark in the brand colour + name (optional real logo file) */
  Buddy.brandBadge = (name, opt = {}) => {
    const e = Buddy.esc;
    const img = opt.logo
      ? `<img src="images/brands/${slug(name)}.svg" alt="" onerror="this.onerror=null;this.src='images/brands/${slug(name)}.png';this.onerror=function(){this.remove()}">`
      : "";
    return `<span class="bbadge ${opt.big ? "lg" : ""}" style="--bc:${Buddy.brandColor(name)}">${img}<i>${e(initials(name))}</i><b>${e(name)}</b></span>`;
  };

  /* Buddy Electronics mark — chip outline with a B */
  Buddy.ICONS.logoOld =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="5.5" y="5.5" width="13" height="13" rx="2.5"/>' +
    '<path d="M9 2.5v3M15 2.5v3M9 18.5v3M15 18.5v3M2.5 9h3M2.5 15h3M18.5 9h3M18.5 15h3"/>' +
    '<path d="M10 8.6h2.5a1.7 1.7 0 0 1 0 3.4H10zM10 12h2.9a1.7 1.7 0 0 1 0 3.4H10zM10 8.6v6.8" stroke-width="1.5"/></svg>';

  /* favicon on every page */
  const fav = document.createElement("link");
  fav.rel = "icon";
  fav.type = "image/svg+xml";
  fav.href = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0b1f3a"/>' +
    '<g transform="translate(4 4) scale(1)" fill="none" stroke="#ff7a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="5.5" y="5.5" width="13" height="13" rx="2.5" transform="scale(1)"/><path d="M9 2.5v3M15 2.5v3M9 18.5v3M15 18.5v3M2.5 9h3M2.5 15h3M18.5 9h3M18.5 15h3"/>' +
    '<path d="M10 8.6h2.5a1.7 1.7 0 0 1 0 3.4H10zM10 12h2.9a1.7 1.7 0 0 1 0 3.4H10zM10 8.6v6.8" stroke-width="1.5"/></g></svg>');
  /* favicon and logo now come from sp-brand.js */
})();
