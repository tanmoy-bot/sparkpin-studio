<div align="center">

# ⚡ Sparkpin

**An electronics storefront and seller panel for makers, backed by Supabase.**

[![Live demo](https://img.shields.io/badge/Live_demo-open-ff6b35?style=for-the-badge)](https://tanmoy-bot.github.io/sparkpin-studio/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?logo=supabase&logoColor=white)

</div>

---

## ✨ Features

### 🛒 Storefront
- Catalogue of boards, sensors, motors, power, display, wireless parts and tools
- Search, category / brand / price / stock filters and sorting
- Cart and checkout (cash or UPI on delivery)
- Order tracking with order ID and phone number

### 🧑‍💼 Seller panel (`admin.html`)
- Dashboard with KPIs, revenue chart, category split and low-stock alerts
- Add, edit and restock products, with photo upload
- Counter sale (point of sale) with discounts and invoice
- Order pipeline: new → packed → shipped → delivered
- Analytics, CSV export and `Ctrl+K` command palette

## 🔌 Connected to a backend

Sparkpin is a static front end connected to **Supabase** (Postgres, Auth and Storage) through its REST API, using plain `fetch()` with no SDK.

```mermaid
flowchart LR
  A[Shopper<br/>index.html] -->|read products,<br/>place / track order| S[(Supabase<br/>Postgres)]
  B[Seller<br/>admin.html] -->|login| Au[Supabase Auth]
  B -->|manage products<br/>and orders| S
  B -->|upload photos| St[Supabase Storage]
```

## 🗃️ Database

```mermaid
erDiagram
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS |o--o{ ORDER_ITEMS : "sold as"
```

| Table | Holds |
|---|---|
| `products` | SKU, name, category, price, MRP, stock, specs, photo |
| `orders` | customer details, status, payment, totals |
| `order_items` | products, quantities and prices per order |
| `admins` | users allowed into the seller panel |

📖 **[Full schema, functions, security rules and API examples](supabase/README.md)**

**Security lives in the database**
- Row Level Security: shoppers can read active products but not the orders table
- `place_order()` takes prices from the database and reduces stock in one transaction
- `track_order()` returns an order only when ID and phone both match
- Admin actions require a login listed in the `admins` table

The key in `js/buddy-config.js` is a *publishable* key, meant for front-end use. Never commit a `service_role` / secret key.

## 🚀 Run locally

```bash
git clone https://github.com/tanmoy-bot/sparkpin-studio.git
cd sparkpin-studio
python -m http.server 8000
```
Open <http://localhost:8000>.

## 🗄️ Use your own Supabase project

1. In the SQL Editor, run `supabase/schema.sql`, then `supabase/grants.sql`, then `supabase/counter-sale.sql`.
2. Create a user under **Authentication → Users**, then run:
   ```sql
   insert into public.admins (user_id) values ('<your-user-uuid>');
   ```
3. Put your project URL and publishable key in `js/buddy-config.js`.

Set `USE_SUPABASE: false` to run on the in-browser database (IndexedDB) instead.

## 📁 Structure

| Path | Contents |
|---|---|
| `index.html`, `store.html` | Storefront pages |
| `admin.html` | Seller panel |
| `js/` | App logic and data layer (`buddy-cloud.js`) |
| `css/` | Theme and styles |
| `supabase/` | Database schema, functions and backend docs |

## 👤 Author

**Tanmoy Kanoo** · [@tanmoy-bot](https://github.com/tanmoy-bot)
