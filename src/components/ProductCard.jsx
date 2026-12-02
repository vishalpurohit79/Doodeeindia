import { useState } from 'react';
import { Eye, ChevronLeft, ChevronRight, Images, MessageCircle } from 'lucide-react';
import { getCategoryById } from '../store/productsData';
import {
  formatPriceDisplay,
  buildWhatsappUrl,
  buildProductEnquiryMessage,
} from '../config/siteConfig';
import { trackEvent } from '../lib/analytics';

export default function ProductCard({ product, onViewDetails }) {
  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.imageUrl
      ? [product.imageUrl]
      : [];

  const activeVariants = Array.isArray(product.variants) && product.variants.length > 0
    ? product.variants.filter((v) => v.active !== false)
    : [];
  const variantList = activeVariants.length > 0
    ? activeVariants
    : [
        {
          id: 'default',
          label: product.weight || 'Standard',
          weight: product.weight || '',
          outer: product.outer || '',
          qtyInBox: product.qtyInBox || '',
          qtyInCarton: product.qtyInCarton || '',
          price: product.price,
          priceMode: product.priceMode,
          imageIndex: 0,
        },
      ];

  const [selectedVarIdx, setSelectedVarIdx] = useState(0);
  const [orderQty, setOrderQty] = useState(1);
  const [qtyUnit, setQtyUnit] = useState('Pack');
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [brokenIndices, setBrokenIndices] = useState(() => new Set());

  const safeVarIdx = selectedVarIdx < variantList.length ? selectedVarIdx : 0;
  const activeVar = variantList[safeVarIdx];

  const safeIdx = activeImgIdx < images.length ? activeImgIdx : 0;
  const currentUrl = images[safeIdx] || '';
  const showImage = Boolean(currentUrl) && !brokenIndices.has(safeIdx);
  const hasMultiple = images.length > 1;

  const category = getCategoryById(product.category);
  const categoryLabel = category ? category.label : product.category || 'Uncategorized';
  const categoryColor = category?.color || '#C8281E';
  const priceDisplay = formatPriceDisplay(activeVar.price, activeVar.priceMode);
  const isBulk = activeVar.priceMode === 'on_request' || activeVar.price === null;

  const quantityStr = `${orderQty} ${qtyUnit}${orderQty > 1 && qtyUnit !== 'Box' ? 's' : orderQty > 1 && qtyUnit === 'Box' ? 'es' : ''}`;
  const effectiveProduct = {
    ...product,
    weight: activeVar.weight || activeVar.label,
    outer: activeVar.outer,
    qtyInBox: activeVar.qtyInBox,
    qtyInCarton: activeVar.qtyInCarton,
    price: activeVar.price,
    priceMode: activeVar.priceMode,
  };

  const whatsappUrl = buildWhatsappUrl(
    buildProductEnquiryMessage(effectiveProduct, { quantity: quantityStr })
  );

  const packLine = [
    activeVar.outer || null,
    activeVar.qtyInBox ? `${activeVar.qtyInBox} / pack` : null,
    activeVar.qtyInCarton ? `${activeVar.qtyInCarton} / carton` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleSelectVariant = (idx) => {
    setSelectedVarIdx(idx);
    const chosen = variantList[idx];
    if (chosen && Number.isFinite(chosen.imageIndex) && chosen.imageIndex < images.length) {
      setActiveImgIdx(chosen.imageIndex);
    }
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    setActiveImgIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setActiveImgIdx((prev) => (prev + 1) % images.length);
  };

  const handleMarkBroken = () => {
    setBrokenIndices((prev) => {
      const next = new Set(prev);
      next.add(safeIdx);
      return next;
    });
  };

  const openDetails = () => {
    if (onViewDetails) {
      onViewDetails(product, activeVar.id, quantityStr);
    }
  };

  return (
    <article className="pcard reveal in" data-category={product.category} data-id={product.id}>
      <div
        className="pcard-media"
        onClick={openDetails}
        style={{ cursor: onViewDetails ? 'pointer' : 'default' }}
      >
        <span className="pcard-cat-chip">
          <span className="pcard-cat-dot" style={{ background: categoryColor }} aria-hidden="true" />
          {categoryLabel}
        </span>

        {product.badge && <span className="pcard-badge">{product.badge}</span>}

        {hasMultiple && (
          <span className="photo-count-pill" style={{ top: 'auto', bottom: '12px', left: '12px' }}>
            <Images size={12} aria-hidden="true" />
            {safeIdx + 1}/{images.length}
          </span>
        )}

        {showImage ? (
          <img
            src={currentUrl}
            alt={`${product.imageAlt || product.name}${hasMultiple ? ` (${safeIdx + 1} of ${images.length})` : ''}`}
            className="product-photo"
            loading="lazy"
            onError={handleMarkBroken}
          />
        ) : (
          <div className="pcard-visual-stage" aria-hidden="true">
            <div className="pcard-pack-emblem" style={{ background: product.tinColor }}>
              <span className="pcard-pack-outer">{activeVar.outer || 'PACK'}</span>
              <strong className="pcard-pack-weight">{activeVar.weight || 'DOODEE'}</strong>
              <span className="pcard-pack-brand">DooDee India</span>
            </div>
          </div>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              className="card-slide-btn prev"
              onClick={handlePrev}
              aria-label={`Previous photo of ${product.name}`}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="card-slide-btn next"
              onClick={handleNext}
              aria-label={`Next photo of ${product.name}`}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <div className="card-slide-dots" role="tablist" aria-label="Product photo selector">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIdx}
                  aria-label={`Show photo ${idx + 1}`}
                  className={`card-dot${idx === safeIdx ? ' active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImgIdx(idx);
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="pcard-body">
        <div className="pcard-title-row">
          <h3>{product.name}</h3>
          {(activeVar.weight || activeVar.label) && (
            <span className="pcard-weight-pill">{activeVar.weight || activeVar.label}</span>
          )}
        </div>

        <p className="pcard-specs-line">{packLine || product.description}</p>

        {/* Pack Size / Weight Selector */}
        <div className="pcard-variants-wrap">
          <div className="pcard-var-label">
            <span>{variantList.length > 1 ? `Choose Pack (${variantList.length} sizes)` : 'Pack Size'}</span>
          </div>
          <div className="pcard-variants" role="group" aria-label={`Pack sizes for ${product.name}`}>
            {variantList.map((vItem, idx) => (
              <button
                key={vItem.id || idx}
                type="button"
                aria-pressed={idx === safeVarIdx}
                className={`variant-pill${idx === safeVarIdx ? ' active' : ''}`}
                onClick={() => handleSelectVariant(idx)}
              >
                {vItem.label || vItem.weight}
              </button>
            ))}
          </div>
        </div>

        {/* Choose Order Quantity */}
        <div className="pcard-qty-row">
          <span className="qty-title">Quantity</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div className="qty-stepper" role="group" aria-label={`Order quantity for ${product.name}`}>
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={orderQty <= 1}
                onClick={() => setOrderQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="qty-val" aria-live="polite">{orderQty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setOrderQty((q) => Math.min(999, q + 1))}
              >
                +
              </button>
            </div>
            <select
              aria-label={`Quantity unit for ${product.name}`}
              className="qty-unit-select"
              value={qtyUnit}
              onChange={(e) => setQtyUnit(e.target.value)}
            >
              <option value="Pack">Pack</option>
              <option value="Box">Box</option>
              <option value="Carton">Carton</option>
            </select>
          </div>
        </div>

        <div className="pcard-footer">
          <div className="pcard-price-block">
            <span className="pcard-mrp-label">M.R.P.</span>
            <span className="pcard-price">{priceDisplay}</span>
          </div>

          <div className="pcard-actions">
            {onViewDetails && (
              <button
                type="button"
                className="pcard-icon-btn"
                onClick={openDetails}
                aria-label={`View details for ${product.name} ${activeVar.weight || ''}`}
                title="View details & specs"
              >
                <Eye size={17} aria-hidden="true" />
              </button>
            )}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pcard-wa-btn"
              aria-label={`${isBulk ? 'Request quote' : 'Enquire'} for ${product.name} ${activeVar.weight || ''} on WhatsApp`}
              onClick={() =>
                trackEvent(isBulk ? 'click_bulk_enquiry' : 'click_product_whatsapp', {
                  productId: product.id,
                  productName: product.name,
                  weight: activeVar.weight,
                  quantity: quantityStr,
                  category: product.category,
                })
              }
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>{isBulk ? 'Quote' : 'Enquire'}</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
