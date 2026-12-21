# 🗄️ Sparkpin backend (Supabase)

Postgres database, Auth and Storage behind the storefront and seller panel.

## Files

| File | Purpose | Run order |
|---|---|---|
| `schema.sql` | Tables, indexes, RLS policies, functions, triggers, photo bucket | 1 |
| `grants.sql` | Table permissions for the `anon` and `authenticated` roles | 2 |
| `counter-sale.sql` | `counter_sale()` for in-store billing | 3 |

## Entity relationships

```mermaid
erDiagram
  AUTH_USERS ||--o| ADMINS : "may be"
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS |o--o{ ORDER_ITEMS : "sold as"
  ADMINS {
    uuid user_id PK, FK
  }
  PRODUCTS {
    bigint id PK
    text sku UK
    text slug UK
    integer price
    integer stock
  }
  ORDERS {
    text id PK
    text status
    text phone
    integer total
  }
  ORDER_ITEMS {
    bigint id PK
    text order_id FK
    bigint product_id FK
    integer qty
    integer price
  }
```

## Tables

### `products`

| Column | Type | Rules |
|---|---|---|
| `id` | bigint | primary key, identity |
| `sku`, `slug` | text | required, unique |
| `name` | text | required |
| `cat` | text | `mcu`, `sensor`, `motor`, `power`, `display`, `wireless`, `tools` |
| `brand` | text | optional |
| `price` | integer | rupees, GST included, ≥ 0 |
| `mrp` | integer | ≥ `price` |
| `stock` | integer | ≥ 0, default 0 |
| `rating` | numeric(2,1) | default 0 |
| `reviews` | integer | default 0 |
| `featured` | boolean | default false |
| `active` | boolean | default true |
| `description` | text | optional |
| `specs` | jsonb | default `{}` |
| `photo_path` | text | path in `product-photos` |
| `created_at`, `updated_at` | timestamptz | default `now()` |

### `orders`

| Column | Type | Rules |
|---|---|---|
| `id` | text | primary key, `BE-YYMMDD-NNNN` (online) or `SP-YYMMDD-NNNN` (counter) |
| `created_at` | timestamptz | default `now()` |
| `status` | text | `new`, `packed`, `shipped`, `delivered`, `cancelled` |
| `name`, `address`, `city`, `state` | text | required |
| `phone` | text | 10-digit Indian mobile |
| `email` | text | optional |
| `pin` | text | 6 digits |
| `payment` | text | required |
| `subtotal`, `shipping`, `gst`, `total` | integer | rupees |

### `order_items`

| Column | Type | Rules |
|---|---|---|
| `id` | bigint | primary key, identity |
| `order_id` | text | → `orders.id`, cascade delete |
| `product_id` | bigint | → `products.id`, set null on delete |
| `sku`, `name` | text | copied at time of sale |
| `qty` | integer | > 0 |
| `price` | integer | unit price at time of sale |

### `admins`

| Column | Type | Rules |
|---|---|---|
| `user_id` | uuid | primary key → `auth.users.id`, cascade delete |

**Indexes:** `products(cat)` where active, `orders(created_at desc)`, `order_items(order_id)`.

## Functions and triggers

| Name | Who can call | What it does |
|---|---|---|
| `is_admin()` | used by policies | true if the logged-in user is in `admins` |
| `place_order(p_customer, p_items, p_payment)` | anyone | prices from database, max 50 per line, reduces stock, returns order ID |
| `track_order(p_id, p_phone)` | anyone | one order, only if ID and phone match |
| `counter_sale(p_items, p_payment, p_name, p_phone, p_discount)` | admins | in-store bill, marked delivered |
| `products_touch` (trigger) | automatic | sets `updated_at` |
| `orders_restock` (trigger) | automatic | returns stock when an order is cancelled |

Online shipping is ₹79, free from ₹999. GST (18%) is included in the total.

## Row Level Security

| Resource | Shopper | Admin |
|---|---|---|
| `products` | read active | full access |
| `orders` | via functions only | read, update |
| `order_items` | via functions only | read |
| `admins` | none | read |
| `product-photos` bucket | view | upload, update, delete |

## API examples

```bash
# List products
curl "$SUPABASE_URL/rest/v1/products?select=name,price,stock" \
  -H "apikey: $SUPABASE_KEY"

# Track an order
curl -X POST "$SUPABASE_URL/rest/v1/rpc/track_order" \
  -H "apikey: $SUPABASE_KEY" -H "Content-Type: application/json" \
  -d '{"p_id":"BE-261218-1234","p_phone":"9876543210"}'
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `permission denied for table products` | run `grants.sql` |
| Login works but not as admin | add your user UUID to `admins` |
| Counter sale says an extra step is needed | run `counter-sale.sql` |
