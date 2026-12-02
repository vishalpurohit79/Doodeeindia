import '../styles.css';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import CTASection from '../components/CTASection';
import { getFaqs, FAQS_STORAGE_KEY } from '../store/faqsData';
import { usePageMeta } from '../lib/seo';

export default function FaqPage() {
  usePageMeta({
    title: 'FAQs',
    description:
      'Answers to common questions about DooDee India pure hing, compounded hing, puja items, WhatsApp ordering, samples, and pan-India delivery.',
  });

  const [faqs, setFaqs] = useState(() => getFaqs().filter((f) => f.active !== false));
  const [openId, setOpenId] = useState(() => {
    const active = getFaqs().filter((f) => f.active !== false);
    return active[0]?.id || null;
  });

  useEffect(() => {
    const refresh = () => setFaqs(getFaqs().filter((f) => f.active !== false));
    const onStorage = (e) => {
      if (e.key === FAQS_STORAGE_KEY) refresh();
    };
    window.addEventListener('doodee:data-updated', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('doodee:data-updated', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <>
      <Header />

      <main id="main-content">
        <section className="page-header">
          <div className="container reveal in">
            <div className="breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>FAQs</span>
            </div>
            <span className="section-eyebrow">FAQs</span>
            <h1>Good to know.</h1>
            <p className="lede">
              Answers to common questions about our hing, puja items, ordering, payment options,
              and pan-India delivery.
            </p>
          </div>
        </section>

        <section className="faq" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="reveal in faq-list" style={{ maxWidth: '760px', margin: '0 auto' }}>
              {faqs.map((faq) => {
                const isOpen = openId === faq.id;
                const panelId = `faq-panel-${faq.id}`;
                return (
                  <div key={faq.id} className={`faq-item${isOpen ? ' open' : ''}`}>
                    <button
                      type="button"
                      className="faq-q"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggle(faq.id)}
                    >
                      <span>{faq.q}</span>
                      <span className="plus" aria-hidden="true">+</span>
                    </button>
                    <div
                      id={panelId}
                      role="region"
                      className="faq-a"
                      style={isOpen ? { maxHeight: '500px' } : { maxHeight: '0' }}
                    >
                      <div className="faq-a-inner">{faq.a}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <CTASection
          heading="Still have a question?"
          description="Message our team on WhatsApp or send an enquiry through our contact page."
          secondaryLabel="Use Contact Form Instead"
          secondaryTo="/contact"
        />
      </main>

      <Footer />
      <WhatsAppFloat />
    </>
  );
}
