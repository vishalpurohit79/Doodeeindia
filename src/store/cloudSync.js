/* ============================================================
   UNIFIED CLOUD SYNC, REALTIME & SUPABASE DIAGNOSTICS
   Coordinates Categories, Products, FAQs, Site Settings,
   Enquiries, Auth session, Realtime updates, Storage uploads,
   and Diagnostics.
   ============================================================ */

import {
  getSupabaseClient,
  isSupabaseConfigured,
  getSupabaseConfigInfo,
  isMissingTableError,
  isPermissionError,
} from '../lib/supabaseClient.js';
import {
  getProducts,
  saveProducts,
  fetchCatalogFromCloud,
  syncLocalCatalogToSupabase,
} from './productsData.js';
import {
  fetchFaqsFromCloud,
  pushFaqsToSupabase,
} from './faqsData.js';
import {
  fetchSiteSettingsFromCloud,
  pushSiteSettingsToSupabase,
} from './siteSettingsData.js';
import { fetchEnquiriesFromCloud } from './enquiriesData.js';

export async function syncAllFromCloud({ includeEnquiries = false } = {}) {
  if (!isSupabaseConfigured()) {
    return { configured: false, source: 'local' };
  }
  const tasks = [
    fetchCatalogFromCloud(),
    fetchFaqsFromCloud(),
    fetchSiteSettingsFromCloud(),
  ];
  if (includeEnquiries) {
    tasks.push(fetchEnquiriesFromCloud());
  }
  const [catalog, faqs, settings, enquiries] = await Promise.all(tasks);
  return {
    configured: true,
    catalog,
    faqs,
    settings,
    enquiries: enquiries || null,
  };
}

export async function pushAllSeedToSupabase() {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured.' };
  }
  const catalogRes = await syncLocalCatalogToSupabase();
  if (catalogRes.error) return catalogRes;

  const faqsRes = await pushFaqsToSupabase();
  if (faqsRes.error) return { error: `FAQs sync failed: ${faqsRes.error}` };

  const settingsRes = await pushSiteSettingsToSupabase();
  if (settingsRes.error) return { error: `Site settings sync failed: ${settingsRes.error}` };

  return {
    ok: true,
    categoryCount: catalogRes.categoryCount,
    productCount: catalogRes.productCount,
    faqCount: faqsRes.count,
  };
}

/**
 * Uploads all local `./products/*.webp` assets referenced by products into
 * the Supabase `product-images` Storage bucket, updates image URLs to their
 * public Supabase CDN URLs, and pushes the merged catalog + FAQs + settings.
 */
export async function uploadSeedImagesAndSyncToSupabase() {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured.' };
  }
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    return {
      error:
        'Please sign in with your Supabase Admin account at #/admin/login before uploading images to Supabase Storage.',
    };
  }

  const products = getProducts();
  const localPaths = new Set();
  for (const p of products) {
    for (const img of p.images || []) {
      if (String(img).startsWith('./products/')) localPaths.add(img);
    }
  }
  localPaths.add('./products/quality-assurance-seal.webp');

  const urlMap = new Map();
  let uploadedCount = 0;

  for (const relPath of localPaths) {
    const fileName = relPath.replace('./products/', '');
    try {
      const resp = await fetch(relPath);
      if (!resp.ok) continue;
      const blob = await resp.blob();
      const { error: upErr } = await supabase.storage
        .from('product-images')
        .upload(fileName, blob, { contentType: 'image/webp', upsert: true });
      if (upErr) {
        return { error: `Storage upload failed for ${fileName}: ${upErr.message}` };
      }
      const { data: pub } = supabase.storage.from('product-images').getPublicUrl(fileName);
      if (pub?.publicUrl) {
        urlMap.set(relPath, pub.publicUrl);
        uploadedCount++;
      }
    } catch (err) {
      return { error: `Could not upload ${fileName}: ${err.message || err}` };
    }
  }

  if (urlMap.size > 0) {
    const upgraded = products.map((p) => {
      const nextImages = (p.images || []).map((u) => urlMap.get(u) || u);
      return {
        ...p,
        images: nextImages,
        imageUrl: nextImages[0] || p.imageUrl,
      };
    });
    saveProducts(upgraded);
  }

  const pushRes = await pushAllSeedToSupabase();
  if (pushRes.error) return pushRes;

  return {
    ...pushRes,
    uploadedImages: uploadedCount,
  };
}

/**
 * Automatically populates empty Supabase tables on first authenticated admin session.
 */
export async function autoSeedIfCloudEmpty() {
  if (!isSupabaseConfigured()) return { skipped: true };
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) return { skipped: true, reason: 'unauthenticated' };

  const catalogRes = await fetchCatalogFromCloud();
  if (catalogRes.missingTable || catalogRes.permissionDenied || catalogRes.error) {
    return { skipped: true, catalogRes };
  }
  if (catalogRes.cloudEmpty) {
    const pushRes = await pushAllSeedToSupabase();
    if (pushRes.ok) {
      await fetchCatalogFromCloud();
      return { autoSeeded: true, ...pushRes };
    }
    return { autoSeeded: false, error: pushRes.error };
  }
  return { alreadyPopulated: true, catalogRes };
}

/**
 * Subscribe to live Postgres Realtime changes so any insert/update/delete
 * in Supabase immediately updates connected storefront & admin tabs.
 */
export function subscribeCloudChanges() {
  if (!isSupabaseConfigured()) return () => {};
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  let catalogTimer = null;
  const scheduleCatalogRefresh = () => {
    if (catalogTimer) clearTimeout(catalogTimer);
    catalogTimer = setTimeout(() => {
      fetchCatalogFromCloud();
    }, 150);
  };

  const channel = supabase
    .channel('doodee-live-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, scheduleCatalogRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, scheduleCatalogRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'faqs' }, () => {
      fetchFaqsFromCloud();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, () => {
      fetchSiteSettingsFromCloud();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'enquiries' }, async () => {
      const { data } = await supabase.auth.getSession();
      if (data?.session) fetchEnquiriesFromCloud();
    })
    .subscribe();

  return () => {
    if (catalogTimer) clearTimeout(catalogTimer);
    supabase.removeChannel(channel);
  };
}

async function probeTable(supabase, tableName, isPrivateTable = false, hasSession = false) {
  try {
    const { count, error } = await supabase
      .from(tableName)
      .select('id', { count: 'exact', head: true });
    if (error) {
      if (isMissingTableError(error)) {
        return { table: tableName, status: 'missing', message: 'Table not created yet (run schema.sql)' };
      }
      if (isPermissionError(error)) {
        if (isPrivateTable) {
          return {
            table: tableName,
            status: 'rls-protected',
            message: 'Restricted (sign in as Supabase admin OR run updated schema.sql GRANTs)',
          };
        }
        return {
          table: tableName,
          status: 'permission-denied',
          message: 'Missing table GRANTs — run Permissions Fix SQL in SQL Editor',
        };
      }
      return { table: tableName, status: 'error', message: error.message };
    }

    // When signed in as Supabase admin, verify non-destructive UPDATE GRANT on 0 rows
    if (hasSession) {
      const { error: writeErr } = await supabase
        .from(tableName)
        .update({ updated_at: new Date().toISOString() })
        .eq('id', '__doodee_perm_probe_nonexistent__');
      if (writeErr && isPermissionError(writeErr)) {
        return {
          table: tableName,
          status: 'permission-denied',
          message: 'Read OK, but write/upsert GRANTs missing for authenticated role',
        };
      }
    }

    return {
      table: tableName,
      status: 'ok',
      rowCount: typeof count === 'number' ? count : 0,
      message: typeof count === 'number' ? `${count} row(s) in cloud` : 'Connected',
    };
  } catch (err) {
    return { table: tableName, status: 'error', message: err.message || 'Probe failed' };
  }
}

export async function checkSupabaseDiagnostics() {
  const info = getSupabaseConfigInfo();
  if (!info.configured) {
    return {
      configured: false,
      info,
      sessionUser: null,
      tables: [],
      missingVariantsColumn: false,
      storage: { status: 'unconfigured', message: 'Add VITE_SUPABASE_URL and key to .env' },
    };
  }

  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  const hasSession = Boolean(sessionData?.session);
  const sessionUser = sessionData?.session?.user?.email || null;

  const [tables, varProbe] = await Promise.all([
    Promise.all([
      probeTable(supabase, 'categories', false, hasSession),
      probeTable(supabase, 'products', false, hasSession),
      probeTable(supabase, 'faqs', false, hasSession),
      probeTable(supabase, 'site_settings', false, hasSession),
      probeTable(supabase, 'enquiries', true, hasSession),
    ]),
    supabase.from('products').select('id,variants').limit(1),
  ]);

  const missingVariantsColumn = Boolean(varProbe?.error && String(varProbe.error.code || '') === '42703');

  let storage = { status: 'unknown', message: 'Checking bucket…' };
  try {
    const { data, error } = await supabase.storage.from('product-images').list('', { limit: 1 });
    if (error) {
      storage = {
        status: 'error',
        message: error.message || 'Bucket check failed (create product-images in schema.sql)',
      };
    } else {
      storage = {
        status: 'ok',
        message: `Bucket ready (${Array.isArray(data) ? data.length : 0}+ objects checked)`,
      };
    }
  } catch (err) {
    storage = { status: 'error', message: err.message || 'Bucket check failed' };
  }

  return {
    configured: true,
    info,
    sessionUser,
    tables,
    missingVariantsColumn,
    storage,
  };
}
