/* ============================================================
   SITE SETTINGS STORE (Supabase `site_settings` + localStorage fallback)
   ============================================================ */

import { DEFAULT_SITE_CONFIG } from '../config/siteDefaults.js';
import { getSupabaseClient, isSupabaseConfigured, isMissingTableError } from '../lib/supabaseClient.js';

export const SITE_SETTINGS_STORAGE_KEY = 'doodee_site_settings';

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));
}

function buildPhoneHref(phoneDisplay, whatsappNumber) {
  const digits = String(phoneDisplay || whatsappNumber || '').replace(/[^\d+]/g, '');
  if (!digits) return DEFAULT_SITE_CONFIG.contact.phoneHref;
  return digits.startsWith('+') ? `tel:${digits}` : `tel:+${digits}`;
}

export function normalizeSiteSettings(raw = {}) {
  const def = cloneDefaults();
  const c = raw.contact || {};
  const phoneDisplay = String(c.phoneDisplay ?? raw.phone_display ?? def.contact.phoneDisplay).trim() || def.contact.phoneDisplay;
  const whatsappNumber =
    String(c.whatsappNumber ?? raw.whatsapp_number ?? def.contact.whatsappNumber).replace(/\D/g, '') ||
    def.contact.whatsappNumber;

  const rawMetrics = raw.trustMetrics ?? raw.trust_metrics;
  const trustMetrics = Array.isArray(rawMetrics) && rawMetrics.length > 0
    ? rawMetrics
        .filter((m) => m && (m.value || m.label))
        .slice(0, 4)
        .map((m) => {
          const val = String(m.value || '').trim();
          const lbl = String(m.label || '').trim();
          if (val === '5+' && /states delivered/i.test(lbl)) {
            return { value: 'All India', label: 'we deliver all over India' };
          }
          return { value: val, label: lbl };
        })
    : def.trustMetrics;

  return {
    brandName: String(raw.brandName ?? raw.brand_name ?? def.brandName).trim() || def.brandName,
    subBrand: String(raw.subBrand ?? raw.sub_brand ?? def.subBrand).trim() || def.subBrand,
    copyright: String(raw.copyright ?? raw.copyright_text ?? def.copyright).trim() || def.copyright,
    taglinePrimary: String(raw.taglinePrimary ?? raw.tagline_primary ?? def.taglinePrimary).trim() || def.taglinePrimary,
    taglineKicker: String(raw.taglineKicker ?? raw.tagline_kicker ?? def.taglineKicker).trim() || def.taglineKicker,
    taglineFooter: String(raw.taglineFooter ?? raw.tagline_footer ?? def.taglineFooter).trim() || def.taglineFooter,
    contact: {
      phoneDisplay,
      phoneHref: buildPhoneHref(phoneDisplay, whatsappNumber),
      whatsappNumber,
      hours: String(c.hours ?? raw.business_hours ?? def.contact.hours).trim() || def.contact.hours,
      email: String(c.email ?? raw.email ?? def.contact.email).trim() || def.contact.email,
      location: String(c.location ?? raw.location_text ?? def.contact.location).trim() || def.contact.location,
      mapUrl: String(c.mapUrl ?? raw.map_url ?? def.contact.mapUrl).trim() || def.contact.mapUrl,
      instagramUrl: String(c.instagramUrl ?? raw.instagram_url ?? def.contact.instagramUrl).trim() || def.contact.instagramUrl,
      instagramHandle: String(c.instagramHandle ?? raw.instagram_handle ?? def.contact.instagramHandle).trim() || def.contact.instagramHandle,
    },
    showTrustMetrics: raw.showTrustMetrics !== undefined
      ? Boolean(raw.showTrustMetrics)
      : raw.show_trust_metrics !== undefined
      ? Boolean(raw.show_trust_metrics)
      : def.showTrustMetrics,
    trustMetrics,
    whatsappDefaultMessage:
      String(raw.whatsappDefaultMessage ?? raw.whatsapp_default_message ?? def.whatsappDefaultMessage).trim() ||
      def.whatsappDefaultMessage,
  };
}

function settingsToRow(settings) {
  const s = normalizeSiteSettings(settings);
  return {
    id: 'default',
    brand_name: s.brandName,
    sub_brand: s.subBrand,
    copyright_text: s.copyright,
    tagline_primary: s.taglinePrimary,
    tagline_kicker: s.taglineKicker,
    tagline_footer: s.taglineFooter,
    phone_display: s.contact.phoneDisplay,
    whatsapp_number: s.contact.whatsappNumber,
    business_hours: s.contact.hours,
    email: s.contact.email,
    location_text: s.contact.location,
    map_url: s.contact.mapUrl,
    instagram_url: s.contact.instagramUrl,
    instagram_handle: s.contact.instagramHandle,
    whatsapp_default_message: s.whatsappDefaultMessage,
    show_trust_metrics: s.showTrustMetrics,
    trust_metrics: s.trustMetrics,
    updated_at: new Date().toISOString(),
  };
}

function notifySettingsUpdated() {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('doodee:data-updated', { detail: { scope: 'settings' } }));
    }
  } catch {
    // ignore in non-DOM contexts
  }
}

export function getSiteSettings() {
  try {
    const raw = localStorage.getItem(SITE_SETTINGS_STORAGE_KEY);
    if (!raw) return cloneDefaults();
    return normalizeSiteSettings(JSON.parse(raw));
  } catch {
    return cloneDefaults();
  }
}

export function saveSiteSettingsLocal(settings) {
  try {
    const normalized = normalizeSiteSettings(settings);
    localStorage.setItem(SITE_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    notifySettingsUpdated();
    return { ok: true, settings: normalized };
  } catch {
    return { ok: false, error: 'Could not save site settings in browser storage.' };
  }
}

export async function fetchSiteSettingsFromCloud() {
  if (!isSupabaseConfigured()) {
    return { source: 'local', settings: getSiteSettings() };
  }
  const supabase = getSupabaseClient();
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return { source: 'supabase', cloudEmpty: true, settings: getSiteSettings() };
    }
    const normalized = normalizeSiteSettings(data);
    saveSiteSettingsLocal(normalized);
    return { source: 'supabase', cloudEmpty: false, settings: normalized };
  } catch (err) {
    return {
      source: 'local-fallback',
      missingTable: isMissingTableError(err),
      error: err.message || 'Could not load site settings from Supabase.',
      settings: getSiteSettings(),
    };
  }
}

export async function updateSiteSettingsAsync(nextSettings) {
  const saved = saveSiteSettingsLocal(nextSettings);
  if (!saved.ok) return saved;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('site_settings')
      .upsert(settingsToRow(saved.settings), { onConflict: 'id' });
    if (error) {
      return { ok: true, settings: saved.settings, cloudWarning: error.message };
    }
  }
  return saved;
}

export async function pushSiteSettingsToSupabase() {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured.' };
  }
  const supabase = getSupabaseClient();
  const current = getSiteSettings();
  const { error } = await supabase
    .from('site_settings')
    .upsert(settingsToRow(current), { onConflict: 'id' });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function resetSiteSettingsAsync() {
  const defaults = cloneDefaults();
  return updateSiteSettingsAsync(defaults);
}
