-- 易兑 MVP database schema. Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.merchants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,50}$'),
  product_name text not null,
  baidu_url text not null,
  baidu_code text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  order_no text not null,
  wechat_id text not null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(site_id, order_no)
);
create index if not exists orders_site_order_idx on public.orders(site_id, order_no);

alter table public.admins enable row level security;
alter table public.merchants enable row level security;
alter table public.sites enable row level security;
alter table public.orders enable row level security;

create policy "admins can read own admin row" on public.admins for select
  using (user_id = auth.uid());
create policy "admins manage merchants" on public.merchants for all
  using (exists(select 1 from public.admins a where a.user_id=auth.uid()))
  with check (exists(select 1 from public.admins a where a.user_id=auth.uid()));
create policy "admins manage sites" on public.sites for all
  using (exists(select 1 from public.admins a where a.user_id=auth.uid()))
  with check (exists(select 1 from public.admins a where a.user_id=auth.uid()));
create policy "admins manage orders" on public.orders for all
  using (exists(select 1 from public.admins a where a.user_id=auth.uid()))
  with check (exists(select 1 from public.admins a where a.user_id=auth.uid()));

-- Atomic redemption: one database transaction claims an order once.
create or replace function public.redeem_order(p_slug text, p_order_no text, p_wechat_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_site sites%rowtype;
  v_order orders%rowtype;
begin
  select * into v_site from sites where slug = lower(trim(p_slug)) and active = true;
  if not found then return jsonb_build_object('ok', false, 'message', '兑换链接不存在或已暂停。'); end if;

  select * into v_order from orders
    where site_id = v_site.id
      and order_no = trim(p_order_no)
      and lower(wechat_id) = lower(trim(p_wechat_id))
    for update;

  if not found then return jsonb_build_object('ok', false, 'message', '订单编号或微信号不匹配，请检查后重试。'); end if;
  if v_order.redeemed_at is not null then
    return jsonb_build_object('ok', false, 'message', '该订单已经兑换，不能重复兑换。');
  end if;

  update orders set redeemed_at = now() where id = v_order.id;
  return jsonb_build_object('ok', true, 'baidu_url', v_site.baidu_url, 'baidu_code', v_site.baidu_code);
end;
$$;

revoke all on function public.redeem_order(text,text,text) from public, anon, authenticated;
grant execute on function public.redeem_order(text,text,text) to service_role;
