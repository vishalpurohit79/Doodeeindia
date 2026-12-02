# DooDee India — WhatsApp-First D2C & B2B Website

A responsive, modern React + Vite multi-page application for **DooDee India**, styled in a high-contrast **Red, Yellow, Orange, White, and Obsidian Black** theme. Features multi-photo product galleries, WhatsApp click-to-chat enquiry flows, database-backed enquiry & callback capture, and an organized 5-section Admin Panel backed by **Supabase** (PostgreSQL + Storage + Auth) with automatic `localStorage` fallback.

## Project Organization (`src/`)

- `src/lib/` — `supabaseClient.js` (singleton + key detection + missing-table helpers), `seo.js`, `analytics.js`
- `src/config/` — `siteDefaults.js`, `siteConfig.js` (WhatsApp templates, price formatting, live settings lookup)
- `src/hooks/` — `useSiteSettings.js` (live reactive business & contact settings hook)
- `src/store/` — `authStore.js`, `productsData.js`, `faqsData.js`, `enquiriesData.js`, `siteSettingsData.js`, `cloudSync.js`, `imageHelpers.js`
- `src/components/` — `Header.jsx`, `Footer.jsx`, `CTASection.jsx`, `WhatsAppFloat.jsx`, `ProductCard.jsx`, `ProductDetailModal.jsx`, `AdminLayout.jsx`
- `src/pages/` — Public routes (`HomePage`, `ProductsPage`, `AboutPage`, `ProcessPage`, `FaqPage`, `ContactPage`, `PolicyPages`, `NotFoundPage`) and Admin routes (`AdminLoginPage`, `AdminDashboardPage`, `AdminCategoriesPage`, `AdminEnquiriesPage`, `AdminFaqsPage`, `AdminSettingsPage`)

## Setup & Commands

```bash
cd doodee-react
npm install
npm run dev      # Local dev server
npm run lint     # Run oxlint
npm run build    # Production bundle in dist/
npm run preview  # Preview production build
```

## Connecting Supabase (Live Multi-Device Sync, Enquiries, FAQs, Settings & Storage)

1. Run [`supabase/schema.sql`](supabase/schema.sql) once inside your Supabase **SQL Editor**. It creates:
   - `public.categories` — product lines and filter categories
   - `public.products` — packaging specs (`weight`, `outer_type`, `qty_in_box`, `qty_in_carton`, `price`, `images jsonb`)
   - `public.faqs` — editable FAQs shown on the Homepage teaser & FAQs page
   - `public.site_settings` — editable contact numbers, email, business hours, taglines, and trust metrics
   - `public.enquiries` — public write-only (`INSERT`) + admin-only (`SELECT`/`UPDATE`/`DELETE`) inbox for Contact & Bulk Callback requests
   - `product-images` public storage bucket + Row Level Security (RLS) policies
2. In **Supabase → Authentication → Users**, create your admin email & password account.
3. Copy `.env.example` to `.env` in `doodee-react/` and configure:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   (Legacy `VITE_SUPABASE_ANON_KEY` is also supported.)
4. Sign in at `#/admin/login`, open **Settings & DB** (`/admin/settings`), click **Verify Connection**, and click **Sync All Seed Data to Supabase** to upload the 13 categories, 55 products, 10 FAQs, and site settings.

## Local Fallback Mode

- Whenever Supabase tables or `.env` keys are unavailable, the site seamlessly reads/caches data in browser `localStorage` without interrupting browsing or WhatsApp enquiry links.
- Use **Export Backup** / **Import Backup** (`schemaVersion: 3`) in the Admin Dashboard at any time.
"# Doodeeindia" 
"# Doodeeindia" 
"# Doodeeindia" 
"# Doodeeindia" 
