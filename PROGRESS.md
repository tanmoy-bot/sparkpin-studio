# Sparkpin Studio (seller panel) — progress

Done earlier (before this session): storefront rebrand to **Sparkpin** (js/sp-brand.js logo/name/favicon), storefront theme + motion (css/sp-theme.css, js/sp-fx.js).

Done this session:
- admin.html: now loads Inter/Sora, sp-theme.css and new css/sp-admin.css
- css/sp-admin.css: floating glass sidebar, rounded cards, animated stat cards (tilt + sparkline), SVG charts, slide-over editor, counter-sale screen, order stepper, command palette, aurora login
- js/buddy-admin.js: full rewrite (syntax checked with node --check)
  - Command center (greeting, KPIs, 14-day revenue chart, category donut, low-stock restock buttons, best sellers)
  - Components: cards/table, filters, sort, stock stepper, star = best seller, slide-over add/edit with live preview, quick sale-price chips, optional cost (local mode only)
  - Sell at counter (POS): search, category chips, bill, discount ₹/%, Cash/UPI/Card, receipt + invoice
  - Orders: status chips, search, stepper new>packed>shipped>delivered, cancel returns stock
  - Analytics: Sales & stock (insights, profit, slow movers) + Visitors
  - Photo import, Settings (backup, CSV export), Ctrl+K command palette
- supabase/counter-sale.sql: admin-only counter_sale() RPC (needed only if Supabase is on)
- js/buddy-cloud.js: added Buddy.cloud.counterSale()

Not yet tested in a browser. Next: open admin.html, check console, try add component + counter sale + order flow.
