import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Package,
  Tags,
  MessageSquareText,
  HelpCircle,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { logOut, getSessionUser } from '../store/authStore';
import { countNewEnquiries, ENQUIRIES_STORAGE_KEY } from '../store/enquiriesData';
import { useSiteSettings } from '../hooks/useSiteSettings';
import '../admin-styles.css';
import logo from '../assets/logo.png';

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const settings = useSiteSettings();
  const sessionUser = getSessionUser();
  const [newEnquiryCount, setNewEnquiryCount] = useState(() => countNewEnquiries());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const refresh = () => setNewEnquiryCount(countNewEnquiries());
    const onStorage = (e) => {
      if (e.key === ENQUIRIES_STORAGE_KEY) refresh();
    };
    window.addEventListener('doodee:data-updated', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('doodee:data-updated', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  async function handleLogOut() {
    setMobileMenuOpen(false);
    await logOut();
    navigate('/admin/login');
  }

  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <div className="admin-layout">
      {/* ===== MOBILE TOP BAR + SLIDE-DOWN DRAWER ===== */}
      <header className="admin-mobile-bar">
        <div className="admin-mobile-brand">
          <img src={logo} alt={`${settings.brandName} logo`} />
          <span>{settings.brandName} Console</span>
        </div>
        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={mobileMenuOpen ? 'Close admin menu' : 'Open admin menu'}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((v) => !v)}
        >
          {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <nav className="admin-mobile-drawer" aria-label="Mobile admin navigation">
          <NavLink to="/admin/dashboard" onClick={closeMobile} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <Package size={17} aria-hidden="true" /> Products
            </span>
          </NavLink>
          <NavLink to="/admin/categories" onClick={closeMobile} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <Tags size={17} aria-hidden="true" /> Categories
            </span>
          </NavLink>
          <NavLink to="/admin/enquiries" onClick={closeMobile} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <MessageSquareText size={17} aria-hidden="true" /> Enquiries
            </span>
            {newEnquiryCount > 0 && <span className="sidebar-count-pill">{newEnquiryCount}</span>}
          </NavLink>
          <NavLink to="/admin/faqs" onClick={closeMobile} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <HelpCircle size={17} aria-hidden="true" /> FAQs
            </span>
          </NavLink>
          <NavLink to="/admin/settings" onClick={closeMobile} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <Settings size={17} aria-hidden="true" /> Settings &amp; DB
            </span>
          </NavLink>
          <a href="#/" target="_blank" rel="noopener noreferrer" onClick={closeMobile}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <ExternalLink size={17} aria-hidden="true" /> View Live Storefront
            </span>
          </a>
          <button type="button" onClick={handleLogOut}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', color: '#fecaca' }}>
              <LogOut size={17} aria-hidden="true" /> Log Out
            </span>
          </button>
        </nav>
      )}

      {/* ===== DESKTOP SIDEBAR ===== */}
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <img src={logo} alt={`${settings.brandName} logo`} />
          <span>
            {settings.brandName}
            <small>Business Console</small>
          </span>
        </div>

        <nav className="sidebar-nav" aria-label="Admin sidebar navigation">
          <div className="sidebar-section-label">Catalogue</div>
          <NavLink to="/admin/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Package size={18} className="icon" aria-hidden="true" /> Products
          </NavLink>
          <NavLink to="/admin/categories" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Tags size={18} className="icon" aria-hidden="true" /> Categories
          </NavLink>

          <div className="sidebar-divider" />
          <div className="sidebar-section-label">Customer &amp; Content</div>
          <NavLink to="/admin/enquiries" className={({ isActive }) => (isActive ? 'active' : '')}>
            <MessageSquareText size={18} className="icon" aria-hidden="true" />
            <span style={{ flex: 1 }}>Enquiries</span>
            {newEnquiryCount > 0 && <span className="sidebar-count-pill">{newEnquiryCount}</span>}
          </NavLink>
          <NavLink to="/admin/faqs" className={({ isActive }) => (isActive ? 'active' : '')}>
            <HelpCircle size={18} className="icon" aria-hidden="true" /> FAQs
          </NavLink>

          <div className="sidebar-divider" />
          <div className="sidebar-section-label">System</div>
          <NavLink to="/admin/settings" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Settings size={18} className="icon" aria-hidden="true" /> Settings &amp; DB
          </NavLink>
          <a href="#/" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={18} className="icon" aria-hidden="true" /> View Live Site
          </a>
        </nav>

        <div className="sidebar-foot">
          {sessionUser && (
            <div className="sidebar-user-chip" title={sessionUser.user}>
              <small>{sessionUser.mode === 'supabase' ? 'Supabase Auth' : 'Local Mode'}</small>
              <span>{sessionUser.user}</span>
            </div>
          )}
          <button type="button" onClick={handleLogOut}>
            <LogOut size={17} className="icon" aria-hidden="true" /> Log Out
          </button>
        </div>
      </aside>

      {/* ===== MAIN WORKSPACE ===== */}
      <main className="admin-main">{children}</main>
    </div>
  );
}
