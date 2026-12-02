import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import logo from '../assets/logo.png';
import { buildWhatsappUrl } from '../config/siteConfig';
import { useSiteSettings } from '../hooks/useSiteSettings';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const settings = useSiteSettings();

  const isActive = (path) => (location.pathname === path ? 'active' : '');
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <header className="site-header">
        <nav className="nav" aria-label="Primary navigation">
          <Link to="/" className="brand" onClick={closeMenu}>
            <img src={logo} alt={`${settings.brandName} logo`} className="logo-img" />
            <span>
              {settings.brandName}
              <small>{settings.subBrand}</small>
            </span>
          </Link>

          <ul className={`nav-links${menuOpen ? ' open' : ''}`} id="navLinks">
            <li>
              <Link to="/about" className={isActive('/about')} onClick={closeMenu}>
                About
              </Link>
            </li>
            <li>
              <Link to="/products" className={isActive('/products')} onClick={closeMenu}>
                Products
              </Link>
            </li>
            <li>
              <Link to="/process" className={isActive('/process')} onClick={closeMenu}>
                Our Process
              </Link>
            </li>
            <li>
              <Link to="/faq" className={isActive('/faq')} onClick={closeMenu}>
                FAQs
              </Link>
            </li>
            <li>
              <Link to="/contact" className={isActive('/contact')} onClick={closeMenu}>
                Contact
              </Link>
            </li>
          </ul>

          <div className="nav-cta">
            <Link to="/contact" className="btn btn-ghost btn-sm" onClick={closeMenu}>
              Contact
            </Link>
            <a
              href={buildWhatsappUrl(settings.whatsappDefaultMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm nav-wa-btn"
              aria-label={`Chat with ${settings.brandName} on WhatsApp`}
            >
              <span className="nav-wa-full">WhatsApp Us</span>
              <span className="nav-wa-short">WhatsApp</span>
            </a>
            <button
              type="button"
              className="nav-toggle"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="navLinks"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </nav>
      </header>
    </>
  );
}
