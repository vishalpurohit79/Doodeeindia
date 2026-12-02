import { useState, useEffect, useMemo } from 'react';
import {
  Phone,
  MessageSquare,
  Trash2,
  RefreshCw,
  Download,
  Search,
  MapPin,
  Package,
  Hash,
  CheckCircle2,
  Inbox,
  Clock,
  Save,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import {
  ENQUIRY_STATUSES,
  ENQUIRIES_STORAGE_KEY,
  getEnquiriesLocal,
  fetchEnquiriesFromCloud,
  updateEnquiryAsync,
  deleteEnquiryAsync,
} from '../store/enquiriesData';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { usePageMeta } from '../lib/seo';

const STATUS_LABELS = {
  new: 'New Lead',
  contacted: 'Contacted',
  quoted: 'Quoted',
  closed: 'Closed',
};

function sanitizeCsvCell(val) {
  const str = String(val ?? '');
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export default function AdminEnquiriesPage() {
  usePageMeta({
    title: 'Enquiries & Leads',
    description: 'View and respond to customer & bulk enquiries from the DooDee India website.',
  });

  const site = useSiteSettings();
  const [enquiries, setEnquiries] = useState(() => getEnquiriesLocal());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(false);
  const [cloudNotice, setCloudNotice] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const loadFromCloud = async () => {
    setLoading(true);
    const res = await fetchEnquiriesFromCloud();
    setLoading(false);
    setEnquiries(res.enquiries || getEnquiriesLocal());
    if (res.source === 'local-fallback' && res.error) {
      setCloudNotice(res.error);
    } else {
      setCloudNotice('');
    }
  };

  useEffect(() => {
    let active = true;
    fetchEnquiriesFromCloud().then((res) => {
      if (!active) return;
      setEnquiries(res.enquiries || getEnquiriesLocal());
      if (res.source === 'local-fallback' && res.error) {
        setCloudNotice(res.error);
      } else {
        setCloudNotice('');
      }
    });
    const onUpdate = () => setEnquiries(getEnquiriesLocal());
    const onStorage = (e) => {
      if (e.key === ENQUIRIES_STORAGE_KEY) onUpdate();
    };
    window.addEventListener('doodee:data-updated', onUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('doodee:data-updated', onUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const counts = useMemo(() => {
    return {
      all: enquiries.length,
      new: enquiries.filter((e) => e.status === 'new').length,
      activeWork: enquiries.filter((e) => e.status === 'contacted' || e.status === 'quoted').length,
      contacted: enquiries.filter((e) => e.status === 'contacted').length,
      quoted: enquiries.filter((e) => e.status === 'quoted').length,
      closed: enquiries.filter((e) => e.status === 'closed').length,
    };
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (filterStatus !== 'all' && e.status !== filterStatus) return false;
      if (q) {
        const hay = [
          e.customerName,
          e.customerPhone,
          e.productName,
          e.enquiryType,
          e.pincode,
          e.message,
          e.adminNotes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, searchQuery, filterStatus]);

  const handleStatusChange = async (enq, nextStatus) => {
    const res = await updateEnquiryAsync(enq.id, { status: nextStatus });
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    setEnquiries(getEnquiriesLocal());
    showToast(
      res.cloudWarning
        ? `Updated locally, cloud warning: ${res.cloudWarning}`
        : `Marked "${enq.customerName}" as ${STATUS_LABELS[nextStatus] || nextStatus}`,
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleSaveNotes = async (enq) => {
    const nextNotes = noteDrafts[enq.id] ?? enq.adminNotes ?? '';
    const res = await updateEnquiryAsync(enq.id, { adminNotes: nextNotes });
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    setEnquiries(getEnquiriesLocal());
    showToast(
      res.cloudWarning ? `Saved locally (${res.cloudWarning})` : 'Admin note saved & synced!',
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteEnquiryAsync(deleteTarget.id);
    setDeleteTarget(null);
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    setEnquiries(getEnquiriesLocal());
    showToast(
      res.cloudWarning ? `Removed locally (${res.cloudWarning})` : 'Enquiry deleted.',
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      showToast('No matching enquiries to export.', 'danger');
      return;
    }
    const headers = [
      'Date',
      'Status',
      'Type',
      'Source',
      'Customer Name',
      'Phone / WhatsApp',
      'Product',
      'Quantity',
      'Pincode',
      'Message',
      'Admin Notes',
    ];
    const rows = filtered.map((e) => [
      new Date(e.createdAt).toLocaleString('en-IN'),
      STATUS_LABELS[e.status] || e.status,
      e.enquiryType,
      e.source,
      e.customerName,
      e.customerPhone,
      e.productName || '',
      e.quantity || '',
      e.pincode || '',
      e.message,
      e.adminNotes || '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doodee-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filtered.length} enquiry row(s) as CSV.`);
  };

  const whatsappReplyHref = (enq) => {
    const cleanPhone = String(enq.customerPhone || '').replace(/\D/g, '');
    const targetNumber =
      cleanPhone.length === 10
        ? `91${cleanPhone}`
        : cleanPhone.length >= 11
        ? cleanPhone
        : site.contact.whatsappNumber;
    const text = `Namaste ${enq.customerName}, thank you for contacting ${site.brandName} regarding ${enq.productName || enq.enquiryType}. `;
    return `https://wa.me/${targetNumber}?text=${encodeURIComponent(text)}`;
  };

  return (
    <AdminLayout>
      <div className="admin-topbar">
        <div>
          <h1>Enquiries &amp; Leads</h1>
          <p>
            Customer &amp; wholesale quote requests captured directly from your website{' '}
            {isSupabaseConfigured() ? '(live Supabase inbox).' : '(browser storage fallback).'}
          </p>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-ghost" onClick={handleExportCsv}>
            <Download size={15} aria-hidden="true" /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={loadFromCloud} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" /> {loading ? 'Refreshing…' : 'Sync Inbox'}
          </button>
        </div>
      </div>

      <section className="stat-grid" aria-label="Enquiry pipeline overview">
        <button
          type="button"
          className="stat-card clickable"
          style={{ textAlign: 'left', fontFamily: 'inherit' }}
          onClick={() => setFilterStatus('all')}
        >
          <div className="stat-top">
            <span className="stat-label">Total Leads</span>
            <span className="stat-icon">
              <Inbox size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{counts.all}</div>
          <div className="stat-sub">All recorded enquiries</div>
        </button>

        <button
          type="button"
          className="stat-card clickable"
          style={{ textAlign: 'left', fontFamily: 'inherit' }}
          onClick={() => setFilterStatus('new')}
        >
          <div className="stat-top">
            <span className="stat-label">New Unread</span>
            <span className="stat-icon">
              <Clock size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value" style={{ color: counts.new > 0 ? 'var(--crimson)' : undefined }}>
            {counts.new}
          </div>
          <div className="stat-sub">Awaiting first response</div>
        </button>

        <button
          type="button"
          className="stat-card clickable"
          style={{ textAlign: 'left', fontFamily: 'inherit' }}
          onClick={() => setFilterStatus('quoted')}
        >
          <div className="stat-top">
            <span className="stat-label">Active Pipeline</span>
            <span className="stat-icon">
              <MessageSquare size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{counts.activeWork}</div>
          <div className="stat-sub">
            {counts.contacted} contacted · {counts.quoted} quoted
          </div>
        </button>

        <button
          type="button"
          className="stat-card clickable"
          style={{ textAlign: 'left', fontFamily: 'inherit' }}
          onClick={() => setFilterStatus('closed')}
        >
          <div className="stat-top">
            <span className="stat-label">Closed / Won</span>
            <span className="stat-icon">
              <CheckCircle2 size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{counts.closed}</div>
          <div className="stat-sub">Completed conversations</div>
        </button>
      </section>

      {cloudNotice && (
        <div className="admin-sync-notice">
          <div className="banner-msg">
            <strong>Cloud Inbox Note:</strong> Showing locally captured leads because cloud read returned:{' '}
            {cloudNotice}. Sign in with your Supabase admin account to read cross-device enquiries under strict RLS.
          </div>
        </div>
      )}

      <div className="console-toolbar">
        <div className="console-toolbar-left">
          <div className="search-box">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, phone, product, pincode…"
              aria-label="Search enquiries"
            />
          </div>
          <div className="segmented-control" role="group" aria-label="Filter enquiries by status">
            {['all', ...ENQUIRY_STATUSES].map((status) => (
              <button
                key={status}
                type="button"
                className={`segmented-btn ${filterStatus === status ? 'active' : ''}`}
                onClick={() => setFilterStatus(status)}
              >
                {status === 'all'
                  ? `All (${counts.all})`
                  : `${STATUS_LABELS[status]} (${counts[status]})`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="table-card">
          <div className="empty-table-state">
            <div className="empty-icon-wrap">
              <Inbox size={24} aria-hidden="true" />
            </div>
            <h3>No {filterStatus === 'all' ? '' : `${filterStatus} `}enquiries found</h3>
            <p>
              {searchQuery
                ? 'Try clearing your search filter to see all leads.'
                : 'New quote and wholesale requests from your Contact page and Product modals will appear here.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="enquiry-list">
          {filtered.map((enq) => {
            const noteValue = noteDrafts[enq.id] ?? enq.adminNotes ?? '';
            return (
              <article key={enq.id} className="enquiry-card">
                <div className="enquiry-card-head">
                  <div>
                    <div className="enquiry-title-row">
                      <span className={`enquiry-status-pill status-${enq.status}`}>
                        {STATUS_LABELS[enq.status] || enq.status}
                      </span>
                      <h3>{enq.customerName}</h3>
                      <span className="badge-pill">{enq.enquiryType}</span>
                    </div>
                    <div className="enquiry-meta">
                      <span>
                        <Phone size={13} aria-hidden="true" /> {enq.customerPhone}
                      </span>
                      {enq.pincode && (
                        <span>
                          <MapPin size={13} aria-hidden="true" /> PIN {enq.pincode}
                        </span>
                      )}
                      {enq.productName && (
                        <span>
                          <Package size={13} aria-hidden="true" /> {enq.productName}
                        </span>
                      )}
                      {enq.quantity && (
                        <span>
                          <Hash size={13} aria-hidden="true" /> Qty: {enq.quantity}
                        </span>
                      )}
                      <span>{new Date(enq.createdAt).toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="enquiry-head-controls">
                    <select
                      aria-label={`Change status for ${enq.customerName}`}
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq, e.target.value)}
                      className="admin-select"
                    >
                      {ENQUIRY_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s] || s}
                        </option>
                      ))}
                    </select>
                    {enq.status === 'new' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleStatusChange(enq, 'contacted')}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" /> Mark Contacted
                      </button>
                    )}
                    <a
                      href={whatsappReplyHref(enq)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-dark btn-sm"
                    >
                      <MessageSquare size={14} aria-hidden="true" /> WhatsApp Reply
                    </a>
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Delete enquiry from ${enq.customerName}`}
                      onClick={() => setDeleteTarget(enq)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="enquiry-message">{enq.message}</p>

                <div className="enquiry-notes-row">
                  <input
                    type="text"
                    placeholder="Add internal notes (e.g. Sent wholesale rate card, follow up Friday)…"
                    aria-label={`Internal notes for ${enq.customerName}`}
                    value={noteValue}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))}
                  />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleSaveNotes(enq)}>
                    <Save size={13} aria-hidden="true" /> Save Note
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* DELETE ENQUIRY MODAL */}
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
          <h2>Delete Enquiry?</h2>
          <p>
            Remove the enquiry from <strong>{deleteTarget?.customerName}</strong> permanently?
          </p>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleConfirmDelete}>
              Delete Enquiry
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
