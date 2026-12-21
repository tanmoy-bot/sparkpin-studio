/* ==========================================================
   buddy-layout.js — shared header, navigation and footer
   for every inner page. Set <body data-page="about"> to highlight it.
   ========================================================== */

const BuddyLayout = (() => {
  const LINKS = [
    ["shop", "Shop", "index.html"], ["brands", "Brands", "brands.html"], ["guides", "Maker guides", "guides.html"],
    ["about", "About", "about.html"], ["shipping", "Shipping & returns", "shipping-returns.html"],
    ["faq", "FAQ", "faq.html"], ["contact", "Contact", "contact.html"],
  ];
  const page = document.body.dataset.page || "";

  function cartCount() {
    try { return (JSON.parse(localStorage.getItem("buddy.cart.v1")) || []).reduce((s, l) => s + l.qty, 0); } catch (e) { return 0; }
  }
  function refreshCart() {
    const el = document.getElementById("cartCount"); if (!el) return;
    const n = cartCount(); el.textContent = n; el.style.display = n ? "grid" : "none";
  }

  const I = Buddy.ICONS;
  document.getElementById("appHeader").innerHTML = `
    <div class="topbar"><div class="wrap"><span>Free shipping on orders above ₹999 · Genuine parts · GST invoice</span>
      <span><a href="index.html#track">Track your order</a></span></div></div>
    <header class="header"><div class="wrap">
      <a href="index.html" class="brand" aria-label="Sparkpin home">${Buddy.brandHTML()}</a>
      <form class="search" action="index.html" method="get" role="search">
        <input id="q" name="q" type="search" placeholder="Search by name, SKU or brand — e.g. ESP32, lidar, L298N" autocomplete="off" aria-label="Search products">
        <button type="submit">Search</button></form>
      <div class="head-actions">
        <a class="hbtn" href="index.html#track">${I.box}<span>Orders</span></a>
        <a class="hbtn" href="index.html#cart" aria-label="Open cart">${I.cart}<span>Cart</span><span class="count" id="cartCount" style="display:none">0</span></a>
      </div></div></header>
    <nav class="nav" aria-label="Main"><div class="wrap">${LINKS.map(([id, n, href]) => `<a href="${href}" class="${id === page ? "on" : ""}">${n}</a>`).join("")}</div></nav>`;

  document.getElementById("appFooter").innerHTML = `
    <footer class="footer"><div class="wrap">
      <div class="fgrid">
        <div><div class="brand" style="color:#fff">${Buddy.brandHTML({ small: false })}</div>
          <p style="margin-top:12px;max-width:34ch">Genuine electronic components for first-time learners and working engineers. Tested, GST-invoiced, shipped fast.</p></div>
        <div><h4>Shop</h4><a href="index.html#shop">All components</a><a href="brands.html">Brands</a><a href="index.html#featured">Best sellers</a><a href="index.html#track">Track order</a></div>
        <div><h4>Learn &amp; support</h4><a href="guides.html">Maker guides</a><a href="shipping-returns.html">Shipping &amp; returns</a><a href="faq.html">FAQ</a><a href="about.html">About us</a></div>
        <div><h4>Contact</h4><a href="contact.html">Send a message</a><p>hello@sparkpin.example</p><p>Mon – Sat, 10 am – 6 pm</p></div>
      </div>
      <div class="fbot"><span>© ${new Date().getFullYear()} Sparkpin. All rights reserved.</span><span class="pay">Prices include GST · Cash on delivery · UPI on delivery</span></div>
    </div></footer>`;

  refreshCart();
  addEventListener("storage", refreshCart);
  return { refreshCart };
})();
