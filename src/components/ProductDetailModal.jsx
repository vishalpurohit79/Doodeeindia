import { useState, useEffect } from 'react';
import { X, Copy, Check, ChevronLeft, ChevronRight, PhoneCall, CheckCircle2 } from 'lucide-react';
import { getCategoryById } from '../store/productsData';
import { submitEnquiryAsync } from '../store/enquiriesData';
import {
  formatPriceDisplay,
  buildWhatsappUrl,
  buildProductEnquiryMessage,
} from '../config/siteConfig';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { trackEvent } from '../lib/analytics';
import { WhatsAppIcon } from './CTASection';

export default function ProductDetailModal({
  product,
  initialVariantId = '',
  initialQuantity = '',
  onClose,
}) {
  const settings = useSiteSettings();
  const images =
    product && Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product?.imageUrl
      ? [product.imageUrl]
      : [];

  const activeVariants =
    product && Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants.filter((v) => v.active !== false)
      : [];
  const variantList =
    activeVariants.length > 0
      ? activeVariants
      : product
      ? [
          {
            id: 'default',
            label: product.weight || 'Standard',
            weight: product.weight || '',
            outer: product.outer || '',
            qtyInBox: product.qtyInBox || '',
            qtyInCarton: product.qtyInCarton || '',
            price: product.price,
            priceMode: product.priceMode,
            sku: product.sku || '',
            imageIndex: 0,
          },
        ]
      : [];

  const matchedVarIdx = initialVariantId
    ? Math.max(0, variantList.findIndex((v) => v.id === initialVariantId))
    : 0;

  const [selectedVarIdx, setSelectedVarIdx] = useState(matchedVarIdx);
  const [activeIdx, setActiveIdx] = useState(() => {
    const v = variantList[matchedVarIdx];
    return v && Number.isFinite(v.imageIndex) && v.imageIndex < images.length ? v.imageIndex : 0;
  });
  const [orderQty, setOrderQty] = useState(1);
  const [qtyUnit, setQtyUnit] = useState('Pack');
  const [customQuantity, setCustomQuantity] = useState(initialQuantity || '');
  const [pincode, setPincode] = useState('');
  const [copied, setCopied] = useState(false);
  const [brokenIndices, setBrokenIndices] = useState(() => new Set());

  // Quick database callback / quote form
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [cbName, setCbName] = useState('');
  const [cbPhone, setCbPhone] = useState('');
  const [cbNote, setCbNote] = useState('');
  const [cbError, setCbError] = useState('');
  const [cbSaving, setCbSaving] = useState(false);
  const [cbDone, setCbDone] = useState(false);

  useEffect(() => {
    if (!product) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (images.length > 1) {
        if (e.key === 'ArrowLeft') setActiveIdx((prev) => (prev - 1 + images.length) % images.length);
        if (e.key === 'ArrowRight') setActiveIdx((prev) => (prev + 1) % images.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose, images.length]);

  if (!product) return null;

  const safeVarIdx = selectedVarIdx < variantList.length ? selectedVarIdx : 0;
  const activeVar = variantList[safeVarIdx];

  const safeIdx = activeIdx < images.length ? activeIdx : 0;
  const currentUrl = images[safeIdx] || '';
  const showImage = Boolean(currentUrl) && !brokenIndices.has(safeIdx);
  const hasMultiple = images.length > 1;

  const category = getCategoryById(product.category);
  const categoryLabel = category ? category.label : product.category || 'Uncategorized';
  const priceDisplay = formatPriceDisplay(activeVar.price, activeVar.priceMode);
  const isBulk = activeVar.priceMode === 'on_request' || activeVar.price === null;

  const qtyText =
    customQuantity.trim() ||
    `${orderQty} ${qtyUnit}${orderQty > 1 && qtyUnit !== 'Box' ? 's' : orderQty > 1 && qtyUnit === 'Box' ? 'es' : ''}`;

  const effectiveProduct = {
    ...product,
    weight: activeVar.weight || activeVar.label,
    outer: activeVar.outer,
    qtyInBox: activeVar.qtyInBox,
    qtyInCarton: activeVar.qtyInCarton,
    price: activeVar.price,
    priceMode: activeVar.priceMode,
    sku: activeVar.sku || product.sku,
  };

  const message = buildProductEnquiryMessage(effectiveProduct, {
    isBulk,
    quantity: qtyText,
    pincode: pincode.trim(),
  });
  const whatsappUrl = buildWhatsappUrl(message);

  const handleSelectVariant = (idx) => {
    setSelectedVarIdx(idx);
    const chosen = variantList[idx];
    if (chosen && Number.isFinite(chosen.imageIndex) && chosen.imageIndex < images.length) {
      setActiveIdx(chosen.imageIndex);
    }
  };

  const handleCopyFallback = async () => {
    const fallbackText = `WhatsApp Number: ${settings.contact.phoneDisplay}\n\n${message}`;
    try {
      await navigator.clipboard.writeText(fallbackText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore if clipboard unavailable
    }
  };

  const handleCallbackSubmit = async (e) => {
    e.preventDefault();
    setCbError('');
    if (!cbName.trim()) {
      setCbError('Please enter your name.');
      return;
    }
    const digits = cbPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      setCbError('Enter a valid 10–13 digit phone number.');
      return;
    }
    setCbSaving(true);
    const res = await submitEnquiryAsync({
      source: 'product_modal',
      enquiryType: isBulk ? 'Bulk/Catering' : 'Retail',
      name: cbName.trim(),
      phone: cbPhone.trim(),
      pincode: pincode.trim(),
      quantity: qtyText,
      productId: product.id,
      productName: `${product.name}${activeVar.weight ? ` (${activeVar.weight})` : ''}`,
      message:
        cbNote.trim() ||
        `Enquiry for ${product.name} (${activeVar.weight || activeVar.label}) — Qty: ${qtyText} — M.R.P. ${priceDisplay}.`,
    });
    setCbSaving(false);
    if (res.error) {
      setCbError(res.error);
      return;
    }
    setCbDone(true);
    trackEvent('submit_product_callback', {
      productId: product.id,
      productName: product.name,
      weight: activeVar.weight,
    });
  };

  return (
    <div
      className="modal-overlay open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="productDetailTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="detail-modal-card">
        <button
          type="button"
          className="detail-modal-close"
          aria-label="Close product details"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div className="detail-modal-grid">
          <div>
            <div className="detail-modal-media">
              {product.badge && <span className="product-badge">{product.badge}</span>}
              {showImage ? (
                <img
                  src={currentUrl}
                  alt={`${product.imageAlt || product.name}${hasMultiple ? ` photo ${safeIdx + 1}` : ''}`}
                  className="product-photo"
                  onError={() =>
                    setBrokenIndices((prev) => {
                      const next = new Set(prev);
                      next.add(safeIdx);
                      return next;
                    })
                  }
                />
              ) : (
                <div
                  className="product-tin"
                  style={{
                    background: product.tinColor,
                    ...(product.tinSize === 'large' ? { width: '132px', height: '154px' } : {}),
                  }}
                  aria-hidden="true"
                >
                  <div className="ring" />
                </div>
              )}

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    className="card-slide-btn prev"
                    onClick={() => setActiveIdx((prev) => (prev - 1 + images.length) % images.length)}
                    aria-label="Previous product photo"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="card-slide-btn next"
                    onClick={() => setActiveIdx((prev) => (prev + 1) % images.length)}
                    aria-label="Next product photo"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {hasMultiple && (
              <div className="detail-thumb-strip" role="tablist" aria-label="Product gallery thumbnails">
                {images.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIdx}
                    aria-label={`View photo ${idx + 1}`}
                    className={`detail-thumb-btn${idx === safeIdx ? ' active' : ''}`}
                    onClick={() => setActiveIdx(idx)}
                  >
                    <img src={url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="detail-modal-body">
            <span className="product-cat">{categoryLabel}</span>
            <h2 id="productDetailTitle">
              {product.name}
              {activeVar.weight ? ` — ${activeVar.weight}` : ''}
            </h2>
            <div className="detail-meta-bar">
              <span>
                <strong>Selected Pack:</strong> {activeVar.weight || activeVar.label || 'Confirmed on enquiry'}
              </span>
              <span className="detail-price">M.R.P. {priceDisplay}</span>
            </div>

            {/* Pack Size Selector inside Modal */}
            <div className="pcard-variants-wrap" style={{ marginBottom: '12px' }}>
              <div className="pcard-var-label">
                <span>Choose Pack Size / Weight ({variantList.length})</span>
              </div>
              <div className="pcard-variants" role="group" aria-label="Choose pack size">
                {variantList.map((vItem, idx) => (
                  <button
                    key={vItem.id || idx}
                    type="button"
                    aria-pressed={idx === safeVarIdx}
                    className={`variant-pill${idx === safeVarIdx ? ' active' : ''}`}
                    onClick={() => handleSelectVariant(idx)}
                  >
                    {vItem.label || vItem.weight}
                    {vItem.price !== null && vItem.priceMode !== 'on_request'
                      ? ` · ₹${Number(vItem.price).toLocaleString('en-IN')}`
                      : ''}
                  </button>
                ))}
              </div>
            </div>

            <div className="pack-spec-grid" style={{ marginBottom: '14px' }}>
              <div className="pack-spec-cell">
                <span>Weight</span>
                <strong>{activeVar.weight || '—'}</strong>
              </div>
              <div className="pack-spec-cell">
                <span>Outer</span>
                <strong>{activeVar.outer || '—'}</strong>
              </div>
              <div className="pack-spec-cell">
                <span>Qty in Box</span>
                <strong>{activeVar.qtyInBox || '—'}</strong>
              </div>
              <div className="pack-spec-cell">
                <span>Qty in Carton</span>
                <strong>{activeVar.qtyInCarton || '—'}</strong>
              </div>
            </div>

            <p className="detail-desc">{product.fullDescription || product.description}</p>

            {product.ingredients && (
              <div className="detail-info-block">
                <strong>Composition / Ingredients:</strong>
                <p>{product.ingredients}</p>
              </div>
            )}

            {product.storageInstructions && (
              <div className="detail-info-block">
                <strong>Storage Guidance:</strong>
                <p>{product.storageInstructions}</p>
              </div>
            )}

            {(activeVar.sku || product.sku) && (
              <p className="detail-sku">
                SKU: <code>{activeVar.sku || product.sku}</code>
              </p>
            )}

            {/* Order Quantity Controls */}
            <div className="pcard-qty-row" style={{ margin: '6px 0 10px' }}>
              <span className="qty-title">Choose Order Quantity</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="qty-stepper">
                  <button
                    type="button"
                    aria-label="Decrease order quantity"
                    disabled={orderQty <= 1}
                    onClick={() => {
                      setCustomQuantity('');
                      setOrderQty((q) => Math.max(1, q - 1));
                    }}
                  >
                    −
                  </button>
                  <span className="qty-val" aria-live="polite">{orderQty}</span>
                  <button
                    type="button"
                    aria-label="Increase order quantity"
                    onClick={() => {
                      setCustomQuantity('');
                      setOrderQty((q) => Math.min(999, q + 1));
                    }}
                  >
                    +
                  </button>
                </div>
                <select
                  aria-label="Order quantity unit"
                  className="qty-unit-select"
                  value={qtyUnit}
                  onChange={(e) => {
                    setCustomQuantity('');
                    setQtyUnit(e.target.value);
                  }}
                >
                  <option value="Pack">Pack</option>
                  <option value="Box">Box</option>
                  <option value="Carton">Carton</option>
                </select>
              </div>
            </div>

            <div className="detail-bulk-inputs">
              <div className="form-field">
                <label htmlFor="bulkQtyInput">Custom Qty Note (optional)</label>
                <input
                  id="bulkQtyInput"
                  type="text"
                  placeholder="e.g. 2 boxes + 1 carton"
                  value={customQuantity}
                  onChange={(e) => setCustomQuantity(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="bulkPinInput">Delivery pincode (optional)</label>
                <input
                  id="bulkPinInput"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 204101"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
              </div>
            </div>

            <div className="detail-actions">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-block"
                aria-label={`Open WhatsApp draft for ${product.name}`}
                onClick={() =>
                  trackEvent(isBulk ? 'click_bulk_enquiry' : 'click_product_whatsapp', {
                    productId: product.id,
                    productName: product.name,
                    weight: activeVar.weight,
                    quantity: qtyText,
                    category: product.category,
                  })
                }
              >
                <WhatsAppIcon />
                {isBulk ? 'Request Quote on WhatsApp' : 'Enquire on WhatsApp'}
              </a>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ flex: '1 1 180px', justifyContent: 'center' }}
                  onClick={handleCopyFallback}
                >
                  {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                  {copied ? 'Copied!' : 'Copy Draft'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ flex: '1 1 180px', justifyContent: 'center' }}
                  onClick={() => {
                    setCallbackOpen((v) => !v);
                    setCbDone(false);
                  }}
                >
                  <PhoneCall size={15} aria-hidden="true" />
                  {callbackOpen ? 'Hide Callback Form' : 'Request Callback'}
                </button>
              </div>
            </div>

            {callbackOpen && (
              <div className="draft-fallback-box" style={{ marginTop: '12px' }}>
                {cbDone ? (
                  <p style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                    <CheckCircle2 size={18} style={{ color: '#15803d', flexShrink: 0 }} aria-hidden="true" />
                    <span>Callback request saved! Our team will reach out shortly.</span>
                  </p>
                ) : (
                  <form onSubmit={handleCallbackSubmit}>
                    <p style={{ margin: '0 0 10px', fontSize: '0.84rem', fontWeight: 600 }}>
                      Save a quote / callback request for {product.name} ({activeVar.weight || activeVar.label}):
                    </p>
                    <div className="detail-bulk-inputs" style={{ marginBottom: '8px' }}>
                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label htmlFor="cbName">Your Name *</label>
                        <input
                          id="cbName"
                          type="text"
                          placeholder="Full name"
                          value={cbName}
                          onChange={(e) => setCbName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label htmlFor="cbPhone">Phone Number *</label>
                        <input
                          id="cbPhone"
                          type="tel"
                          placeholder="10-digit mobile"
                          value={cbPhone}
                          onChange={(e) => setCbPhone(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-field" style={{ marginBottom: '8px' }}>
                      <label htmlFor="cbNote">Requirement Note (optional)</label>
                      <input
                        id="cbNote"
                        type="text"
                        placeholder="e.g. Monthly catering supply / retailer rate"
                        value={cbNote}
                        onChange={(e) => setCbNote(e.target.value)}
                      />
                    </div>
                    {cbError && (
                      <p className="field-error" role="alert" style={{ marginBottom: '8px' }}>
                        {cbError}
                      </p>
                    )}
                    <button type="submit" className="btn btn-primary btn-sm btn-block" disabled={cbSaving}>
                      {cbSaving ? 'Saving Request…' : 'Submit Callback Request'}
                    </button>
                  </form>
                )}
              </div>
            )}

            <p className="detail-draft-note">
              Clicking WhatsApp opens a pre-filled draft — review and press Send in WhatsApp to start
              chatting, or use Request Callback to leave your details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
