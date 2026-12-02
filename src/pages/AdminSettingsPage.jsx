import { useState, useEffect } from 'react';
import {
  Database,
  RefreshCw,
  UploadCloud,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Save,
  ImagePlus,
  ShieldAlert,
  Sliders,
  Plus,
  Trash2,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import schemaSqlRaw from '../../supabase/schema.sql?raw';
import seedSqlRaw from '../../supabase/seed.sql?raw';
import {
  checkSupabaseDiagnostics,
  pushAllSeedToSupabase,
  uploadSeedImagesAndSyncToSupabase,
} from '../store/cloudSync';
import {
  getSiteSettings,
  fetchSiteSettingsFromCloud,
  updateSiteSettingsAsync,
  resetSiteSettingsAsync,
} from '../store/siteSettingsData';
import { usePageMeta } from '../lib/seo';

const PERMISSIONS_FIX_SQL = `-- Run in Supabase SQL Editor to grant table permissions & admin policies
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

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.faqs enable row level security;
alter table public.site_settings enable row level security;
alter table public.enquiries enable row level security;

drop policy if exists "Admin full access categories" on public.categories;
create policy "Admin full access categories" on public.categories for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access products" on public.products;
create policy "Admin full access products" on public.products for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access faqs" on public.faqs;
create policy "Admin full access faqs" on public.faqs for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access site settings" on public.site_settings;
create policy "Admin full access site settings" on public.site_settings for all to authenticated using (true) with check (true);

drop policy if exists "Admin read enquiries" on public.enquiries;
create policy "Admin read enquiries" on public.enquiries for select to authenticated using (true);

drop policy if exists "Admin update enquiries" on public.enquiries;
create policy "Admin update enquiries" on public.enquiries for update to authenticated using (true) with check (true);

drop policy if exists "Admin delete enquiries" on public.enquiries;
create policy "Admin delete enquiries" on public.enquiries for delete to authenticated using (true) with check (true);`;

export default function AdminSettingsPage() {
  usePageMeta({
    title: 'Settings & Database',
    description: 'Manage Supabase connection health, seed cloud tables, and edit business contact settings.',
  });

  const [diag, setDiag] = useState(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [seedCopied, setSeedCopied] = useState(false);
  const [permFixCopied, setPermFixCopied] = useState(false);
  const [writePermError, setWritePermError] = useState(false);

  const [form, setForm] = useState(() => getSiteSettings());
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const runDiagnostics = async () => {
    setDiagLoading(true);
    const res = await checkSupabaseDiagnostics();
    setDiag(res);
    setDiagLoading(false);
    if (!res?.tables?.some((t) => t.status === 'permission-denied')) {
      setWritePermError(false);
    }
  };

  useEffect(() => {
    let active = true;
    checkSupabaseDiagnostics().then((res) => {
      if (active) setDiag(res);
    });
    fetchSiteSettingsFromCloud().then((res) => {
      if (active && res?.settings) setForm(res.settings);
    });
    return () => {
      active = false;
    };
  }, []);

  const hasMissingTables = Boolean(diag?.tables?.some((t) => t.status === 'missing'));
  const hasPermissionDenied = Boolean(
    writePermError || diag?.tables?.some((t) => t.status === 'permission-denied')
  );
  const missingVariantsCol = Boolean(diag?.missingVariantsColumn);
  const needsSqlRun = hasMissingTables || hasPermissionDenied || missingVariantsCol;

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSqlRaw);
      setSqlCopied(true);
      showToast('Copied supabase/schema.sql to clipboard!');
      setTimeout(() => setSqlCopied(false), 3000);
    } catch {
      showToast('Could not copy automatically — open supabase/schema.sql directly.', 'danger');
    }
  };

  const handleCopySeedSql = async () => {
    try {
      await navigator.clipboard.writeText(seedSqlRaw);
      setSeedCopied(true);
      showToast('Copied supabase/seed.sql (merged multi-size catalog & categories)!');
      setTimeout(() => setSeedCopied(false), 3000);
    } catch {
      showToast('Could not copy automatically — open supabase/seed.sql directly.', 'danger');
    }
  };

  const handleCopyPermFixSql = async () => {
    try {
      await navigator.clipboard.writeText(PERMISSIONS_FIX_SQL);
      setPermFixCopied(true);
      showToast('Copied Permissions Fix SQL — paste & Run in Supabase SQL Editor!');
      setTimeout(() => setPermFixCopied(false), 3200);
    } catch {
      showToast('Could not copy automatically — click Copy Schema SQL instead.', 'danger');
    }
  };

  const handleUploadAllPhotosAndSync = async () => {
    if (
      !window.confirm(
        'Upload all 22 optimized product photos to Supabase Storage (product-images) and sync your merged multi-size catalog?'
      )
    ) {
      return;
    }
    setSyncingAll(true);
    const res = await uploadSeedImagesAndSyncToSupabase();
    setSyncingAll(false);
    if (res.error) {
      if (res.error.toLowerCase().includes('permission denied')) {
        setWritePermError(true);
      }
      showToast(res.error, 'danger');
    } else {
      setWritePermError(false);
      showToast(
        `Uploaded ${res.uploadedImages} photos to Supabase Storage & synced ${res.productCount} merged products!`
      );
      runDiagnostics();
    }
  };

  const handlePushAllSeed = async () => {
    if (
      !window.confirm(
        'Push all local Categories (14), Merged Products (17 with 56 pack variants), FAQs (10), and Site Settings to Supabase?'
      )
    ) {
      return;
    }
    setSyncingAll(true);
    const res = await pushAllSeedToSupabase();
    setSyncingAll(false);
    if (res.error) {
      if (res.error.toLowerCase().includes('permission denied')) {
        setWritePermError(true);
      }
      showToast(res.error, 'danger');
    } else {
      setWritePermError(false);
      showToast(
        `Synced ${res.categoryCount} categories, ${res.productCount} products, ${res.faqCount} FAQs & site settings!`
      );
      runDiagnostics();
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateSiteSettingsAsync(form);
    setSaving(false);
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    setForm(res.settings);
    if (res.cloudWarning && res.cloudWarning.toLowerCase().includes('permission denied')) {
      setWritePermError(true);
    }
    showToast(
      res.cloudWarning
        ? `Saved locally, cloud warning: ${res.cloudWarning}`
        : 'Business settings saved & synced!',
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleResetSettings = async () => {
    if (!window.confirm('Reset contact, tagline, and trust metric settings to defaults?')) return;
    const res = await resetSiteSettingsAsync();
    if (res.settings) setForm(res.settings);
    showToast(
      res.cloudWarning ? `Reset locally (${res.cloudWarning})` : 'Site settings reset to defaults.'
    );
  };

  const updateContact = (key, value) => {
    setForm((prev) => ({
      ...prev,
      contact: {
        ...prev.contact,
        [key]: value,
      },
    }));
  };

  const metrics = Array.isArray(form.trustMetrics) ? form.trustMetrics : [];

  const updateMetric = (index, field, value) => {
    setForm((prev) => {
      const next = [...(Array.isArray(prev.trustMetrics) ? prev.trustMetrics : [])];
      next[index] = { ...(next[index] || { value: '', label: '' }), [field]: value };
      return { ...prev, trustMetrics: next };
    });
  };

  const addMetric = () => {
    if (metrics.length >= 4) return;
    setForm((prev) => ({
      ...prev,
      trustMetrics: [...(Array.isArray(prev.trustMetrics) ? prev.trustMetrics : []), { value: '', label: '' }],
    }));
  };

  const removeMetric = (index) => {
    setForm((prev) => ({
      ...prev,
      trustMetrics: (Array.isArray(prev.trustMetrics) ? prev.trustMetrics : []).filter((_, i) => i !== index),
    }));
  };

  return (
    <AdminLayout>
      <div className="admin-topbar">
        <div>
          <h1>Settings &amp; Database</h1>
          <p>
            Verify your live Supabase connection, fix GRANT/RLS permissions, push catalog seed, and edit storefront info.
          </p>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={runDiagnostics}
            disabled={diagLoading}
          >
            <RefreshCw size={15} aria-hidden="true" />
            {diagLoading ? 'Checking…' : 'Verify Connection'}
          </button>
          {diag?.configured && (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleUploadAllPhotosAndSync}
                disabled={syncingAll}
              >
                <ImagePlus size={15} aria-hidden="true" />
                {syncingAll ? 'Uploading…' : 'Upload All 22 Photos & Sync'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePushAllSeed}
                disabled={syncingAll}
              >
                <UploadCloud size={15} aria-hidden="true" />
                {syncingAll ? 'Pushing…' : 'Sync All Seed Data'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* SUPABASE HEALTH CARD */}
      <section className="settings-card">
        <div className="settings-card-head">
          <div>
            <h2>
              <Database size={18} aria-hidden="true" /> Supabase Project Diagnostics
            </h2>
            <p>
              {diag?.configured
                ? `Connected to ${diag.info.url} (${diag.info.keyType} key)`
                : 'Supabase keys are missing in .env'}
            </p>
          </div>
          {diag?.configured && (
            <span className={`status-pill ${diag.sessionUser ? 'status-active' : 'status-hidden'}`}>
              {diag.sessionUser ? `Signed in: ${diag.sessionUser}` : 'Not signed in via Supabase Auth'}
            </span>
          )}
        </div>

        {diag?.configured && (
          <>
            <div className="diag-grid">
              {diag.tables.map((t) => (
                <div key={t.table} className={`diag-item diag-${t.status}`}>
                  <div className="diag-item-head">
                    <strong>public.{t.table}</strong>
                    {t.status === 'ok' ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : t.status === 'rls-protected' ? (
                      <AlertTriangle size={16} aria-hidden="true" />
                    ) : (
                      <XCircle size={16} aria-hidden="true" />
                    )}
                  </div>
                  <span>{t.message}</span>
                </div>
              ))}
              <div className={`diag-item diag-${diag.storage.status === 'ok' ? 'ok' : 'error'}`}>
                <div className="diag-item-head">
                  <strong>storage.product-images</strong>
                  {diag.storage.status === 'ok' ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <XCircle size={16} aria-hidden="true" />
                  )}
                </div>
                <span>{diag.storage.message}</span>
              </div>
              <div className={`diag-item diag-${diag.missingVariantsColumn ? 'missing' : 'ok'}`}>
                <div className="diag-item-head">
                  <strong>products.variants column</strong>
                  {diag.missingVariantsColumn ? (
                    <XCircle size={16} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  )}
                </div>
                <span>
                  {diag.missingVariantsColumn
                    ? 'Missing variants jsonb column — run updated schema.sql'
                    : 'Ready for multi-size variants'}
                </span>
              </div>
            </div>

            {needsSqlRun ? (
              <div className="admin-alert-danger" style={{ marginTop: '18px', marginBottom: 0 }}>
                <div className="banner-msg">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <ShieldAlert size={17} aria-hidden="true" />
                    <strong>
                      {hasMissingTables
                        ? 'One-Time Database Setup Required'
                        : hasPermissionDenied
                        ? 'PostgreSQL Permissions Fix Required (42501 permission denied)'
                        : 'Schema Upgrade Required (Multi-Size Variants)'}
                    </strong>
                  </div>
                  <p style={{ margin: '0 0 8px' }}>
                    {hasMissingTables
                      ? 'Your Supabase project is connected, but one or more tables have not been created yet.'
                      : hasPermissionDenied
                      ? 'Your tables already exist in Supabase, but GRANT write privileges (INSERT, UPDATE, DELETE) on public.categories / products / faqs / site_settings are missing for authenticated admins.'
                      : 'Your products table is missing the variants jsonb column for merged pack sizes.'}
                  </p>
                  <ol style={{ margin: '0 0 12px 18px', lineHeight: 1.6 }}>
                    <li>
                      Click <strong>{hasPermissionDenied ? 'Copy Permissions Fix SQL' : 'Copy Schema SQL'}</strong> below.
                    </li>
                    <li>
                      Open <strong>Supabase SQL Editor</strong>, paste the SQL, and click <strong>Run</strong>.
                    </li>
                    <li>
                      Come back here and click <strong>Verify Connection</strong> (then <strong>Sync All Seed Data</strong>).
                    </li>
                  </ol>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {hasPermissionDenied && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyPermFixSql}>
                        {permFixCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        {permFixCopied ? 'Copied Permissions Fix SQL!' : '1. Copy Permissions Fix SQL'}
                      </button>
                    )}
                    <button
                      type="button"
                      className={`btn btn-sm ${hasPermissionDenied ? 'btn-ghost' : 'btn-primary'}`}
                      onClick={handleCopySql}
                    >
                      {sqlCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      {sqlCopied ? 'Copied schema.sql!' : 'Copy Full Schema SQL'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopySeedSql}>
                      {seedCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      {seedCopied ? 'Copied seed.sql!' : 'Copy Catalog Seed SQL'}
                    </button>
                    {diag.info.projectRef && (
                      <a
                        href={`https://supabase.com/dashboard/project/${diag.info.projectRef}/sql/new`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-dark btn-sm"
                      >
                        Open Supabase SQL Editor <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyPermFixSql}>
                  {permFixCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {permFixCopied ? 'Copied Permissions Fix SQL!' : 'Copy Permissions Fix SQL'}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopySql}>
                  {sqlCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {sqlCopied ? 'Copied schema.sql!' : 'Copy Schema SQL'}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopySeedSql}>
                  {seedCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {seedCopied ? 'Copied seed.sql!' : 'Copy Catalog Seed SQL'}
                </button>
                {diag.info.projectRef && (
                  <a
                    href={`https://supabase.com/dashboard/project/${diag.info.projectRef}/sql/new`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost btn-sm"
                  >
                    Open Supabase SQL Editor <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* SITE & CONTACT SETTINGS FORM */}
      <form className="settings-card" onSubmit={handleSaveSettings}>
        <div className="settings-card-head">
          <div>
            <h2>
              <Sliders size={18} aria-hidden="true" /> Business, Contact &amp; Brand Settings
            </h2>
            <p>Updates Header, Footer, Contact page, WhatsApp CTAs, and Homepage metrics across the website.</p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleResetSettings}>
              Reset Defaults
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              <Save size={14} aria-hidden="true" /> {saving ? 'Saving…' : 'Save Settings'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="stBrand">Primary Brand Name</label>
              <input
                id="stBrand"
                type="text"
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="stSubBrand">Sub-Brand / Label</label>
              <input
                id="stSubBrand"
                type="text"
                value={form.subBrand}
                onChange={(e) => setForm({ ...form, subBrand: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="stPhone">Display Phone Number</label>
              <input
                id="stPhone"
                type="text"
                value={form.contact.phoneDisplay}
                onChange={(e) => updateContact('phoneDisplay', e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="stWaNum">WhatsApp Number (Country Code + Digits)</label>
              <input
                id="stWaNum"
                type="text"
                value={form.contact.whatsappNumber}
                onChange={(e) => updateContact('whatsappNumber', e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="stEmail">Public Contact Email</label>
              <input
                id="stEmail"
                type="email"
                value={form.contact.email}
                onChange={(e) => updateContact('email', e.target.value)}
              />
              <span className="hint">
                Quick pick:{' '}
                <button
                  type="button"
                  className="link-inline-btn"
                  onClick={() => updateContact('email', 'help@doodeeindia.com')}
                >
                  help@doodeeindia.com
                </button>
                {' · '}
                <button
                  type="button"
                  className="link-inline-btn"
                  onClick={() => updateContact('email', 'hello@doodeeindia.com')}
                >
                  hello@doodeeindia.com
                </button>
              </span>
            </div>
            <div className="form-field">
              <label htmlFor="stHours">Business Hours</label>
              <input
                id="stHours"
                type="text"
                value={form.contact.hours}
                onChange={(e) => updateContact('hours', e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="stLocation">Base Location</label>
              <input
                id="stLocation"
                type="text"
                value={form.contact.location}
                onChange={(e) => updateContact('location', e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="stMapUrl">Google Maps Link</label>
              <input
                id="stMapUrl"
                type="url"
                value={form.contact.mapUrl}
                onChange={(e) => updateContact('mapUrl', e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="stInstaHandle">Instagram Handle</label>
              <input
                id="stInstaHandle"
                type="text"
                value={form.contact.instagramHandle}
                onChange={(e) => updateContact('instagramHandle', e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="stInstaUrl">Instagram Profile URL</label>
              <input
                id="stInstaUrl"
                type="url"
                value={form.contact.instagramUrl}
                onChange={(e) => updateContact('instagramUrl', e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="stKicker">Hero Eyebrow / Kicker</label>
              <input
                id="stKicker"
                type="text"
                value={form.taglineKicker}
                onChange={(e) => setForm({ ...form, taglineKicker: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="stPrimaryTagline">SEO Tagline</label>
              <input
                id="stPrimaryTagline"
                type="text"
                value={form.taglinePrimary}
                onChange={(e) => setForm({ ...form, taglinePrimary: e.target.value })}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="stWaMsg">Default WhatsApp Greeting</label>
            <textarea
              id="stWaMsg"
              value={form.whatsappDefaultMessage}
              onChange={(e) => setForm({ ...form, whatsappDefaultMessage: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="stFooterTag">Footer Brand Description</label>
            <textarea
              id="stFooterTag"
              value={form.taglineFooter}
              onChange={(e) => setForm({ ...form, taglineFooter: e.target.value })}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
            <div className="checkbox-row" style={{ marginBottom: '12px' }}>
              <input
                id="stShowMetrics"
                type="checkbox"
                checked={form.showTrustMetrics !== false}
                onChange={(e) => setForm({ ...form, showTrustMetrics: e.target.checked })}
              />
              <label htmlFor="stShowMetrics">
                Show Trust Metrics strip on Homepage &amp; About page
              </label>
            </div>

            {form.showTrustMetrics !== false && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)' }}>
                    Trust Metrics (up to 4)
                  </span>
                  {metrics.length < 4 && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={addMetric}>
                      <Plus size={13} aria-hidden="true" /> Add Metric
                    </button>
                  )}
                </div>
                {metrics.map((metric, idx) => (
                  <div key={idx} className="metric-edit-row">
                    <input
                      type="text"
                      aria-label={`Metric ${idx + 1} value`}
                      placeholder="Value (e.g. 25,000+)"
                      value={metric.value || ''}
                      onChange={(e) => updateMetric(idx, 'value', e.target.value)}
                    />
                    <input
                      type="text"
                      aria-label={`Metric ${idx + 1} label`}
                      placeholder="Label (e.g. households served)"
                      value={metric.label || ''}
                      onChange={(e) => updateMetric(idx, 'label', e.target.value)}
                    />
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Remove metric ${idx + 1}`}
                      onClick={() => removeMetric(idx)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} aria-hidden="true" /> {saving ? 'Saving…' : 'Save & Sync Settings'}
            </button>
          </div>
        </div>
      </form>

      <div className="toast-container" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
