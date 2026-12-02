import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Search,
  X,
  AlertTriangle,
  Tags,
  Eye,
  EyeOff,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import {
  getCategories,
  getCategoryById,
  addCategoryAsync,
  updateCategoryAsync,
  deleteCategoryAsync,
  countProductsInCategory,
  resetCategoriesAndSyncAsync,
  fetchCatalogFromCloud,
  slugifyText,
} from '../store/productsData';
import { usePageMeta } from '../lib/seo';

const BRAND_COLORS = [
  '#C8281E',
  '#F46B16',
  '#FFB800',
  '#7A3412',
  '#2D5F3F',
  '#1E40AF',
  '#6B21A8',
  '#1C1917',
];

export default function AdminCategoriesPage() {
  usePageMeta({
    title: 'Categories',
    description: 'Manage product categories, storefront tabs, brand color accents, and sort order.',
  });

  const [categories, setCategories] = useState(() => getCategories());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catSortOrder, setCatSortOrder] = useState('');
  const [catColor, setCatColor] = useState('#C8281E');
  const [catActive, setCatActive] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [reassignToId, setReassignToId] = useState('');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const refresh = () => {
    setCategories(getCategories());
  };

  useEffect(() => {
    let active = true;
    fetchCatalogFromCloud().then((res) => {
      if (active && res.source === 'supabase') refresh();
    });
    const onUpdated = () => refresh();
    window.addEventListener('doodee:data-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('doodee:data-updated', onUpdated);
    };
  }, []);

  const stats = useMemo(() => {
    const activeCount = categories.filter((c) => c.active).length;
    const hiddenCount = categories.length - activeCount;
    const totalProducts = categories.reduce((acc, c) => acc + countProductsInCategory(c.id), 0);
    return {
      total: categories.length,
      active: activeCount,
      hidden: hiddenCount,
      totalProducts,
    };
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((cat) => {
      if (statusFilter === 'active' && !cat.active) return false;
      if (statusFilter === 'hidden' && cat.active) return false;
      if (q) {
        const hay = `${cat.label} ${cat.slug} ${cat.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categories, searchQuery, statusFilter]);

  const canReorder = !searchQuery.trim() && statusFilter === 'all';

  const openAddModal = () => {
    const maxOrder = categories.length > 0 ? Math.max(...categories.map((c) => c.sortOrder || 0)) : 0;
    setEditingId(null);
    setCatName('');
    setCatSlug('');
    setCatSortOrder(String(maxOrder + 1));
    setCatColor('#C8281E');
    setCatActive(true);
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (id) => {
    const cat = getCategoryById(id);
    if (!cat) return;
    setEditingId(id);
    setCatName(cat.label);
    setCatSlug(cat.slug);
    setCatSortOrder(String(cat.sortOrder ?? ''));
    setCatColor(cat.color || '#C8281E');
    setCatActive(cat.active !== false);
    setFormError('');
    setFormModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    const result = editingId
      ? await updateCategoryAsync(editingId, {
          label: catName,
          slug: catSlug,
          color: catColor,
          sortOrder: catSortOrder,
          active: catActive,
        })
      : await addCategoryAsync(catName, catColor, catSlug, catSortOrder);

    if (!editingId && !result.error && catActive === false) {
      await updateCategoryAsync(result.id, { active: false });
    }

    setSaving(false);

    if (result.error) {
      setFormError(result.error);
      return;
    }

    setFormModalOpen(false);
    refresh();
    if (result.cloudWarning) {
      showToast(`Saved locally, cloud warning: ${result.cloudWarning}`, 'danger');
    } else {
      showToast(editingId ? `Updated "${result.label}"` : `Added category "${result.label}"`);
    }
  };

  const handleToggleActive = async (cat) => {
    const res = await updateCategoryAsync(cat.id, { active: !cat.active });
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    refresh();
    if (res.cloudWarning) {
      showToast(`Updated locally, cloud warning: ${res.cloudWarning}`, 'danger');
    } else {
      showToast(`"${cat.label}" is now ${res.active ? 'active' : 'hidden'}.`);
    }
  };

  const handleMoveOrder = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[index];
    const swapWith = categories[targetIdx];
    const curOrder = Number.isFinite(Number(current.sortOrder)) ? Number(current.sortOrder) : index + 1;
    const swapOrder = Number.isFinite(Number(swapWith.sortOrder)) ? Number(swapWith.sortOrder) : targetIdx + 1;

    const finalCurOrder = curOrder === swapOrder ? targetIdx + 1 : swapOrder;
    const finalSwapOrder = curOrder === swapOrder ? index + 1 : curOrder;

    const r1 = await updateCategoryAsync(current.id, { sortOrder: finalCurOrder });
    const r2 = await updateCategoryAsync(swapWith.id, { sortOrder: finalSwapOrder });
    refresh();
    if (r1.cloudWarning || r2.cloudWarning) {
      showToast(`Reordered locally, cloud warning: ${r1.cloudWarning || r2.cloudWarning}`, 'danger');
    } else {
      showToast(`Moved "${current.label}" ${direction < 0 ? 'up' : 'down'}`);
    }
  };

  const openDeleteModal = (id) => {
    if (categories.length <= 1) {
      showToast('Keep at least one category on your store.', 'danger');
      return;
    }
    const others = categories.filter((c) => c.id !== id);
    setDeleteTargetId(id);
    setReassignToId(others[0]?.id || '');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    const target = getCategoryById(deleteTargetId);
    const inUse = countProductsInCategory(deleteTargetId);
    const res = await deleteCategoryAsync(deleteTargetId, inUse > 0 ? reassignToId : undefined);
    setDeleteTargetId(null);

    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    refresh();
    if (res.cloudWarning) {
      showToast(`Removed locally, cloud warning: ${res.cloudWarning}`, 'danger');
    } else {
      showToast(
        res.reassigned > 0
          ? `Deleted "${target?.label}" and moved ${res.reassigned} product(s)`
          : `Deleted "${target?.label}"`
      );
    }
  };

  const handleResetDefaults = async () => {
    const res = await resetCategoriesAndSyncAsync();
    setResetModalOpen(false);
    if (!res.ok) {
      showToast(res.error || 'Could not reset categories.', 'danger');
      return;
    }
    refresh();
    showToast(
      res.cloudWarning
        ? `Reset locally (${res.cloudWarning})`
        : 'Default categories restored and synced!'
    );
  };

  const deleteTarget = deleteTargetId ? getCategoryById(deleteTargetId) : null;
  const deleteInUseCount = deleteTargetId ? countProductsInCategory(deleteTargetId) : 0;

  return (
    <AdminLayout>
      <div className="admin-topbar">
        <div>
          <h1>Product Categories</h1>
          <p>Organize storefront filter tabs, brand dot colors, display order, and category visibility.</p>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setResetModalOpen(true)}>
            <RotateCcw size={15} aria-hidden="true" /> Reset Defaults
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} aria-hidden="true" /> Add Category
          </button>
        </div>
      </div>

      <section className="stat-grid" aria-label="Category overview">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Categories</span>
            <span className="stat-icon">
              <Tags size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-sub">Catalog lines configured</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Active Tabs</span>
            <span className="stat-icon">
              <Eye size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.active}</div>
          <div className="stat-sub">Visible on storefront filters</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Hidden Drafts</span>
            <span className="stat-icon">
              <EyeOff size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.hidden}</div>
          <div className="stat-sub">Disabled from public tabs</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Categorized Products</span>
            <span className="stat-icon">
              <Tags size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.totalProducts}</div>
          <div className="stat-sub">Linked across all lines</div>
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
              placeholder="Search category name or slug…"
              aria-label="Search categories"
            />
          </div>
          <div className="segmented-control" role="group" aria-label="Filter categories by visibility">
            {[
              { id: 'all', label: `All (${stats.total})` },
              { id: 'active', label: `Active (${stats.active})` },
              { id: 'hidden', label: `Hidden (${stats.hidden})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`segmented-btn ${statusFilter === tab.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        {!canReorder && (
          <div className="console-toolbar-right">
            <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
              Clear search &amp; filter to reorder tabs
            </span>
          </div>
        )}
      </div>

      {filteredCategories.length === 0 ? (
        <div className="table-card">
          <div className="empty-table-state">
            <div className="empty-icon-wrap">
              <Tags size={24} aria-hidden="true" />
            </div>
            <h3>No categories match this filter</h3>
            <p>Try clearing your search query or switching back to All categories.</p>
          </div>
        </div>
      ) : (
        <div className="cat-grid">
          {filteredCategories.map((cat, idx) => {
            const count = countProductsInCategory(cat.id);
            return (
              <div key={cat.id} className="cat-card">
                <div className="cat-card-head">
                  <span
                    className="cat-color-dot"
                    style={{ background: cat.color || '#C8281E' }}
                    aria-hidden="true"
                  />
                  <div className="cat-card-name">
                    <h3>{cat.label}</h3>
                    <code>/{cat.slug}</code>
                  </div>
                  <button
                    type="button"
                    className={`status-toggle-btn ${cat.active ? 'is-active' : 'is-hidden'}`}
                    onClick={() => handleToggleActive(cat)}
                    title={cat.active ? 'Click to hide category' : 'Click to activate category'}
                  >
                    {cat.active ? 'Active' : 'Hidden'}
                  </button>
                </div>

                <div className="cat-card-meta">
                  <span>
                    {count} {count === 1 ? 'product' : 'products'}
                  </span>
                  <span>
                    Sort Order: <strong>#{cat.sortOrder ?? idx + 1}</strong>
                  </span>
                </div>

                <div className="cat-card-actions">
                  {canReorder && (
                    <>
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={idx === 0}
                        onClick={() => handleMoveOrder(idx, -1)}
                        title="Move up"
                        aria-label={`Move ${cat.label} up`}
                      >
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={idx === categories.length - 1}
                        onClick={() => handleMoveOrder(idx, 1)}
                        title="Move down"
                        aria-label={`Move ${cat.label} down`}
                      >
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => openEditModal(cat.id)}
                  >
                    <Pencil size={13} aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => openDeleteModal(cat.id)}
                    title={`Delete ${cat.label}`}
                    aria-label={`Delete ${cat.label}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          {canReorder && (
            <button type="button" className="add-cat-card" onClick={openAddModal}>
              <Plus size={22} aria-hidden="true" />
              <span>Add New Category</span>
            </button>
          )}
        </div>
      )}

      {/* ADD / EDIT CATEGORY MODAL */}
      <div
        className={`modal-overlay ${formModalOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!formModalOpen}
        aria-labelledby="catModalTitle"
        onClick={(e) => {
          if (e.target === e.currentTarget) setFormModalOpen(false);
        }}
      >
        <div className="modal-card modal-compact">
          <div className="modal-head">
            <h2 id="catModalTitle">{editingId ? 'Edit Category' : 'Add Category'}</h2>
            <button
              type="button"
              className="modal-close"
              aria-label="Close category dialog"
              onClick={() => setFormModalOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={handleSaveCategory} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-field">
              <label htmlFor="catName">Category Display Name *</label>
              <input
                id="catName"
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Doo-Dee Festive Combos"
              />
              {!editingId && (
                <span className="hint">
                  URL slug preview: <code>{catSlug.trim() ? slugifyText(catSlug) : slugifyText(catName)}</code>
                </span>
              )}
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="catSlug">URL Slug</label>
                <input
                  id="catSlug"
                  type="text"
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="auto-generated-slug"
                />
              </div>
              <div className="form-field">
                <label htmlFor="catSortOrder">Sort Order</label>
                <input
                  id="catSortOrder"
                  type="number"
                  min="1"
                  value={catSortOrder}
                  onChange={(e) => setCatSortOrder(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label>Brand Accent Color</label>
              <div className="color-swatch-row">
                {BRAND_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`color-swatch ${catColor.toUpperCase() === hex.toUpperCase() ? 'selected' : ''}`}
                    style={{ background: hex }}
                    aria-label={`Select color ${hex}`}
                    onClick={() => setCatColor(hex)}
                  />
                ))}
                <label className="color-picker-row" style={{ marginLeft: '6px' }}>
                  <input
                    id="catColor"
                    type="color"
                    value={catColor}
                    onChange={(e) => setCatColor(e.target.value)}
                    aria-label="Custom accent color picker"
                  />
                  <code>{catColor}</code>
                </label>
              </div>
            </div>

            <div className="checkbox-row">
              <input
                id="catActive"
                type="checkbox"
                checked={catActive}
                onChange={(e) => setCatActive(e.target.checked)}
              />
              <label htmlFor="catActive">Active (show tab on storefront &amp; filter bar)</label>
            </div>

            {formError && <p className="login-error show">{formError}</p>}

            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* DELETE CATEGORY MODAL */}
      <div
        className={`modal-overlay ${deleteTargetId ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!deleteTargetId}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDeleteTargetId(null);
        }}
      >
        <div className="modal-card modal-compact confirm-card">
          <div className="icon" style={{ background: '#FDE8E6', color: '#B42318' }}>
            <AlertTriangle size={24} aria-hidden="true" />
          </div>
          <h2>Delete “{deleteTarget?.label}”?</h2>
          <p>
            {deleteInUseCount > 0
              ? `This category currently holds ${deleteInUseCount} product(s). Choose a category below to reassign them before deleting.`
              : 'This empty category will be permanently deleted from your local store and Supabase.'}
          </p>

          {deleteInUseCount > 0 && (
            <div className="delete-cat-warning">
              <strong>Reassign {deleteInUseCount} product(s) to:</strong>
              <div className="form-field" style={{ marginTop: '8px' }}>
                <select
                  aria-label="Reassign products to category"
                  value={reassignToId}
                  onChange={(e) => setReassignToId(e.target.value)}
                >
                  {categories
                    .filter((c) => c.id !== deleteTargetId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}

          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTargetId(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleConfirmDelete}>
              {deleteInUseCount > 0 ? 'Reassign & Delete' : 'Delete Category'}
            </button>
          </div>
        </div>
      </div>

      {/* RESET CATEGORIES MODAL */}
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
          <h2>Restore Default Categories?</h2>
          <p>
            This restores the original DooDee category lineup &amp; sort orders and pushes them to Supabase.
          </p>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setResetModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleResetDefaults}>
              Restore Categories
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
