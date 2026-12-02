/* ============================================================
   ENQUIRIES / LEADS STORE (Supabase `enquiries` + localStorage fallback)
   ============================================================ */

import { getSupabaseClient, isSupabaseConfigured, isMissingTableError } from '../lib/supabaseClient.js';

export const ENQUIRIES_STORAGE_KEY = 'doodee_enquiries';
export const ENQUIRY_STATUSES = ['new', 'contacted', 'quoted', 'closed'];
export const ENQUIRY_TYPES = [
  'Retail',
  'Bulk/Catering',
  'Distributor/Retailer',
  'Puja Products',
  'Other',
];

function notifyEnquiriesUpdated() {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('doodee:data-updated', { detail: { scope: 'enquiries' } }));
    }
  } catch {
    // ignore
  }
}

function normalizeEnquiry(raw, idx = 0) {
  const status = ENQUIRY_STATUSES.includes(raw.status) ? raw.status : 'new';
  return {
    id: String(raw.id || `enq-${Date.now()}-${idx}`),
    source: String(raw.source || 'contact_form'),
    enquiryType: String(raw.enquiryType ?? raw.enquiry_type ?? 'Retail').trim() || 'Retail',
    customerName: String(raw.customerName ?? raw.customer_name ?? '').trim(),
    customerPhone: String(raw.customerPhone ?? raw.customer_phone ?? '').trim(),
    pincode: String(raw.pincode || '').trim(),
    quantity: String(raw.quantity || '').trim(),
    productId: raw.productId ?? raw.product_id ?? null,
    productName: String(raw.productName ?? raw.product_name ?? '').trim(),
    message: String(raw.message || '').trim(),
    status,
    adminNotes: String(raw.adminNotes ?? raw.admin_notes ?? ''),
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.updated_at || new Date().toISOString(),
  };
}

function enquiryToRow(enq) {
  return {
    id: enq.id,
    source: enq.source,
    enquiry_type: enq.enquiryType,
    customer_name: enq.customerName,
    customer_phone: enq.customerPhone,
    pincode: enq.pincode,
    quantity: enq.quantity,
    product_id: enq.productId,
    product_name: enq.productName,
    message: enq.message,
    status: enq.status,
    admin_notes: enq.adminNotes,
    created_at: enq.createdAt,
    updated_at: enq.updatedAt,
  };
}

export function getEnquiriesLocal() {
  try {
    const raw = localStorage.getItem(ENQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, idx) => normalizeEnquiry(item, idx))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

function saveEnquiriesLocal(list) {
  try {
    const clean = list
      .map((item, idx) => normalizeEnquiry(item, idx))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(clean));
    notifyEnquiriesUpdated();
    return { ok: true, enquiries: clean };
  } catch {
    return { ok: false, error: 'Could not save enquiries locally.' };
  }
}

export function countNewEnquiries() {
  return getEnquiriesLocal().filter((e) => e.status === 'new').length;
}

/**
 * Submit a new customer/B2B enquiry from public pages.
 * Uses .insert(row) WITHOUT .select() so anon visitors can submit cleanly
 * under strict RLS where public SELECT on customer phone numbers is denied.
 */
export async function submitEnquiryAsync(payload) {
  const customerName = String(payload.name ?? payload.customerName ?? '').trim();
  const customerPhone = String(payload.phone ?? payload.customerPhone ?? '').trim();
  const message = String(payload.message || '').trim();

  if (!customerName) return { error: 'Please enter your name.' };
  if (!customerPhone || customerPhone.replace(/\D/g, '').length < 7) {
    return { error: 'Please enter a valid phone or WhatsApp number.' };
  }
  if (!message) return { error: 'Please enter a brief enquiry message.' };

  const now = new Date().toISOString();
  const item = normalizeEnquiry({
    id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    source: payload.source || 'contact_form',
    enquiryType: payload.enquiryType || 'Retail',
    customerName,
    customerPhone,
    pincode: payload.pincode || '',
    quantity: payload.quantity || '',
    productId: payload.productId || null,
    productName: payload.productName || '',
    message,
    status: 'new',
    adminNotes: '',
    createdAt: now,
    updatedAt: now,
  });

  const current = getEnquiriesLocal();
  saveEnquiriesLocal([item, ...current]);

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    try {
      const { error } = await supabase.from('enquiries').insert(enquiryToRow(item));
      if (error) throw error;
      return { ok: true, enquiry: item, storage: 'supabase' };
    } catch (err) {
      return {
        ok: true,
        enquiry: item,
        storage: 'local',
        cloudWarning: isMissingTableError(err)
          ? 'Enquiries table not created in Supabase yet — saved locally and prepared for WhatsApp.'
          : err.message,
      };
    }
  }

  return { ok: true, enquiry: item, storage: 'local' };
}

export async function fetchEnquiriesFromCloud() {
  if (!isSupabaseConfigured()) {
    return { source: 'local', enquiries: getEnquiriesLocal() };
  }
  const supabase = getSupabaseClient();
  try {
    const { data, error } = await supabase
      .from('enquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;

    const enquiries = Array.isArray(data) ? data.map((r, i) => normalizeEnquiry(r, i)) : [];
    saveEnquiriesLocal(enquiries);
    return { source: 'supabase', enquiries };
  } catch (err) {
    return {
      source: 'local-fallback',
      missingTable: isMissingTableError(err),
      error: err.message || 'Could not load enquiries from Supabase.',
      enquiries: getEnquiriesLocal(),
    };
  }
}

export async function updateEnquiryAsync(id, patch) {
  const current = getEnquiriesLocal();
  const idx = current.findIndex((e) => e.id === id);
  if (idx === -1) return { error: 'Enquiry not found.' };

  const updated = normalizeEnquiry(
    { ...current[idx], ...patch, id, updatedAt: new Date().toISOString() },
    idx
  );
  const nextList = [...current];
  nextList[idx] = updated;
  saveEnquiriesLocal(nextList);

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('enquiries')
      .update({
        status: updated.status,
        admin_notes: updated.adminNotes,
        updated_at: updated.updatedAt,
      })
      .eq('id', id);
    if (error) return { ok: true, enquiry: updated, cloudWarning: error.message };
  }
  return { ok: true, enquiry: updated };
}

export async function deleteEnquiryAsync(id) {
  const current = getEnquiriesLocal();
  const filtered = current.filter((e) => e.id !== id);
  saveEnquiriesLocal(filtered);

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('enquiries').delete().eq('id', id);
    if (error) return { ok: true, cloudWarning: error.message };
  }
  return { ok: true };
}
