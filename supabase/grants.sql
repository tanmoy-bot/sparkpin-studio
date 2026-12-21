-- ============================================================
-- grants.sql — table permissions for the shop
-- Run once in: Supabase dashboard -> SQL Editor -> New query
--
-- Newer Supabase projects do NOT give the API roles access to
-- tables you create yourself. Without these grants the shop gets
-- "permission denied for table products" and the admin can't save.
-- Row-level security in schema.sql still decides who sees what.
-- ============================================================

grant usage on schema public to anon, authenticated;

-- shoppers (not logged in): read the catalogue only
grant select on public.products to anon, authenticated;

-- admin (logged in): the policies in schema.sql restrict this to admins
grant insert, update, delete on public.products to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select on public.admins to authenticated;

-- products.id is an identity column
grant usage, select on all sequences in schema public to authenticated;
