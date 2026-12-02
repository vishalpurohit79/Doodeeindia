-- ============================================================
-- DooDee India — Complete Supabase PostgreSQL & Storage Schema
-- Run this script in your Supabase SQL Editor (safe to re-run)
-- ============================================================

-- 0. HELPER TRIGGER FOR AUTOMATIC updated_at TIMESTAMPS
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. CATEGORIES TABLE
create table if not exists public.categories (
  id text primary key,
  slug text unique not null,
  label text not null,
  color text not null default '#C8281E',
  sort_order integer not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 2. PRODUCTS TABLE (packaging specs + multi-photo jsonb gallery)
create table if not exists public.products (
  id text primary key,
  name text not null,
  slug text unique not null,
  category text not null references public.categories(id) on update cascade,
  description text not null default '',
  full_description text not null default '',
  weight text not null default '',
  outer_type text not null default '',
  qty_in_box text not null default '',
  qty_in_carton text not null default '',
  price numeric null check (price is null or price >= 0),
  price_mode text not null default 'fixed' check (price_mode in ('fixed', 'on_request')),
  badge text not null default '',
  tin_color text not null default 'linear-gradient(165deg,#FFB800,#F46B16 55%,#C8281E)',
  tin_size text not null default 'small' check (tin_size in ('small', 'large')),
  image_url text not null default '',
  images jsonb not null default '[]'::jsonb,
  variants jsonb not null default '[]'::jsonb,
  image_alt text not null default '',
  ingredients text not null default '',
  storage_instructions text not null default '',
  sku text not null default '',
  sort_order integer not null default 1,
  active boolean not null default true,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe migrations if products table already existed
alter table public.products add column if not exists outer_type text not null default '';
alter table public.products add column if not exists qty_in_box text not null default '';
alter table public.products add column if not exists qty_in_carton text not null default '';
alter table public.products add column if not exists images jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists variants jsonb not null default '[]'::jsonb;

create index if not exists idx_products_category on public.products(category);
create index if not exists idx_products_active_sort on public.products(active, sort_order);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 3. FAQS TABLE (manageable in Admin Panel)
create table if not exists public.faqs (
  id text primary key,
  question text not null,
  answer text not null,
  featured boolean not null default false,
  sort_order integer not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_faqs_updated_at on public.faqs;
create trigger trg_faqs_updated_at
  before update on public.faqs
  for each row execute function public.set_updated_at();

-- 4. SITE SETTINGS TABLE (singleton 'default' row for live contact/brand config)
create table if not exists public.site_settings (
  id text primary key default 'default',
  brand_name text not null default 'DooDee India',
  sub_brand text not null default 'Pure Hing Co.',
  copyright_text text not null default '© 2026 DooDee India. All rights reserved.',
  tagline_primary text not null default 'Pure asafoetida, straight from the root.',
  tagline_kicker text not null default 'Ek chutki hing, asli swaad',
  tagline_footer text not null default 'Honest asafoetida and daily puja essentials — sourced with care, packed with pride, delivered all over India.',
  phone_display text not null default '+91 90587 31729',
  whatsapp_number text not null default '919058731729',
  business_hours text not null default 'Monday – Saturday, 10:00 AM – 7:00 PM IST',
  email text not null default 'help@doodeeindia.com',
  location_text text not null default 'Circular Road, Hathras - 204 101 (U.P.), India',
  map_url text not null default 'https://share.google/YbNR3L1ehQxsRfhJU',
  instagram_url text not null default 'https://www.instagram.com/doodeeindia',
  instagram_handle text not null default '@doodeeindia',
  whatsapp_default_message text not null default 'Namaste DooDee India, I''d like to know more about your hing and puja products.',
  show_trust_metrics boolean not null default true,
  trust_metrics jsonb not null default '[{"value":"25,000+","label":"households served"},{"value":"100%","label":"natural sourcing"},{"value":"All India","label":"we deliver all over India"}]'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- 5. ENQUIRIES TABLE (Customer / B2B / Product Quote Inbox)
create table if not exists public.enquiries (
  id text primary key,
  source text not null default 'contact_form',
  enquiry_type text not null default 'Retail',
  customer_name text not null,
  customer_phone text not null,
  pincode text not null default '',
  quantity text not null default '',
  product_id text null,
  product_name text not null default '',
  message text not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'closed')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_status_created on public.enquiries(status, created_at desc);

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

-- 6. TABLE PRIVILEGES (REQUIRED BY SUPABASE POSTGREST ROLES BEFORE RLS)
grant usage on schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

grant select on public.categories, public.products, public.faqs, public.site_settings to anon;
grant insert on public.enquiries to anon;

grant select, insert, update, delete on
  public.categories,
  public.products,
  public.faqs,
  public.site_settings,
  public.enquiries
to authenticated;

-- 7. ROW LEVEL SECURITY (RLS)
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.faqs enable row level security;
alter table public.site_settings enable row level security;
alter table public.enquiries enable row level security;

-- Public read policies (active items only where applicable)
drop policy if exists "Public read active categories" on public.categories;
create policy "Public read active categories"
  on public.categories for select
  to anon, authenticated
  using (active = true);

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products"
  on public.products for select
  to anon, authenticated
  using (active = true);

drop policy if exists "Public read active faqs" on public.faqs;
create policy "Public read active faqs"
  on public.faqs for select
  to anon, authenticated
  using (active = true);

drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

-- Public visitors can submit enquiries (validated), but cannot read other visitors' enquiries
drop policy if exists "Public submit enquiries" on public.enquiries;
create policy "Public submit enquiries"
  on public.enquiries for insert
  to anon, authenticated
  with check (
    char_length(trim(customer_name)) > 0
    and char_length(trim(customer_phone)) >= 7
    and char_length(trim(message)) > 0
  );

-- Authenticated admin full access across all tables
drop policy if exists "Admin full access categories" on public.categories;
create policy "Admin full access categories"
  on public.categories for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin full access products" on public.products;
create policy "Admin full access products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin full access faqs" on public.faqs;
create policy "Admin full access faqs"
  on public.faqs for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin full access site settings" on public.site_settings;
create policy "Admin full access site settings"
  on public.site_settings for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin read enquiries" on public.enquiries;
create policy "Admin read enquiries"
  on public.enquiries for select
  to authenticated
  using (true);

drop policy if exists "Admin update enquiries" on public.enquiries;
create policy "Admin update enquiries"
  on public.enquiries for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin delete enquiries" on public.enquiries;
create policy "Admin delete enquiries"
  on public.enquiries for delete
  to authenticated
  using (true);

-- 8. REALTIME PUBLICATION (LIVE INSTANT UPDATES ACROSS DEVICES & TABS)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.categories;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.products;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.faqs;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.site_settings;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.enquiries;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;

-- 9. STORAGE BUCKET FOR MULTI-PHOTO PRODUCT UPLOADS
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public view product images" on storage.objects;
create policy "Public view product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Admin upload product images" on storage.objects;
create policy "Admin upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "Admin update product images" on storage.objects;
create policy "Admin update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "Admin delete product images" on storage.objects;
create policy "Admin delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images');
