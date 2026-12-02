import '../styles.css';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import CTASection from '../components/CTASection';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { usePageMeta } from '../lib/seo';

function PolicyShell({ title, eyebrow, description, children }) {
  usePageMeta({ title, description });
  const settings = useSiteSettings();
  return (
    <>
      <Header />
      <main id="main-content">
        <section className="page-header">
          <div className="container reveal in">
            <div className="breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>{title}</span>
            </div>
            <span className="section-eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            <p className="lede">{description}</p>
          </div>
        </section>

        <section className="policy-section">
          <div className="container">
            <div className="policy-card">
              {children(settings)}
              <p className="policy-disclaimer">
                Note: The statements above summarize {settings.brandName}&apos;s current operating
                practices in plain language for customer clarity and are not legal advice. Final
                terms for any order are confirmed on WhatsApp prior to dispatch.
              </p>
            </div>
          </div>
        </section>

        <CTASection
          heading="Need clarification before ordering?"
          description="Message us on WhatsApp and we will confirm pincode availability, shipping charges, and payment options."
        />
      </main>
      <Footer />
      <WhatsAppFloat />
    </>
  );
}

export function ShippingPolicyPage() {
  return (
    <PolicyShell
      title="Shipping & Delivery"
      eyebrow="Store Policy"
      description="How shipping availability, timelines, and charges are confirmed for orders across India."
    >
      {(settings) => (
        <>
          <h2>All-India Dispatch</h2>
          <p>
            {settings.brandName} operates from {settings.contact.location} and delivers all over
            India across serviceable pincodes.
          </p>
          <h2>Pincode Confirmation</h2>
          <ul>
            <li>Orders and delivery enquiries are confirmed directly on WhatsApp or phone callback.</li>
            <li>
              Shipping availability, courier charges, and estimated delivery timelines are subject
              to confirmation based on your delivery pincode and pack weight.
            </li>
            <li>
              For bulk or wholesale orders (such as boxes, cartons, trays, or bulk puja orders),
              transport options and dispatch schedules are agreed upon before order confirmation.
            </li>
          </ul>
          <h2>Accepted Payment Options</h2>
          <p>
            UPI, bank transfer, or Cash on Delivery (COD) may be available depending on your
            delivery pincode and order type. Availability of COD is subject to confirmation on
            WhatsApp.
          </p>
        </>
      )}
    </PolicyShell>
  );
}

export function ReturnsPolicyPage() {
  return (
    <PolicyShell
      title="Returns & Damaged Items"
      eyebrow="Store Policy"
      description="How to report damaged, leaked, or incorrect items after delivery."
    >
      {(settings) => (
        <>
          <h2>48-Hour Reporting Window</h2>
          <p>
            If your order arrives damaged, tampered with, or contains an incorrect item, please
            contact us on WhatsApp ({settings.contact.phoneDisplay}) within{' '}
            <strong>48 hours of delivery</strong>.
          </p>
          <h2>What to Share</h2>
          <ul>
            <li>Clear photos showing the outer packaging and the damaged or incorrect product.</li>
            <li>Your order details or WhatsApp chat reference.</li>
          </ul>
          <h2>Resolution</h2>
          <p>
            Once our team reviews the photo and details, a replacement or refund resolution may be
            offered depending on the issue and product condition, subject to confirmation.
          </p>
        </>
      )}
    </PolicyShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyShell
      title="Privacy Policy"
      eyebrow="Privacy"
      description="How this website handles visitor enquiries and WhatsApp links."
    >
      {() => (
        <>
          <h2>How Enquiries &amp; Contact Forms Work</h2>
          <ul>
            <li>
              When you click a product WhatsApp button, the browser composes a URL-encoded WhatsApp
              draft message locally. No WhatsApp message is sent automatically — you review and
              press Send inside WhatsApp.
            </li>
            <li>
              When you submit the Contact form or a Callback / Bulk Quote request, your name,
              phone number, optional pincode/quantity, and message are recorded securely in our
              restricted enquiry inbox so our team can respond even if WhatsApp is unavailable on
              your device.
            </li>
            <li>
              Submitted enquiry records are restricted to authorized store administrators and are
              used solely to answer product, bulk quote, or delivery requests.
            </li>
          </ul>
          <h2>No Payment Card Collection</h2>
          <p>
            This website does not collect or store payment card numbers or customer passwords. Final
            order confirmation and payment details are handled directly after enquiry.
          </p>
          <h2>Cookies &amp; Local Storage</h2>
          <p>
            This website does not run third-party advertising trackers by default. Browser{' '}
            <code>localStorage</code> and <code>sessionStorage</code> are used only to cache
            catalogue items, settings, and admin sessions.
          </p>
        </>
      )}
    </PolicyShell>
  );
}

export function TermsPage() {
  return (
    <PolicyShell
      title="Terms of Use"
      eyebrow="Terms"
      description="General guidelines for browsing and enquiring through the DooDee India website."
    >
      {(settings) => (
        <>
          <h2>Catalogue &amp; Pricing</h2>
          <ul>
            <li>
              Published M.R.P. values shown on retail packs are in Indian Rupees (₹). Items marked
              &ldquo;On Request&rdquo; are quoted individually based on quantity and delivery
              location.
            </li>
            <li>
              Product availability, final wholesale/bulk pricing, shipping charges, and dispatch
              timelines are confirmed directly before payment or dispatch.
            </li>
          </ul>
          <h2>Enquiries &amp; Orders</h2>
          <p>
            Submitting an enquiry through this website records your request and prepares a WhatsApp
            message, and does not constitute a binding order or automated payment until confirmed by
            our team.
          </p>
          <h2>Contact</h2>
          <p>
            Questions regarding these terms may be directed to{' '}
            <a href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a> or{' '}
            <a href={settings.contact.phoneHref}>{settings.contact.phoneDisplay}</a> (
            {settings.contact.hours}).
          </p>
        </>
      )}
    </PolicyShell>
  );
}
