import '../styles.css';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import CTASection, { WhatsAppIcon } from '../components/CTASection';
import { getProducts, getCategories, HING_CATEGORY_IDS } from '../store/productsData';
import { getFaqs } from '../store/faqsData';
import { useSiteSettings } from '../hooks/useSiteSettings';
import {
  buildWhatsappUrl,
  buildBulkSampleMessage,
} from '../config/siteConfig';
import { usePageMeta } from '../lib/seo';
import { trackEvent } from '../lib/analytics';

const HING_IDS = new Set(HING_CATEGORY_IDS);

function readHomeData() {
  const all = getProducts().filter((p) => p.active !== false);
  const featuredOnly = all.filter((p) => p.featured === true);
  const featured = (featuredOnly.length > 0 ? featuredOnly : all).slice(0, 3);
  const categories = getCategories()
    .filter((c) => c.active !== false && all.some((p) => p.category === c.id))
    .map((c) => ({
      ...c,
      count: all.filter((p) => p.category === c.id).length,
    }));
  const hingCategories = categories.filter((c) => HING_IDS.has(c.id));
  const pujaCategories = categories.filter((c) => !HING_IDS.has(c.id));
  return {
    featured,
    hingCategories,
    pujaCategories,
    hingCount: hingCategories.reduce((s, c) => s + c.count, 0),
    pujaCount: pujaCategories.reduce((s, c) => s + c.count, 0),
    totalActive: all.length,
  };
}

function FaqPreviewItem({ faq }) {
  const [open, setOpen] = useState(false);
  const panelId = `home-faq-${faq.id}`;
  return (
    <div className={`faq-item${open ? ' open' : ''}`}>
      <button
        type="button"
        className="faq-q"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{faq.q}</span>
        <span className="plus" aria-hidden="true">+</span>
      </button>
      <div
        id={panelId}
        role="region"
        className="faq-a"
        style={open ? { maxHeight: '420px' } : { maxHeight: '0' }}
      >
        <div className="faq-a-inner">{faq.a}</div>
      </div>
    </div>
  );
}

export default function HomePage() {
  usePageMeta({
    title: '',
    description:
      'DooDee India — honest asafoetida (hing) and puja essentials sourced and packed with care. Browse retail & bulk packs and enquire directly on WhatsApp.',
  });

  const settings = useSiteSettings();
  const [data, setData] = useState(() => readHomeData());
  const [homeFaqs, setHomeFaqs] = useState(() =>
    getFaqs().filter((f) => f.active !== false && f.featured)
  );
  const [modalState, setModalState] = useState(null);

  useEffect(() => {
    const refresh = () => {
      setData(readHomeData());
      setHomeFaqs(getFaqs().filter((f) => f.active !== false && f.featured));
    };
    const onStorage = (e) => {
      if (e.key === 'doodee_products' || e.key === 'doodee_categories' || e.key === 'doodee_faqs') refresh();
    };
    window.addEventListener('doodee:data-updated', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('doodee:data-updated', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll('.reveal:not(.in)').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [data, homeFaqs]);

  return (
    <>
      <Header />

      <main id="main-content">
        {/* 1. HERO */}
        <section className="hero" id="top">
          <div className="container hero-grid">
            <div className="reveal in">
              <span className="hero-kicker">{settings.taglineKicker}</span>
              <h1>
                Pure asafoetida,
                <br /> <em>straight from the root.</em>
              </h1>
              <p className="lede">
                DooDee India sources, processes, and packs honest hing and puja essentials for
                home kitchens, temples, and food businesses across India — strong aroma,
                transparent labelling, no shortcuts.
              </p>
              <div className="hero-actions">
                <Link to="/products" className="btn btn-primary">
                  Explore Products
                </Link>
                <a
                  href={buildWhatsappUrl(settings.whatsappDefaultMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                  aria-label={`Chat with ${settings.brandName} on WhatsApp`}
                >
                  <WhatsAppIcon /> Chat on WhatsApp
                </a>
              </div>
              {settings.showTrustMetrics && settings.trustMetrics.length > 0 && (
                <div className="hero-trust" aria-label="Business highlights">
                  {settings.trustMetrics.map((m) => (
                    <div key={m.label} className="trust-item">
                      <strong>{m.value}</strong>
                      <span>{m.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hero-visual reveal in" aria-hidden="true">
              <div className="tin">
                <div className="tin-lid" />
                <div className="tin-body">
                  <div className="tin-label">
                    <span className="small-mark">DooDee</span>
                    <span className="small-sub">Hing</span>
                  </div>
                </div>
                <div className="pinch-dust" style={{ width: '8px', height: '8px', top: '-10px', left: '60%', animationDelay: '0s' }} />
                <div className="pinch-dust" style={{ width: '5px', height: '5px', top: '-26px', left: '50%', animationDelay: '.8s' }} />
                <div className="pinch-dust" style={{ width: '6px', height: '6px', top: '-4px', left: '38%', animationDelay: '1.6s' }} />
                <div className="pinch-dust" style={{ width: '4px', height: '4px', top: '-34px', left: '65%', animationDelay: '2.3s' }} />
              </div>
            </div>
          </div>
        </section>

        {/* 2. TRUST MARQUEE STRIP */}
        <div className="strip" aria-hidden="true">
          <div className="strip-track">
            <span>Direct-sourced Ferula resin</span>
            <span>Transparent pure &amp; compounded labels</span>
            <span>Purity checked every batch</span>
            <span>Hing &amp; Puja Essentials</span>
            <span>We deliver all over India</span>
            <span>Direct-sourced Ferula resin</span>
            <span>Transparent pure &amp; compounded labels</span>
            <span>Purity checked every batch</span>
            <span>Hing &amp; Puja Essentials</span>
            <span>We deliver all over India</span>
          </div>
        </div>

        {/* 3. SHOP BY CATEGORY */}
        <section className="about" style={{ paddingBottom: '70px' }}>
          <div className="container">
            <div className="catalog-head reveal in" style={{ marginBottom: '34px' }}>
              <div>
                <span className="section-eyebrow">Shop By Category</span>
                <h2>For everyday tadka, catering kitchens &amp; daily puja.</h2>
              </div>
              <p>
                Choose a category to compare packs and prices, or enquire directly on WhatsApp for bulk and festive orders.
              </p>
            </div>

            <div className="collection-split-grid reveal in">
              <div className="collection-card">
                <div className="collection-card-head">
                  <div>
                    <span className="collection-tag">Asafoetida</span>
                    <h3>Hing Range</h3>
                  </div>
                  <span className="collection-total">{data.hingCount} packs</span>
                </div>
                <p>
                  Retail tins, boxes, jars, trays, and hanger pouches across all 6 DooDee hing lines.
                </p>
                <div className="collection-chips">
                  {data.hingCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/products?category=${encodeURIComponent(cat.id)}`}
                      className="cat-chip"
                    >
                      <span className="cat-chip-dot" style={{ background: cat.color }} aria-hidden="true" />
                      {cat.label}
                      <span className="cat-chip-count">{cat.count}</span>
                    </Link>
                  ))}
                </div>
                <Link to="/products?range=hing" className="category-link-arrow">
                  Browse Hing Catalogue →
                </Link>
              </div>

              <div className="collection-card">
                <div className="collection-card-head">
                  <div>
                    <span className="collection-tag">Ritual Essentials</span>
                    <h3>Dhoop &amp; Puja Range</h3>
                  </div>
                  <span className="collection-total">{data.pujaCount} packs</span>
                </div>
                <p>
                  Dhoop, Hawan Samagri, Camphor Gold, Roli Pure &amp; Special, Sindoor, and Kalawa packs.
                </p>
                <div className="collection-chips">
                  {data.pujaCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/products?category=${encodeURIComponent(cat.id)}`}
                      className="cat-chip"
                    >
                      <span className="cat-chip-dot" style={{ background: cat.color }} aria-hidden="true" />
                      {cat.label}
                      <span className="cat-chip-count">{cat.count}</span>
                    </Link>
                  ))}
                </div>
                <Link to="/products?range=puja" className="category-link-arrow">
                  Browse Dhoop &amp; Puja Catalogue →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. FEATURED PRODUCTS */}
        <section className="catalog" id="products">
          <div className="container">
            <div className="catalog-head reveal in">
              <div>
                <span className="section-eyebrow">Featured Range</span>
                <h2>One pinch is all it takes.</h2>
              </div>
              <p>
                A preview of our featured packs — browse all active products, compare weights, and send a pre-filled WhatsApp enquiry.
              </p>
            </div>

            <div className="product-grid">
              {data.featured.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onViewDetails={(prod, variantId, quantity) =>
                    setModalState({ product: prod, variantId, quantity })
                  }
                />
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: '46px' }}>
              <Link to="/products" className="btn btn-primary">
                View Full Catalog ({data.totalActive} Products)
              </Link>
            </div>
          </div>
        </section>

        {/* 5. OUR PROMISE & STORY PREVIEW */}
        <section className="about" id="about">
          <div className="container about-grid">
            <div className="reveal">
              <span className="section-eyebrow">Our Promise</span>
              <h2>A family trade, turned into a promise of purity.</h2>
              <p className="about-lede">
                DooDee India began as a small family business focused on honest, traceable purity
                without hidden fillers. From household hing tins to bulk catering packs and daily
                puja items, every batch is handled with care.
              </p>
              <p>
                We clearly separate <strong>Pure Hing</strong> from <strong>Compounded Hing</strong>{' '}
                on every pack — so you always know exactly what goes into your kitchen.
              </p>
              <Link to="/about" className="btn btn-ghost" style={{ marginTop: '26px' }}>
                Read Our Full Story →
              </Link>
              <div className="qa-seal-inline">
                <img src="./products/quality-assurance-seal.webp" alt="Doo-Dee Quality Assurance Seal" />
                <div>
                  <strong>Doo-Dee Quality Assurance</strong>
                  <span>Every batch inspected for pure aroma, colour &amp; clean airtight sealing.</span>
                </div>
              </div>
            </div>

            <div className="about-cards reveal">
              <div className="about-card">
                <div className="icon" aria-hidden="true">🌿</div>
                <h4>Source Direct &amp; Fair</h4>
                <p>Direct relationships with growers and processors, removing unnecessary middlemen.</p>
              </div>
              <div className="about-card">
                <div className="icon" aria-hidden="true">🔬</div>
                <h4>Purity Checked</h4>
                <p>Intake quality checks for aroma, colour, texture, and absence of unwanted fillers.</p>
              </div>
              <div className="about-card">
                <div className="icon" aria-hidden="true">✅</div>
                <h4>Honest Labelling</h4>
                <p>Transparent ingredient disclosure and clear labelling of pure vs. compounded packs.</p>
              </div>
              <div className="about-card">
                <div className="icon" aria-hidden="true">🏺</div>
                <h4>Sealed Fresh</h4>
                <p>Airtight packaging designed to lock in aroma and freshness through dispatch.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. HOW IT WORKS */}
        <section className="process" id="process" style={{ paddingTop: '20px' }}>
          <div className="container">
            <div className="process-head reveal">
              <span className="section-eyebrow">How It Works</span>
              <h2>From browsing to doorstep, in four straightforward steps.</h2>
              <p>No complex checkout forms — confirm everything directly with our team on WhatsApp.</p>
            </div>

            <div className="process-row reveal">
              <div className="process-step">
                <span className="num">01</span>
                <h4>Browse</h4>
                <p>Explore pure hing, compounded blends, bulk packs, and puja essentials by category.</p>
              </div>
              <div className="process-step">
                <span className="num">02</span>
                <h4>Enquire</h4>
                <p>Tap any WhatsApp button to open a pre-filled draft with the product and pack size.</p>
              </div>
              <div className="process-step">
                <span className="num">03</span>
                <h4>Confirm Details</h4>
                <p>Share your pincode and quantity; we confirm availability, shipping, and payment options.</p>
              </div>
              <div className="process-step">
                <span className="num">04</span>
                <h4>Delivery</h4>
                <p>Packed fresh and dispatched across India after your confirmation in chat.</p>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '46px' }}>
              <Link to="/process" className="btn btn-ghost">
                See Our Sourcing &amp; Packing Process →
              </Link>
            </div>
          </div>
        </section>

        {/* 7. B2B & BULK SECTION */}
        <div className="container">
          <div className="cta-band reveal" style={{ marginBottom: '90px' }}>
            <div>
              <span className="section-eyebrow" style={{ color: 'var(--color-gold)' }}>
                For Businesses &amp; Institutions
              </span>
              <h2>Restaurants, caterers, temples &amp; distributors.</h2>
              <p>
                Ordering full boxes, cartons, trays, hangers, or bulk puja supplies? Request a
                custom quote or ask about sample availability on WhatsApp.
              </p>
            </div>
            <div className="btn-actions">
              <a
                href={buildWhatsappUrl(buildBulkSampleMessage())}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
                onClick={() => trackEvent('click_bulk_enquiry', { source: 'home_b2b_section' })}
              >
                <WhatsAppIcon /> Request Box / Carton Quote
              </a>
              <Link
                to="/products"
                className="btn btn-ghost"
                style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
              >
                Browse Box &amp; Carton Packs
              </Link>
            </div>
          </div>
        </div>

        {/* 8. FAQ TEASER */}
        <section className="faq" id="faq">
          <div className="container faq-grid">
            <div className="faq-head reveal">
              <span className="section-eyebrow">FAQs</span>
              <h2>Good to know.</h2>
              <p>Quick answers on purity, WhatsApp ordering, samples, and pan-India delivery.</p>
              <Link to="/faq" className="btn btn-ghost" style={{ marginTop: '20px' }}>
                View All FAQs →
              </Link>
            </div>

            <div className="reveal">
              {homeFaqs.map((faq) => (
                <FaqPreviewItem key={faq.id} faq={faq} />
              ))}
            </div>
          </div>
        </section>

        {/* 9. FINAL WHATSAPP CTA */}
        <CTASection
          heading="Ready to order or have a question?"
          description="Message us on WhatsApp and our team will recommend the right pack and confirm delivery details for your pincode."
          whatsappLabel="Get a Quote on WhatsApp"
          secondaryLabel="Use Contact Form"
          secondaryTo="/contact"
        />
      </main>

      <Footer />
      <WhatsAppFloat />
      <ProductDetailModal
        key={modalState ? `${modalState.product.id}-${modalState.variantId}` : 'closed'}
        product={modalState?.product || null}
        initialVariantId={modalState?.variantId || ''}
        initialQuantity={modalState?.quantity || ''}
        onClose={() => setModalState(null)}
      />
    </>
  );
}
