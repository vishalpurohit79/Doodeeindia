import '../styles.css';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import CTASection from '../components/CTASection';
import { usePageMeta } from '../lib/seo';

export default function ProcessPage() {
  usePageMeta({
    title: 'Our Process',
    description:
      'See how DooDee India sources with care, checks quality and composition, packs for freshness, and delivers across India.',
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
              <span>Our Process</span>
            </div>
            <span className="section-eyebrow">How We Work</span>
            <h1>From sourcing to delivery, in four honest steps.</h1>
            <p className="lede">
              Careful sourcing, intake quality checks, airtight packing, and direct WhatsApp
              confirmation before dispatch.
            </p>
          </div>
        </section>

        {/* 4-STEP TIMELINE (aligned with PRD Section 6) */}
        <section className="process" style={{ paddingTop: '0' }}>
          <div className="container">
            <div className="timeline reveal in">
              <div className="timeline-item">
                <div className="timeline-dot">01</div>
                <h3>Source with care</h3>
                <p>
                  We maintain direct relationships with trusted Ferula resin growers and reliable
                  suppliers, removing unnecessary middlemen so every batch stays traceable and
                  fairly sourced.
                </p>
              </div>

              <div className="timeline-item">
                <div className="timeline-dot">02</div>
                <h3>Check quality and composition</h3>
                <p>
                  Each batch undergoes intake quality checks for aroma, colour, texture, and
                  absence of unwanted fillers. Pure hing and compounded blends are processed
                  separately and labelled transparently.
                </p>
              </div>

              <div className="timeline-item">
                <div className="timeline-dot">03</div>
                <h3>Pack to preserve freshness</h3>
                <p>
                  Because asafoetida loses character when exposed to air and moisture, batches are
                  sealed promptly in airtight tins or pouches to help preserve aroma until they are
                  opened in your kitchen.
                </p>
              </div>

              <div className="timeline-item">
                <div className="timeline-dot">04</div>
                <h3>Enquire, confirm, and deliver</h3>
                <p>
                  Enquire on WhatsApp with your required pack size and pincode. Our team confirms
                  availability, shipping cost, payment option, and dispatch schedule before your
                  order ships across India.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* WHY IT MATTERS */}
        <section className="about">
          <div className="container">
            <div className="catalog-head reveal" style={{ marginBottom: '30px' }}>
              <div>
                <span className="section-eyebrow">Why It Matters</span>
                <h2>Every step protects aroma and trust.</h2>
              </div>
              <p>
                Hing is judged the moment it hits hot oil. Consistent sourcing and honest labelling
                are what keep kitchens coming back.
              </p>
            </div>

            <div className="values-grid reveal">
              <div className="value-card">
                <div className="icon" aria-hidden="true">🌾</div>
                <h4>Direct Sourcing</h4>
                <p>Long-term supplier relationships with fewer intermediaries between source and pack.</p>
              </div>
              <div className="value-card">
                <div className="icon" aria-hidden="true">🧪</div>
                <h4>Batch-Level Intake Checks</h4>
                <p>Aroma, colour, texture, and composition checked before packing — never assumed.</p>
              </div>
              <div className="value-card">
                <div className="icon" aria-hidden="true">📦</div>
                <h4>Airtight Sealing</h4>
                <p>Sealed packaging protects aroma on its journey from Hathras to your doorstep.</p>
              </div>
            </div>
          </div>
        </section>

        <CTASection
          heading="Have a question about how we source or pack?"
          description="We're happy to walk you through our process or discuss bulk requirements on WhatsApp."
        />
      </main>

      <Footer />
      <WhatsAppFloat />
    </>
  );
}
