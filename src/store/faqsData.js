/* ============================================================
   FAQS DATA STORE (Supabase `faqs` + localStorage fallback)
   ============================================================ */

import { FAQS as DEFAULT_FAQS } from '../data/faqs.js';
import { getSupabaseClient, isSupabaseConfigured, isMissingTableError } from '../lib/supabaseClient.js';

export const FAQS_STORAGE_KEY = 'doodee_faqs';

function notifyFaqsUpdated() {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('doodee:data-updated', { detail: { scope: 'faqs' } }));
    }
  } catch {
    // ignore
  }
}

function normalizeFaq(item, index = 0) {
  return {
    id: String(item.id || `faq-${Date.now()}-${index}`),
    q: String(item.q ?? item.question ?? '').trim(),
    a: String(item.a ?? item.answer ?? '').trim(),
    featured: item.featured === true,
    sortOrder: Number.isFinite(Number(item.sortOrder ?? item.sort_order))
      ? Number(item.sortOrder ?? item.sort_order)
      : index + 1,
    active: item.active !== false,
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
    updatedAt: item.updatedAt || item.updated_at || new Date().toISOString(),
  };
}

function getSeedFaqs() {
  return DEFAULT_FAQS.map((item, idx) => normalizeFaq({ ...item, sortOrder: idx + 1, active: true }, idx));
}

function faqToRow(faq) {
  return {
    id: faq.id,
    question: faq.q,
    answer: faq.a,
    featured: faq.featured === true,
    sort_order: Number(faq.sortOrder) || 1,
    active: faq.active !== false,
    created_at: faq.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function rowToFaq(row, idx) {
  return normalizeFaq(
    {
      id: row.id,
      question: row.question,
      answer: row.answer,
      featured: row.featured,
      sortOrder: row.sort_order,
      active: row.active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
    idx
  );
}

export function getFaqs() {
  try {
    const raw = localStorage.getItem(FAQS_STORAGE_KEY);
    if (!raw) {
      const seed = getSeedFaqs();
      localStorage.setItem(FAQS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seed = getSeedFaqs();
      localStorage.setItem(FAQS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed.map((item, idx) => normalizeFaq(item, idx)).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return getSeedFaqs();
  }
}

export function saveFaqsLocal(faqs) {
  try {
    const clean = faqs.map((item, idx) => normalizeFaq(item, idx)).sort((a, b) => a.sortOrder - b.sortOrder);
    localStorage.setItem(FAQS_STORAGE_KEY, JSON.stringify(clean));
    notifyFaqsUpdated();
    return { ok: true, faqs: clean };
  } catch {
    return { ok: false, error: 'Could not save FAQs in browser storage.' };
  }
}

export async function fetchFaqsFromCloud() {
  if (!isSupabaseConfigured()) {
    return { source: 'local', faqs: getFaqs() };
  }
  const supabase = getSupabaseClient();
  try {
    const { data, error } = await supabase
      .from('faqs')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) throw error;

    if (!Array.isArray(data) || data.length === 0) {
      return { source: 'supabase', cloudEmpty: true, faqs: getFaqs() };
    }
    const faqs = data.map((row, idx) => rowToFaq(row, idx));
    saveFaqsLocal(faqs);
    return { source: 'supabase', cloudEmpty: false, faqs };
  } catch (err) {
    return {
      source: 'local-fallback',
      missingTable: isMissingTableError(err),
      error: err.message || 'Could not load FAQs from Supabase.',
      faqs: getFaqs(),
    };
  }
}

export async function addFaqAsync({ q, a, featured = false, active = true, sortOrder = '' }) {
  const question = String(q || '').trim();
  const answer = String(a || '').trim();
  if (!question) return { error: "Question can't be empty." };
  if (!answer) return { error: "Answer can't be empty." };

  const current = getFaqs();
  const nextSort =
    sortOrder !== '' && Number.isFinite(Number(sortOrder))
      ? Number(sortOrder)
      : current.length > 0
      ? Math.max(...current.map((f) => f.sortOrder || 0)) + 1
      : 1;

  const baseSlug = question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const id = `${baseSlug || 'faq'}-${Date.now().toString(36)}`;
  const now = new Date().toISOString();

  const faq = normalizeFaq(
    { id, q: question, a: answer, featured: Boolean(featured), active: active !== false, sortOrder: nextSort, createdAt: now, updatedAt: now },
    current.length
  );

  const saved = saveFaqsLocal([...current, faq]);
  if (!saved.ok) return { error: saved.error };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('faqs').insert(faqToRow(faq));
    if (error) return { ok: true, faq, cloudWarning: error.message };
  }
  return { ok: true, faq };
}

export async function updateFaqAsync(id, patch) {
  const current = getFaqs();
  const idx = current.findIndex((f) => f.id === id);
  if (idx === -1) return { error: 'That FAQ no longer exists.' };

  const next = normalizeFaq({ ...current[idx], ...patch, id, updatedAt: new Date().toISOString() }, idx);
  if (!next.q) return { error: "Question can't be empty." };
  if (!next.a) return { error: "Answer can't be empty." };

  const updatedList = [...current];
  updatedList[idx] = next;
  const saved = saveFaqsLocal(updatedList);
  if (!saved.ok) return { error: saved.error };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('faqs').upsert(faqToRow(next), { onConflict: 'id' });
    if (error) return { ok: true, faq: next, cloudWarning: error.message };
  }
  return { ok: true, faq: next };
}

export async function deleteFaqAsync(id) {
  const current = getFaqs();
  const filtered = current.filter((f) => f.id !== id);
  const saved = saveFaqsLocal(filtered);
  if (!saved.ok) return { error: saved.error };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('faqs').delete().eq('id', id);
    if (error) return { ok: true, cloudWarning: error.message };
  }
  return { ok: true };
}

export async function pushFaqsToSupabase() {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured.' };
  }
  const supabase = getSupabaseClient();
  const faqs = getFaqs();
  const { error } = await supabase.from('faqs').upsert(faqs.map(faqToRow), { onConflict: 'id' });
  if (error) return { error: error.message };
  return { ok: true, count: faqs.length };
}

export async function resetFaqsToDefaultAsync() {
  const seed = getSeedFaqs();
  const saved = saveFaqsLocal(seed);
  if (!saved.ok) return { error: saved.error };
  if (isSupabaseConfigured()) {
    const pushRes = await pushFaqsToSupabase();
    if (pushRes.error) return { ok: true, cloudWarning: pushRes.error };
  }
  return { ok: true, count: seed.length };
}
