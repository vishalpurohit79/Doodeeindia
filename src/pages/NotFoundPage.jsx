import '../styles.css';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import { usePageMeta } from '../lib/seo';

export default function NotFoundPage() {
  usePageMeta({
    title: 'Page Not Found',
    description: 'The page you requested could not be found on DooDee India.',
  });

  return (
    <>
      <Header />
      <main id="main-content">
        <section className="page-header" style={{ paddingBottom: '110px' }}>
          <div className="container reveal in">
            <span className="section-eyebrow">404 — Page Not Found</span>
            <h1>We couldn&apos;t find that page.</h1>
            <p className="lede">
              The link may have moved or been mistyped. Explore our hing and puja catalog or head
              back to the homepage.
            </p>
            <div className="hero-actions" style={{ justifyContent: 'center', marginTop: '30px' }}>
              <Link to="/" className="btn btn-primary">
                Back to Home
              </Link>
              <Link to="/products" className="btn btn-ghost">
                Browse Products
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppFloat />
    </>
  );
}
