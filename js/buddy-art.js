/* ==========================================================
   buddy-art.js — product image pipeline
   1. uploaded photo (stored in the local database)
   2. images/<slug>.jpg | .png | .webp
   3. clean per-category illustration (only if no photo exists)
   Also provides Buddy.photoFromFile() used by the admin panel.
   ========================================================== */

(function () {
  const frame = (inner) =>
    `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="g-pcb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c8a5a"/><stop offset="1" stop-color="#0f5f3d"/></linearGradient>
        <linearGradient id="g-pcb2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2456c9"/><stop offset="1" stop-color="#173a8a"/></linearGradient>
        <linearGradient id="g-met" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf3"/><stop offset="1" stop-color="#a9b4c4"/></linearGradient>
        <linearGradient id="g-blk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4252"/><stop offset="1" stop-color="#1b212c"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="176" rx="64" ry="7" fill="#0b1f3a" opacity=".1"/>
      ${inner}
    </svg>`;

  const pins = (x, y, n, gap, horiz = true) =>
    Array.from({ length: n }, (_, i) =>
      horiz ? `<rect x="${x + i * gap}" y="${y}" width="5" height="9" rx="1" fill="#d4af37"/>`
            : `<rect x="${x}" y="${y + i * gap}" width="9" height="5" rx="1" fill="#d4af37"/>`).join("");

  const ART = {
    mcu: frame(`
      <rect x="28" y="52" width="144" height="96" rx="6" fill="url(#g-pcb)"/>
      <rect x="14" y="68" width="34" height="38" rx="3" fill="url(#g-met)"/>
      <rect x="62" y="74" width="46" height="46" rx="3" fill="url(#g-blk)"/>
      <circle cx="70" cy="82" r="2.5" fill="#8b95a6"/>
      <rect x="120" y="70" width="30" height="22" rx="2" fill="#0b1f3a"/>
      <rect x="124" y="100" width="22" height="22" rx="2" fill="#c9ced8"/>
      ${pins(36, 43, 12, 11)}${pins(36, 148, 12, 11)}
      <circle cx="158" cy="128" r="3" fill="#ff7a1a"/><circle cx="158" cy="116" r="3" fill="#4ade80"/>`),
    sensor: frame(`
      <rect x="38" y="46" width="124" height="108" rx="6" fill="url(#g-pcb2)"/>
      <circle cx="78" cy="88" r="28" fill="url(#g-met)"/><circle cx="78" cy="88" r="20" fill="url(#g-blk)"/><circle cx="78" cy="88" r="9" fill="#5b6577"/>
      <circle cx="132" cy="88" r="28" fill="url(#g-met)"/><circle cx="132" cy="88" r="20" fill="url(#g-blk)"/><circle cx="132" cy="88" r="9" fill="#5b6577"/>
      <rect x="62" y="124" width="22" height="14" rx="2" fill="#0b1f3a"/>
      ${pins(70, 154, 4, 14)}`),
    motor: frame(`
      <rect x="44" y="64" width="86" height="72" rx="10" fill="url(#g-met)"/>
      <rect x="30" y="70" width="22" height="60" rx="4" fill="#ff7a1a"/>
      <rect x="130" y="82" width="38" height="36" rx="3" fill="url(#g-blk)"/>
      <rect x="168" y="95" width="18" height="10" rx="2" fill="#c9ced8"/>
      <rect x="62" y="76" width="50" height="9" rx="2" fill="#8b95a6" opacity=".5"/>
      <path d="M44 100h-20" stroke="#d93a3a" stroke-width="3"/><path d="M44 108h-20" stroke="#16202e" stroke-width="3"/>`),
    power: frame(`
      <rect x="62" y="36" width="76" height="132" rx="10" fill="#1b4b8a"/>
      <rect x="62" y="36" width="76" height="26" rx="10" fill="#c9ced8"/>
      <rect x="86" y="26" width="28" height="12" rx="3" fill="#a9b4c4"/>
      <rect x="62" y="84" width="76" height="52" fill="#f4f6fa"/>
      <path d="M104 92l-14 22h11l-5 18 16-24h-11z" fill="#ff7a1a"/>
      <rect x="62" y="150" width="76" height="6" fill="#0b1f3a" opacity=".35"/>`),
    display: frame(`
      <rect x="28" y="52" width="144" height="96" rx="8" fill="url(#g-blk)"/>
      <rect x="40" y="64" width="120" height="72" rx="3" fill="#06121f"/>
      <rect x="50" y="76" width="64" height="7" rx="2" fill="#7dd3fc"/>
      <rect x="50" y="90" width="92" height="7" rx="2" fill="#7dd3fc" opacity=".75"/>
      <rect x="50" y="104" width="48" height="7" rx="2" fill="#7dd3fc" opacity=".55"/>
      <rect x="50" y="118" width="76" height="7" rx="2" fill="#7dd3fc" opacity=".4"/>
      ${pins(72, 150, 4, 14)}`),
    wireless: frame(`
      <rect x="44" y="60" width="112" height="82" rx="6" fill="url(#g-pcb2)"/>
      <path d="M58 72h22v12H66v12h22" fill="none" stroke="#d4af37" stroke-width="3"/>
      <rect x="96" y="78" width="40" height="40" rx="3" fill="url(#g-met)"/>
      <rect x="104" y="86" width="24" height="24" rx="2" fill="url(#g-blk)"/>
      ${pins(60, 142, 8, 11)}
      <path d="M150 52a22 22 0 0 1 22 22M150 40a34 34 0 0 1 34 34" fill="none" stroke="#ff7a1a" stroke-width="3" stroke-linecap="round"/>`),
    tools: frame(`
      <rect x="56" y="26" width="88" height="146" rx="12" fill="#ff7a1a"/>
      <rect x="66" y="38" width="68" height="40" rx="4" fill="#cfe8c5"/>
      <rect x="74" y="48" width="52" height="8" rx="2" fill="#16202e" opacity=".75"/>
      <circle cx="100" cy="116" r="24" fill="url(#g-blk)"/><circle cx="100" cy="116" r="6" fill="#ff7a1a"/>
      <path d="M100 116V96" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <circle cx="78" cy="158" r="5" fill="#16202e"/><circle cx="100" cy="158" r="5" fill="#d93a3a"/><circle cx="122" cy="158" r="5" fill="#16202e"/>`),
  };

  Buddy.art = (cat) => ART[cat] || ART.mcu;

  /* image tag: uploaded photo → images/<slug>.jpg → .png → .webp → illustration */
  Buddy.imgHTML = (p) => {
    const src = p.photo || `images/${p.slug}.jpg`;
    return `<img src="${Buddy.esc(src)}" alt="${Buddy.esc(p.name)}" loading="lazy" data-slug="${Buddy.esc(p.slug)}" data-cat="${Buddy.esc(p.cat)}" data-try="0" onerror="Buddy.imgFail(this)">`;
  };

  Buddy.imgFail = (img) => {
    const exts = ["png", "webp"];
    const n = Number(img.dataset.try);
    if (!img.src.startsWith("data:") && n < exts.length) {
      img.dataset.try = n + 1;
      img.src = `images/${img.dataset.slug}.${exts[n]}`;
      return;
    }
    const ph = document.createElement("div");
    ph.className = "ph art";
    ph.innerHTML = Buddy.art(img.dataset.cat);
    img.replaceWith(ph);
  };

  /* resize an image file to a compact JPEG data URL */
  Buddy.photoFromFile = (file, max = 800) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = () => reject(new Error("Could not read file"));
      r.onload = () => {
        const im = new Image();
        im.onerror = () => reject(new Error("Not a valid image"));
        im.onload = () => {
          const s = Math.min(1, max / Math.max(im.width, im.height));
          const c = document.createElement("canvas");
          c.width = Math.round(im.width * s);
          c.height = Math.round(im.height * s);
          const x = c.getContext("2d");
          x.fillStyle = "#fff";
          x.fillRect(0, 0, c.width, c.height);
          x.drawImage(im, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.86));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
})();
