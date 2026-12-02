import '../styles.css';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import CTASection from '../components/CTASection';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { usePageMeta } from '../lib/seo';

export default function AboutPage() {
  const settings = useSiteSettings();
  usePageMeta({
    title: 'About Us',
    description:
      'Learn the story behind DooDee India — a family trade built on direct sourcing, intake quality checks, and honest labelling.',
  });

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
  }, []);

  return (
    <>
      <Header />

      <main id="main-content">
        {/* PAGE HEADER */}
        <section className="page-header">
          <div className="container reveal in">
            <div className="breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>About</span>
            </div>
            <span className="section-eyebrow">Our Story</span>
            <h1>A family trade, turned into a promise of purity.</h1>
            <p className="lede">
              Why DooDee India exists, how we source and label our products, and what we promise
              every household, temple, and kitchen that trusts us.
            </p>
          </div>
        </section>

        {/* STORY */}
        <section className="about">
          <div className="container about-grid">
            <div className="reveal">
              <h2>It started in one kitchen.</h2>
              <p className="about-lede">
                DooDee India began as a small family business focused on honest, traceable purity
                without hidden fillers. For generations, asafoetida has been the quiet hero of
                Indian cooking — one pinch, and a dal or kadhi transforms.
              </p>
              <p>
                Because much of the market mixes fillers without clear disclosure, we built our
                catalogue around direct sourcing with Ferula growers and processors, intake checks
                for aroma and texture, and straightforward labelling between pure resin hing and
                compounded blends.
              </p>
              <p style={{ marginTop: '14px' }}>
                Alongside our asafoetida range, we also serve households and temples with puja and
                religious essentials — serving home kitchens, satvik cooks, restaurants, caterers,
                and distributors across India from our base in Hathras, Uttar Pradesh.
              </p>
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
                <p>Every batch undergoes intake checks for aroma, colour, texture, and absence of fillers.</p>
              </div>
              <div className="about-card">
                <div className="icon" aria-hidden="true">🏺</div>
                <h4>Sealed Fresh</h4>
                <p>Airtight packaging helps preserve potency and aroma from our packing unit to your shelf.</p>
              </div>
              <div className="about-card">
                <div className="icon" aria-hidden="true">🚚</div>
                <h4>We Deliver All Over India</h4>
                <p>Nationwide dispatch all over India with pincode-based timelines confirmed directly on WhatsApp.</p>
              </div>
            </div>
          </div>

          <div className="stat-band reveal" aria-label="Company highlights">
            {settings.showTrustMetrics &&
              settings.trustMetrics.map((m) => (
                <div key={m.label} className="stat">
                  <strong>{m.value}</strong>
                  <span>{m.label}</span>
                </div>
              ))}
            <div className="stat">
              <strong>Hathras, UP</strong>
              <span>rooted &amp; packed in India</span>
            </div>
          </div>
        </section>

        {/* VALUES */}
        <section className="process">
          <div className="container">
            <div className="process-head reveal">
              <span className="section-eyebrow">What We Stand For</span>
              <h2>Three principles we follow on every batch.</h2>
              <p>Clear sourcing, clear checks, and clear labels — without exaggerated claims.</p>
            </div>

            <div className="values-grid reveal">
              <div className="value-card">
                <div className="icon" aria-hidden="true">✅</div>
                <h4>Honest Labelling</h4>
                <p>
                  Pure hing and compounded hing are clearly separated and labelled so buyers always
                  know what they are ordering.
                </p>
              </div>
              <div className="value-card">
                <div className="icon" aria-hidden="true">🤝</div>
                <h4>Fair to Growers</h4>
                <p>
                  We build direct, long-term relationships with growers and processors rather than
                  relying on opaque middlemen.
                </p>
              </div>
              <div className="value-card">
                <div className="icon" aria-hidden="true">🌶️</div>
                <h4>Aroma &amp; Freshness First</h4>
                <p>
                  Every step — from intake selection to airtight sealing — is handled to protect
                  natural aroma and shelf freshness.
                </p>
              </div>
            </div>
          </div>
        </section>

        <CTASection
          heading="Curious to experience the difference yourself?"
          description="Message us on WhatsApp and we'll help you choose the right hing or puja pack for your needs."
        />
      </main>

      <Footer />
      <WhatsAppFloat />
    </>
  );
}
