import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import logo from '../assets/logo.png';
import { buildWhatsappUrl } from '../config/siteConfig';
import { getCategories } from '../store/productsData';
import { useSiteSettings } from '../hooks/useSiteSettings';

export default function Footer() {
  const settings = useSiteSettings();
  const [categories, setCategories] = useState(() =>
    getCategories().filter((c) => c.active !== false)
  );

  useEffect(() => {
    const refresh = () => setCategories(getCategories().filter((c) => c.active !== false));
    window.addEventListener('doodee:data-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('doodee:data-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand">
              <img src={logo} alt={`${settings.brandName} logo`} className="logo-img" />
              <span>
                {settings.brandName}
                <small style={{ color: '#C2AC8E' }}>{settings.subBrand}</small>
              </span>
            </Link>
            <p>{settings.taglineFooter}</p>
          </div>

          <div className="footer-col">
            <h5>Categories</h5>
            <ul className="footer-cat-grid">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link to={`/products?category=${encodeURIComponent(cat.id)}`}>{cat.label}</Link>
                </li>
              ))}
              <li>
                <Link to="/products">All Products</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h5>Explore</h5>
            <ul>
              <li>
                <Link to="/about">About Us</Link>
              </li>
              <li>
                <Link to="/process">Our Process</Link>
              </li>
              <li>
                <Link to="/faq">FAQs</Link>
              </li>
              <li>
                <Link to="/contact">Contact Us</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h5>Get in Touch</h5>
            <ul>
              <li>
                <a href={settings.contact.phoneHref}>{settings.contact.phoneDisplay}</a>
              </li>
              <li>
                <span style={{ fontSize: '0.84rem', color: '#C2AC8E' }}>{settings.contact.hours}</span>
              </li>
              <li>
                <a href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a>
              </li>
              <li>
                <a href={settings.contact.mapUrl} target="_blank" rel="noopener noreferrer">
                  {settings.contact.location} ↗
                </a>
              </li>
              <li>
                <a
                  href={buildWhatsappUrl(settings.whatsappDefaultMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Chat on WhatsApp →
                </a>
              </li>
              <li>
                <a href={settings.contact.instagramUrl} target="_blank" rel="noopener noreferrer">
                  Instagram ({settings.contact.instagramHandle}) ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-policies" aria-label="Store policies">
          <Link to="/shipping-policy">Shipping &amp; Delivery</Link>
          <span aria-hidden="true">·</span>
          <Link to="/returns-policy">Returns &amp; Damaged Items</Link>
          <span aria-hidden="true">·</span>
          <Link to="/privacy-policy">Privacy Policy</Link>
          <span aria-hidden="true">·</span>
          <Link to="/terms">Terms of Use</Link>
        </div>

        <div className="footer-bottom">
          <span>{settings.copyright}</span>
          <div className="footer-bottom-right">
            <span>Made with care for Indian kitchens &amp; households.</span>
            <Link
              to="/admin/login"
              className="secret-admin-btn"
              aria-label="Admin Console Sign In"
              title="Business Console"
            >
              <Lock size={12} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
