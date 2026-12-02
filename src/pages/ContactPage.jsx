import '../styles.css';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, CheckCircle2 } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import { WhatsAppIcon } from '../components/CTASection';
import {
  buildWhatsappUrl,
  buildContactEnquiryMessage,
} from '../config/siteConfig';
import { ENQUIRY_TYPES, submitEnquiryAsync } from '../store/enquiriesData';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { usePageMeta } from '../lib/seo';
import { trackEvent } from '../lib/analytics';

export default function ContactPage() {
  usePageMeta({
    title: 'Contact Us',
    description:
      'Get in touch with DooDee India in Hathras, UP for retail hing, puja products, bulk orders, or distributor enquiries via WhatsApp, phone, or email.',
  });

  const settings = useSiteSettings();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    pincode: '',
    enquiryType: 'Retail',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [draftPrepared, setDraftPrepared] = useState(null);
  const [copied, setCopied] = useState(false);

  const validate = () => {
    const next = {};
    if (!formData.name.trim()) {
      next.name = 'Please enter your name.';
    }
    const cleanPhone = formData.phone.trim();
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (!cleanPhone) {
      next.phone = 'Please enter your phone or WhatsApp number.';
    } else if (digitsOnly.length < 10 || digitsOnly.length > 13 || !/^[0-9+\-\s()]+$/.test(cleanPhone)) {
      next.phone = 'Please enter a valid 10–13 digit phone number.';
    }
    if (!formData.message.trim()) {
      next.message = 'Please enter a short message about what you need.';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);

    const payload = {
      source: 'contact_form',
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      pincode: formData.pincode.trim(),
      enquiryType: formData.enquiryType,
      message: formData.message.trim(),
    };

    const saveRes = await submitEnquiryAsync(payload);
    setSubmitting(false);

    const text = buildContactEnquiryMessage(payload);
    const url = buildWhatsappUrl(text);

    trackEvent('submit_contact_whatsapp', {
      enquiryType: payload.enquiryType,
      savedToCloud: saveRes?.storage === 'supabase',
    });

    setDraftPrepared({
      text,
      url,
      savedToCloud: saveRes?.storage === 'supabase',
      cloudWarning: saveRes?.cloudWarning || '',
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyFallback = async () => {
    if (!draftPrepared) return;
    try {
      await navigator.clipboard.writeText(
        `WhatsApp Number: ${settings.contact.phoneDisplay}\n\n${draftPrepared.text}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore if clipboard unavailable
    }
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
              <span>Contact</span>
            </div>
            <span className="section-eyebrow">Get In Touch</span>
            <h1>We&apos;d love to hear from you.</h1>
            <p className="lede">
              Whether it&apos;s a question about hing or puja items, a catering pack, or a
              distribution enquiry — reach us however is easiest for you.
            </p>
          </div>
        </section>

        <section className="contact-section">
          <div className="container contact-grid">
            {/* Contact info cards */}
            <div className="reveal in">
              <div className="contact-info-card">
                <div className="icon" aria-hidden="true">💬</div>
                <h4>WhatsApp (Fastest)</h4>
                <p>For quick questions, product enquiries, or pincode shipping checks.</p>
                <a
                  href={buildWhatsappUrl(settings.whatsappDefaultMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontWeight: 600, display: 'inline-block', marginTop: '10px' }}
                >
                  Start a Chat ({settings.contact.phoneDisplay}) →
                </a>
              </div>

              <div className="contact-info-card">
                <div className="icon" aria-hidden="true">📞</div>
                <h4>Call Us</h4>
                <p>Available {settings.contact.hours}.</p>
                <a
                  href={settings.contact.phoneHref}
                  style={{ fontWeight: 600, display: 'inline-block', marginTop: '10px' }}
                >
                  {settings.contact.phoneDisplay}
                </a>
              </div>

              <div className="contact-info-card">
                <div className="icon" aria-hidden="true">📧</div>
                <h4>Email Us</h4>
                <p>For bulk orders, distribution enquiries, or detailed requirements.</p>
                <a
                  href={`mailto:${settings.contact.email}`}
                  style={{ fontWeight: 600, display: 'inline-block', marginTop: '10px' }}
                >
                  {settings.contact.email}
                </a>
              </div>

              <div className="contact-info-card">
                <div className="icon" aria-hidden="true">📍</div>
                <h4>Our Base &amp; Social</h4>
                <p>
                  {settings.contact.location}
                  <br />
                  Pan-India delivery available (confirmed by pincode).
                </p>
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '10px' }}>
                  <a
                    href={settings.contact.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontWeight: 600 }}
                  >
                    View Map ↗
                  </a>
                  <a
                    href={settings.contact.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontWeight: 600 }}
                  >
                    Instagram ({settings.contact.instagramHandle}) ↗
                  </a>
                </div>
              </div>
            </div>

            {/* Contact form */}
            <div className="contact-form-card reveal in">
              <h3>Send us an enquiry</h3>
              <p>
                Your enquiry is saved to our enquiry desk for callback/follow-up, and WhatsApp opens
                in a new tab with your details pre-filled.
              </p>

              <form onSubmit={handleSubmit} noValidate>
                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="fName">Your Name *</label>
                    <input
                      type="text"
                      id="fName"
                      placeholder="e.g. Priya Sharma"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        if (errors.name) setErrors({ ...errors, name: '' });
                      }}
                      aria-invalid={Boolean(errors.name)}
                      required
                    />
                    {errors.name && (
                      <p className="field-error" role="alert">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="fPhone">Phone / WhatsApp Number *</label>
                    <input
                      type="tel"
                      id="fPhone"
                      placeholder="e.g. 98765 43210"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value });
                        if (errors.phone) setErrors({ ...errors, phone: '' });
                      }}
                      aria-invalid={Boolean(errors.phone)}
                      required
                    />
                    {errors.phone && (
                      <p className="field-error" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="fInterest">Enquiry Type</label>
                    <select
                      id="fInterest"
                      value={formData.enquiryType}
                      onChange={(e) => setFormData({ ...formData, enquiryType: e.target.value })}
                    >
                      {ENQUIRY_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="fPincode">Delivery Pincode (optional)</label>
                    <input
                      type="text"
                      id="fPincode"
                      inputMode="numeric"
                      placeholder="e.g. 204101"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="fMessage">Your Message *</label>
                  <textarea
                    id="fMessage"
                    placeholder="Tell us what products, quantities, or delivery pincode you are enquiring about..."
                    value={formData.message}
                    onChange={(e) => {
                      setFormData({ ...formData, message: e.target.value });
                      if (errors.message) setErrors({ ...errors, message: '' });
                    }}
                    aria-invalid={Boolean(errors.message)}
                    required
                  />
                  {errors.message && (
                    <p className="field-error" role="alert">
                      {errors.message}
                    </p>
                  )}
                </div>

                <button type="submit" className="btn btn-whatsapp btn-block" disabled={submitting}>
                  <WhatsAppIcon />
                  {submitting ? 'Saving & Preparing Draft…' : 'Submit Enquiry & Open WhatsApp'}
                </button>

                {draftPrepared && (
                  <div className="draft-fallback-box" role="status">
                    <p style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#15803d' }} aria-hidden="true" />
                      <span>
                        <strong>
                          {draftPrepared.savedToCloud
                            ? 'Enquiry recorded in our database & WhatsApp draft ready!'
                            : 'Enquiry recorded & WhatsApp draft ready!'}
                        </strong>{' '}
                        {draftPrepared.cloudWarning
                          ? `(${draftPrepared.cloudWarning}) `
                          : ''}
                        Please review and press Send inside WhatsApp, or wait for our callback.
                      </span>
                    </p>
                    <div className="draft-fallback-actions">
                      <a
                        href={draftPrepared.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-sm"
                      >
                        Open WhatsApp Again
                      </a>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={handleCopyFallback}
                      >
                        {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                        {copied ? 'Copied!' : `Copy Message & ${settings.contact.phoneDisplay}`}
                      </button>
                    </div>
                  </div>
                )}

                <p className="form-hint">
                  Privacy notice: Submitted enquiries are saved solely so our team can respond to your
                  product or bulk quote request. See our <Link to="/privacy-policy">Privacy Policy</Link>.
                </p>
              </form>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <WhatsAppFloat />
    </>
  );
}
