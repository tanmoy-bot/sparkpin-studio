-- ============================================================
-- Sparkpin — counter sales (admin only)
-- Run once in: Supabase dashboard -> SQL Editor -> New query
-- (after schema.sql). Lets the seller panel's "Sell at counter"
-- screen record an in-person sale: stock is reduced in the same
-- transaction, no shipping fee, optional discount, status = delivered.
-- ============================================================

create or replace function public.counter_sale(
  p_items    jsonb,              -- [{id, qty}, ...]
  p_payment  text,               -- 'Counter · Cash' | 'Counter · UPI' | 'Counter · Card'
  p_name     text default null,
  p_phone    text default null,  -- optional, must be a 10-digit Indian mobile
  p_discount integer default 0   -- rupees off the bill
) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_id text;
  v_subtotal integer := 0;
  v_discount integer;
  v_total integer;
  v_gst integer;
  it record;
  prod public.products%rowtype;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if jsonb_array_length(p_items) = 0 then raise exception 'Bill is empty'; end if;
  if p_payment not in ('Counter · Cash','Counter · UPI','Counter · Card') then raise exception 'Invalid payment method'; end if;
  if p_phone is not null and p_phone <> '' and p_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Invalid phone number'; end if;

  for it in
    select (e->>'id')::bigint as id, (e->>'qty')::int as qty
    from jsonb_array_elements(p_items) e order by 1
  loop
    if it.qty < 1 or it.qty > 500 then raise exception 'Invalid quantity'; end if;
    select * into prod from public.products where id = it.id for update;
    if not found then raise exception 'Product % not found', it.id; end if;
    if prod.stock < it.qty then raise exception 'Only % of % left', prod.stock, prod.name; end if;
    v_subtotal := v_subtotal + prod.price * it.qty;
  end loop;

  v_discount := least(greatest(coalesce(p_discount, 0), 0), v_subtotal);
  v_total := v_subtotal - v_discount;
  v_gst := round(v_total * 18.0 / 118);
  v_id := 'SP-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-' || lpad((floor(random()*9000)+1000)::text, 4, '0');

  insert into public.orders (id, status, name, phone, email, address, city, pin, state, payment, subtotal, shipping, gst, total)
  values (v_id, 'delivered', coalesce(nullif(trim(p_name), ''), 'Walk-in customer'),
          coalesce(nullif(trim(p_phone), ''), '9000000000'), null,
          'In-store sale', 'Counter', '781001', 'Assam', p_payment, v_subtotal, 0, v_gst, v_total);

  for it in
    select (e->>'id')::bigint as id, (e->>'qty')::int as qty from jsonb_array_elements(p_items) e
  loop
    select * into prod from public.products where id = it.id;
    insert into public.order_items (order_id, product_id, sku, name, qty, price)
    values (v_id, prod.id, prod.sku, prod.name, it.qty, prod.price);
    update public.products set stock = stock - it.qty where id = prod.id;
  end loop;

  return v_id;
end $$;

revoke all on function public.counter_sale(jsonb, text, text, text, integer) from public, anon;
grant execute on function public.counter_sale(jsonb, text, text, text, integer) to authenticated;
