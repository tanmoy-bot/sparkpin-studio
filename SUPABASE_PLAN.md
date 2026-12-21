# Buddy Electronics — Supabase plan

Goal: move the shop from browser-only storage (IndexedDB) to a real shared
database, so orders from customers reach **you**, stock is shared by everyone,
and product photos live online. Done in small steps; the site keeps working
at every step.

## Why move

| Today (IndexedDB) | With Supabase |
|---|---|
| Orders stay in the customer's own browser — you never see them | Orders land in one database you read in the admin panel |
| Stock and products differ per visitor | One shared catalogue and stock count |
| Photos imported in admin live only in your browser | Photos stored in Supabase Storage, served to everyone |
| Admin panel has no real login | Supabase Auth login, enforced by database rules |

## Architecture

```
Browser (index.html, js/*.js)
   │  supabase-js (anon key — safe to expose, protected by RLS)
   ▼
Supabase
 ├─ Postgres: products, orders, order_items, admins   (supabase/schema.sql)
 ├─ RPC place_order()   → server computes prices, checks + reduces stock
 ├─ RPC track_order()   → order ID + phone → one order, nothing else
 ├─ Auth: email/password for admins only
 └─ Storage: public bucket "product-photos"
```

Key design decisions
- **Shoppers never read the orders table.** They create orders only through
  `place_order()` and look them up only through `track_order()` (needs order
  ID + the phone number used at checkout).
- **Prices are never trusted from the browser.** `place_order()` re-reads
  prices from `products` and reduces stock in the same transaction, so two
  people cannot buy the last unit.
- **Admins are rows in `admins`.** Row-level security checks `is_admin()`,
  so hiding the admin page is not the only protection.
- Free shipping ≥ ₹999, ₹79 fee, GST 18 % included — same rules as `buddy-shop.js`.

## Step-by-step

### 1. Create the project (10 min)
1. supabase.com → New project (region: Mumbai / ap-south-1 for Indian customers).
2. Save the database password somewhere safe.
3. Settings → API: copy the **Project URL** and the **anon public key**.
   Never put the `service_role` key in any file in this folder.

### 2. Create the tables (5 min)
SQL Editor → paste all of `supabase/schema.sql` → Run.

### 3. Create your admin login (5 min)
1. Authentication → Users → Add user (your email + a strong password).
2. SQL Editor:
   ```sql
   insert into public.admins (user_id) values ('<that user's uuid>');
   ```
3. Authentication → Providers: leave only Email enabled, and turn **off**
   "Allow new users to sign up" so nobody else can create accounts.

### 4. Load the catalogue (15 min)
Export the 25-ish products from `js/buddy-seed.js` into the `products`
table (Table Editor → Insert → Import CSV, or a one-off script). Map
`desc → description`, `photo → photo_path`.

### 5. Photos (real product pictures)
1. Storage → bucket `product-photos` (created by the schema, public read).
2. Upload one image per product named `<slug>.jpg` (names are listed in
   `images/README.txt`). Square, white background, ≤ 200 KB, ~800 px.
3. Set `photo_path` to the file name. Public URL pattern:
   `https://<project>.supabase.co/storage/v1/object/public/product-photos/<slug>.jpg`

   Photo sources that are safe to use: pictures you shoot yourself, or
   images your supplier / the manufacturer explicitly allows you to use.
   Do not copy pictures from other shops or search results.

### 6. Connect the front end (1–2 days of work)
Add a thin data layer and keep the existing UI code:
- `js/buddy-config.js` — `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `USE_SUPABASE = false`
- `js/buddy-supabase.js` — same function names as `buddy-db.js`:
  `all('products')`, `createOrder()`, `setOrderStatus()`, plus
  `trackOrder()` and admin `signIn()`.
- Load `supabase-js` (pinned version) before `buddy-db.js`; when
  `USE_SUPABASE` is false everything keeps using IndexedDB, so you can
  switch back instantly.
- `placeOrder()` → `supabase.rpc('place_order', {p_customer, p_items, p_payment})`
- Tracking → `supabase.rpc('track_order', {p_id, p_phone})`
- `admin.html` → email/password sign-in, then read/update `orders`,
  upload photos to Storage, edit `products`.

### 7. Test checklist before going live
- [ ] Logged-out visitor can see products but `select * from orders` returns nothing
- [ ] Ordering the last unit twice (two tabs) — the second one fails cleanly
- [ ] Changing a price in the browser console does not change the charged total
- [ ] Non-admin account cannot update products or upload photos
- [ ] Cancelling an order in admin returns stock
- [ ] Order tracking fails with a wrong phone number

### 8. Later (optional)
- Online payment: Razorpay checkout + a Supabase Edge Function to verify the
  payment signature before marking the order paid.
- Email/WhatsApp order alerts: database webhook → Edge Function.
- Customer accounts and order history (Supabase Auth).
- Basic anti-spam on `place_order` (rate limit by Edge Function or Turnstile captcha).

## Cost
The **Free plan** (500 MB database, 1 GB storage, 5 GB egress/month) is plenty
to launch. Note that free projects pause after a week of inactivity — fine for
testing, but move to **Pro (~US$25/month)** once real customers order, because
it removes pausing and adds daily backups. Check supabase.com/pricing for
current numbers.

## What I need from you to build step 6
- Do you want to keep Cash/UPI on delivery only, or add Razorpay?
- Should customers be able to create accounts, or stay guest checkout?
- Your Supabase Project URL and anon key (only after step 1; never the service_role key).
