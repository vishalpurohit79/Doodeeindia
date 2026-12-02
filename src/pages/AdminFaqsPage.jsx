import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Search,
  X,
  HelpCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import {
  FAQS_STORAGE_KEY,
  getFaqs,
  fetchFaqsFromCloud,
  addFaqAsync,
  updateFaqAsync,
  deleteFaqAsync,
  resetFaqsToDefaultAsync,
} from '../store/faqsData';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { usePageMeta } from '../lib/seo';

export default function AdminFaqsPage() {
  usePageMeta({
    title: 'FAQs Manager',
    description: 'Manage customer FAQs displayed across the homepage preview and full FAQ page.',
  });

  const [faqs, setFaqs] = useState(() => getFaqs());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const refresh = () => setFaqs(getFaqs());

  useEffect(() => {
    let mounted = true;
    fetchFaqsFromCloud().then((res) => {
      if (mounted && res.source === 'supabase') refresh();
    });
    const onUpdate = () => refresh();
    const onStorage = (e) => {
      if (e.key === FAQS_STORAGE_KEY) refresh();
    };
    window.addEventListener('doodee:data-updated', onUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      mounted = false;
      window.removeEventListener('doodee:data-updated', onUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const stats = useMemo(() => {
    const activeCount = faqs.filter((f) => f.active).length;
    const featuredCount = faqs.filter((f) => f.featured && f.active).length;
    const hiddenCount = faqs.length - activeCount;
    return {
      total: faqs.length,
      active: activeCount,
      featured: featuredCount,
      hidden: hiddenCount,
    };
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faqs.filter((faq) => {
      if (filterMode === 'featured' && !faq.featured) return false;
      if (filterMode === 'active' && !faq.active) return false;
      if (filterMode === 'hidden' && faq.active) return false;
      if (q) {
        const hay = `${faq.q} ${faq.a}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [faqs, searchQuery, filterMode]);

  const canReorder = !searchQuery.trim() && filterMode === 'all';

  const openAdd = () => {
    setEditingId(null);
    setQuestion('');
    setAnswer('');
    setSortOrder(String(faqs.length + 1));
    setFeatured(false);
    setActive(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (faq) => {
    setEditingId(faq.id);
    setQuestion(faq.q);
    setAnswer(faq.a);
    setSortOrder(String(faq.sortOrder || 1));
    setFeatured(Boolean(faq.featured));
    setActive(faq.active !== false);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    const res = editingId
      ? await updateFaqAsync(editingId, {
          q: question,
          a: answer,
          sortOrder: Number(sortOrder) || 1,
          featured,
          active,
        })
      : await addFaqAsync({
          q: question,
          a: answer,
          sortOrder: Number(sortOrder) || faqs.length + 1,
          featured,
          active,
        });
    setSaving(false);
    if (res.error) {
      setFormError(res.error);
      return;
    }
    setModalOpen(false);
    refresh();
    showToast(
      res.cloudWarning
        ? `Saved locally, cloud sync warning: ${res.cloudWarning}`
        : editingId
        ? 'FAQ updated and synced!'
        : 'FAQ added and synced!',
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleToggleFeatured = async (faq) => {
    const res = await updateFaqAsync(faq.id, { featured: !faq.featured });
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    refresh();
    showToast(
      res.cloudWarning
        ? `Saved locally (${res.cloudWarning})`
        : res.faq?.featured
        ? 'Featured on Homepage preview.'
        : 'Removed from Homepage preview.',
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleToggleActive = async (faq) => {
    const res = await updateFaqAsync(faq.id, { active: !faq.active });
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    refresh();
    showToast(
      res.cloudWarning
        ? `Saved locally (${res.cloudWarning})`
        : `FAQ is now ${faq.active ? 'hidden' : 'active'}.`,
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleMoveOrder = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= faqs.length) return;
    const current = faqs[index];
    const swapWith = faqs[targetIdx];
    const curOrder = Number.isFinite(Number(current.sortOrder)) ? Number(current.sortOrder) : index + 1;
    const swapOrder = Number.isFinite(Number(swapWith.sortOrder)) ? Number(swapWith.sortOrder) : targetIdx + 1;

    const finalCurOrder = curOrder === swapOrder ? targetIdx + 1 : swapOrder;
    const finalSwapOrder = curOrder === swapOrder ? index + 1 : curOrder;

    const r1 = await updateFaqAsync(current.id, { sortOrder: finalCurOrder });
    const r2 = await updateFaqAsync(swapWith.id, { sortOrder: finalSwapOrder });
    refresh();
    if (r1.cloudWarning || r2.cloudWarning) {
      showToast(`Reordered locally (${r1.cloudWarning || r2.cloudWarning})`, 'danger');
    } else {
      showToast(`Moved FAQ ${direction < 0 ? 'up' : 'down'}.`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteFaqAsync(deleteTarget.id);
    setDeleteTarget(null);
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    refresh();
    showToast(
      res.cloudWarning ? `Deleted locally (${res.cloudWarning})` : 'FAQ deleted successfully.',
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleReset = async () => {
    const res = await resetFaqsToDefaultAsync();
    setResetModalOpen(false);
    refresh();
    showToast(
      res.cloudWarning
        ? `Reset locally, cloud warning: ${res.cloudWarning}`
        : 'Default DooDee FAQs restored!',
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  return (
    <AdminLayout>
      <div className="admin-topbar">
        <div>
          <h1>FAQs Manager</h1>
          <p>
            Manage questions &amp; answers across the Homepage preview and full FAQ page{' '}
            {isSupabaseConfigured() ? '(synced live with Supabase).' : '(local fallback mode).'}
          </p>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setResetModalOpen(true)}>
            <RotateCcw size={15} aria-hidden="true" /> Reset Defaults
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} aria-hidden="true" /> Add FAQ
          </button>
        </div>
      </div>

      <section className="stat-grid" aria-label="FAQ summary">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Questions</span>
            <span className="stat-icon">
              <HelpCircle size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-sub">Complete FAQ library</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Active FAQs</span>
            <span className="stat-icon">
              <Eye size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.active}</div>
          <div className="stat-sub">Published on FAQ page</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Homepage Preview</span>
            <span className="stat-icon">
              <Star size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.featured}</div>
          <div className="stat-sub">Pinned to landing accordion</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Hidden Drafts</span>
            <span className="stat-icon">
              <EyeOff size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.hidden}</div>
          <div className="stat-sub">Excluded from public view</div>
        </div>
      </section>

      <div className="console-toolbar">
        <div className="console-toolbar-left">
          <div className="search-box">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions or answers…"
              aria-label="Search FAQs"
            />
          </div>
          <div className="segmented-control" role="group" aria-label="Filter FAQs">
            {[
              { id: 'all', label: `All (${stats.total})` },
              { id: 'featured', label: `Featured (${stats.featured})` },
              { id: 'active', label: `Active (${stats.active})` },
              { id: 'hidden', label: `Hidden (${stats.hidden})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`segmented-btn ${filterMode === tab.id ? 'active' : ''}`}
                onClick={() => setFilterMode(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        {!canReorder && (
          <div className="console-toolbar-right">
            <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
              Clear search &amp; filter to reorder
            </span>
          </div>
        )}
      </div>

      <div className="table-card">
        {filteredFaqs.length === 0 ? (
          <div className="empty-table-state">
            <div className="empty-icon-wrap">
              <HelpCircle size={24} aria-hidden="true" />
            </div>
            <h3>No FAQs found</h3>
            <p>Adjust your filter or add a new FAQ entry.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: '115px' }}>Order</th>
                <th>Question &amp; Answer</th>
                <th style={{ width: '110px' }}>Homepage</th>
                <th style={{ width: '110px' }}>Visibility</th>
                <th style={{ width: '110px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFaqs.map((faq, idx) => (
                <tr key={faq.id}>
                  <td data-label="Order">
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <strong style={{ minWidth: '24px' }}>#{faq.sortOrder ?? idx + 1}</strong>
                      {canReorder && (
                        <>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={idx === 0}
                            onClick={() => handleMoveOrder(idx, -1)}
                            title="Move up"
                            aria-label={`Move FAQ ${idx + 1} up`}
                          >
                            <ArrowUp size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={idx === faqs.length - 1}
                            onClick={() => handleMoveOrder(idx, 1)}
                            title="Move down"
                            aria-label={`Move FAQ ${idx + 1} down`}
                          >
                            <ArrowDown size={13} aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                  <td data-label="Question & Answer">
                    <div className="row-product-name" style={{ marginBottom: '4px' }}>
                      {faq.q}
                    </div>
                    <div className="row-product-desc" style={{ maxWidth: '540px', whiteSpace: 'normal' }}>
                      {faq.a.length > 155 ? `${faq.a.slice(0, 155)}…` : faq.a}
                    </div>
                  </td>
                  <td data-label="Homepage">
                    <button
                      type="button"
                      className={`icon-btn ${faq.featured ? 'active-star' : ''}`}
                      onClick={() => handleToggleFeatured(faq)}
                      title={faq.featured ? 'Remove from Homepage preview' : 'Pin to Homepage preview'}
                      aria-label={faq.featured ? 'Unfeature FAQ' : 'Feature FAQ'}
                    >
                      <Star size={15} fill={faq.featured ? 'currentColor' : 'none'} aria-hidden="true" />
                    </button>
                  </td>
                  <td data-label="Visibility">
                    <button
                      type="button"
                      className={`status-toggle-btn ${faq.active ? 'is-active' : 'is-hidden'}`}
                      onClick={() => handleToggleActive(faq)}
                    >
                      {faq.active ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td data-label="Actions">
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit FAQ: ${faq.q}`}
                        onClick={() => openEdit(faq)}
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Delete FAQ: ${faq.q}`}
                        onClick={() => setDeleteTarget(faq)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ADD / EDIT FAQ MODAL */}
      <div
        className={`modal-overlay ${modalOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!modalOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setModalOpen(false);
        }}
      >
        <div className="modal-card modal-compact">
          <div className="modal-head">
            <h2>{editingId ? 'Edit FAQ' : 'Add FAQ'}</h2>
            <button
              type="button"
              className="modal-close"
              aria-label="Close FAQ dialog"
              onClick={() => setModalOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-field">
              <label htmlFor="faqQuestion">Question *</label>
              <input
                id="faqQuestion"
                type="text"
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Do you offer Pan-India wholesale delivery?"
              />
            </div>

            <div className="form-field">
              <label htmlFor="faqAnswer">Answer *</label>
              <textarea
                id="faqAnswer"
                required
                rows={4}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write a clear, helpful response for customers…"
              />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="faqOrder">Sort Order</label>
                <input
                  id="faqOrder"
                  type="number"
                  min="1"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'flex-end' }}>
                <div className="checkbox-row" style={{ marginBottom: 0 }}>
                  <input
                    id="faqFeatured"
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                  />
                  <label htmlFor="faqFeatured">Feature on Homepage</label>
                </div>
                <div className="checkbox-row" style={{ marginBottom: 0 }}>
                  <input
                    id="faqActive"
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                  />
                  <label htmlFor="faqActive">Active (visible on FAQ page)</label>
                </div>
              </div>
            </div>

            {formError && <p className="login-error show">{formError}</p>}

            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save FAQ'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* DELETE FAQ MODAL */}
      <div
        className={`modal-overlay ${deleteTarget ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!deleteTarget}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDeleteTarget(null);
        }}
      >
        <div className="modal-card modal-compact confirm-card">
          <div className="icon" style={{ background: '#FDE8E6', color: '#B42318' }}>
            <Trash2 size={24} aria-hidden="true" />
          </div>
          <h2>Delete this FAQ?</h2>
          <p>“{deleteTarget?.q}” will be removed permanently.</p>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleConfirmDelete}>
              Delete FAQ
            </button>
          </div>
        </div>
      </div>

      {/* RESET FAQS MODAL */}
      <div
        className={`modal-overlay ${resetModalOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!resetModalOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setResetModalOpen(false);
        }}
      >
        <div className="modal-card modal-compact confirm-card">
          <div className="icon" style={{ background: '#FFF5EB', color: 'var(--saffron)' }}>
            <RotateCcw size={24} aria-hidden="true" />
          </div>
          <h2>Restore Default FAQs?</h2>
          <p>Replaces the current FAQ list with the default DooDee India questions and pushes to Supabase.</p>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setResetModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleReset}>
              Restore FAQs
            </button>
          </div>
        </div>
      </div>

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
