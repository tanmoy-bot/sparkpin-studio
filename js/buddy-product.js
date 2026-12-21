/* ==========================================================
   buddy-product.js — full product detail page (product.html?id=…)
   ========================================================== */

(async function ProductPage() {
  const { all, get, money, esc, off, imgHTML, toast, CATEGORIES } = Buddy;
  const root = document.getElementById("pp");
  const CART_KEY = "buddy.cart.v1";

  await Buddy.init();
  const id = Number(new URLSearchParams(location.search).get("id"));
  const p = await get("products", id);

  if (!p) {
    root.innerHTML = `<div class="empty"><h2>Product not found</h2><p>It may have been removed.</p><p style="margin-top:14px"><a class="btn btn-primary" href="index.html#shop">Back to the shop</a></p></div>`;
    return;
  }

  const cat = (CATEGORIES.find((c) => c.id === p.cat) || {}).name || p.cat;
  const d = off(p);
  document.title = `${p.name} — Sparkpin`;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.content = `${p.name}: ${p.desc}`.slice(0, 155);
  try { BuddyStats.log("product_view", { pid: p.id }); } catch (e) { /* ignore */ }

  const related = (await all("products")).filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  const stars = (r, n) => `<span class="stars">${"★".repeat(Math.round(r))}${"☆".repeat(5 - Math.round(r))}<small>${r ? r.toFixed(1) + " (" + n.toLocaleString("en-IN") + ")" : "No reviews yet"}</small></span>`;
  const stock = p.stock <= 0 ? `<div class="stock none">Out of stock</div>` : p.stock <= 10 ? `<div class="stock low">Only ${p.stock} left</div>` : `<div class="stock ok">In stock</div>`;

  root.innerHTML = `
    <div class="crumbs" style="color:var(--muted);margin-bottom:18px"><a href="index.html">Home</a> / <a href="index.html?q=${encodeURIComponent(cat)}">${esc(cat)}</a> / ${esc(p.name)}</div>
    <div class="pp">
      <div class="pimg">${imgHTML(p)}</div>
      <div>
        <a href="brands.html">${Buddy.brandBadge(p.brand, { logo: true })}</a>
        <h1>${esc(p.name)}</h1>
        ${stars(p.rating || 0, p.reviews || 0)}
        <div class="sku" style="margin-top:4px">SKU: ${esc(p.sku)}</div>
        <div class="price" style="padding-top:14px"><b>${money(p.price)}</b><s>${money(p.mrp)}</s>${d ? `<i>${d}% off</i>` : ""}</div>
        <div class="muted" style="font-size:.78rem">Inclusive of all taxes · GST invoice provided</div>
        <p style="margin:16px 0">${esc(p.desc)}</p>
        ${stock}
        <div class="pp-actions">
          <div class="qty"><button id="m" aria-label="Decrease">−</button><span id="n">1</span><button id="pl" aria-label="Increase">+</button></div>
          <button class="btn btn-primary" id="add" ${p.stock <= 0 ? "disabled" : ""}>Add to cart</button>
          <button class="btn btn-dark" id="buy" ${p.stock <= 0 ? "disabled" : ""}>Buy now</button>
        </div>
        <div class="perks">
          <div><b>48-hour dispatch</b>Packed and shipped fast</div><div><b>10-day replacement</b>If it arrives faulty</div>
          <div><b>Genuine parts</b>Authorised sources</div><div><b>Help with wiring</b>Ask us anything</div>
        </div>
        <h3 style="margin:26px 0 8px">Specifications</h3>
        <table class="specs">${Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
      </div>
    </div>
    ${related.length ? `<section style="margin-top:50px"><h2>Related products</h2><div class="grid">${related.map((r) => `
      <a class="pc" href="product.html?id=${r.id}"><div class="pimg">${imgHTML(r)}</div>
        <div class="cat-name">${Buddy.brandBadge(r.brand)}</div><h3>${esc(r.name)}</h3>
        <div class="price"><b>${money(r.price)}</b><s>${money(r.mrp)}</s></div></a>`).join("")}</div></section>` : ""}`;

  let q = 1;
  const $ = (s) => document.getElementById(s);
  $("m").onclick = () => { q = Math.max(1, q - 1); $("n").textContent = q; };
  $("pl").onclick = () => { q = Math.min(Math.min(20, p.stock), q + 1); $("n").textContent = q; };

  function addToCart() {
    let cart = []; try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { /* ignore */ }
    const line = cart.find((l) => l.id === p.id);
    const next = (line ? line.qty : 0) + q;
    if (next > p.stock) { toast(`Only ${p.stock} in stock`, "err"); return false; }
    if (next > 20) { toast("Maximum 20 per item", "err"); return false; }
    if (line) line.qty = next; else cart.push({ id: p.id, qty: q });
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { /* ignore */ }
    BuddyLayout.refreshCart();
    try { BuddyStats.log("add_to_cart", { pid: p.id }); } catch (e) { /* ignore */ }
    return true;
  }
  $("add").onclick = () => { if (addToCart()) toast(`Added: ${p.name}`, "good"); };
  $("buy").onclick = () => { if (addToCart()) location.href = "index.html#cart"; };
})();
