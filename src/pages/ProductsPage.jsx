import '../styles.css';
import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Printer, RotateCcw, LayoutGrid, List, Eye, MessageCircle } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import CTASection from '../components/CTASection';
import { getProducts, getCategories, getCategoryById, HING_CATEGORY_IDS } from '../store/productsData';
import {
  buildWhatsappUrl,
  buildProductEnquiryMessage,
  formatPriceDisplay,
} from '../config/siteConfig';
import { usePageMeta } from '../lib/seo';
import { trackEvent } from '../lib/analytics';

export default function ProductsPage() {
  usePageMeta({
    title: 'Products Catalog',
    description:
      'Browse DooDee India products — Hing, Dhoop, Hawan Samagri, Camphor Gold, Roli, Sindoor, and Kalawa with pack sizes and M.R.P.',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [products, setProducts] = useState(() => getProducts());
  const [categories, setCategories] = useState(() => getCategories());
  const [modalState, setModalState] = useState(null);

  const HING_CAT_IDS = useMemo(() => new Set(HING_CATEGORY_IDS), []);

  useEffect(() => {
    trackEvent('view_products');
  }, []);

  useEffect(() => {
    const refreshAll = () => {
      setProducts(getProducts());
      setCategories(getCategories());
    };
    function handleStorage(e) {
      if (e.key === 'doodee_products') setProducts(getProducts());
      else if (e.key === 'doodee_categories') setCategories(getCategories());
    }
    window.addEventListener('doodee:data-updated', refreshAll);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('doodee:data-updated', refreshAll);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active !== false),
    [categories]
  );

  const paramCat = searchParams.get('category') || 'all';
  const activeFilter =
    paramCat !== 'all' && !activeCategories.some((c) => c.id === paramCat) ? 'all' : paramCat;
  const paramRange = searchParams.get('range');
  const groupFilter =
    activeFilter !== 'all'
      ? 'all'
      : paramRange === 'hing' || paramRange === 'puja'
      ? paramRange
      : 'all';

  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.in)');
    if (!els.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [products, categories, activeFilter, groupFilter, viewMode, searchTerm, sortBy]);

  const publicProducts = useMemo(
    () => products.filter((p) => p.active !== false),
    [products]
  );

  const hingCount = useMemo(
    () => publicProducts.filter((p) => HING_CAT_IDS.has(p.category)).length,
    [publicProducts, HING_CAT_IDS]
  );
  const pujaCount = publicProducts.length - hingCount;

  const visibleCategoryPills = useMemo(() => {
    return activeCategories.filter((cat) => {
      const count = publicProducts.filter((p) => p.category === cat.id).length;
      if (count === 0 && activeFilter !== cat.id) return false;
      if (activeFilter === 'all') {
        if (groupFilter === 'hing' && !HING_CAT_IDS.has(cat.id)) return false;
        if (groupFilter === 'puja' && HING_CAT_IDS.has(cat.id)) return false;
      }
      return true;
    });
  }, [activeCategories, publicProducts, activeFilter, groupFilter, HING_CAT_IDS]);

  const filteredAndSorted = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const list = publicProducts.filter((p) => {
      if (activeFilter !== 'all') {
        if (p.category !== activeFilter) return false;
      } else if (groupFilter === 'hing') {
        if (!HING_CAT_IDS.has(p.category)) return false;
      } else if (groupFilter === 'puja') {
        if (HING_CAT_IDS.has(p.category)) return false;
      }
      if (query) {
        const variantMatch = (p.variants || []).some(
          (v) =>
            (v.label || '').toLowerCase().includes(query) ||
            (v.weight || '').toLowerCase().includes(query) ||
            (v.outer || '').toLowerCase().includes(query) ||
            (v.qtyInBox || '').toLowerCase().includes(query) ||
            (v.qtyInCarton || '').toLowerCase().includes(query) ||
            (v.sku || '').toLowerCase().includes(query)
        );
        const match =
          p.name.toLowerCase().includes(query) ||
          (p.description || '').toLowerCase().includes(query) ||
          (p.weight || '').toLowerCase().includes(query) ||
          (p.outer || '').toLowerCase().includes(query) ||
          (p.qtyInBox || '').toLowerCase().includes(query) ||
          (p.qtyInCarton || '').toLowerCase().includes(query) ||
          (p.sku || '').toLowerCase().includes(query) ||
          variantMatch;
        if (!match) return false;
      }
      return true;
    });

    const getVarPrices = (prod) =>
      (prod.variants && prod.variants.length > 0 ? prod.variants.filter((v) => v.active !== false) : [prod])
        .map((v) => (v.priceMode === 'on_request' || v.price === null ? null : Number(v.price)))
        .filter((n) => n !== null && !Number.isNaN(n));

    const sorted = [...list];
    if (sortBy === 'featured') {
      sorted.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => {
        const paList = getVarPrices(a);
        const pbList = getVarPrices(b);
        const pa = paList.length > 0 ? Math.min(...paList) : Number.MAX_SAFE_INTEGER;
        const pb = pbList.length > 0 ? Math.min(...pbList) : Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => {
        const paList = getVarPrices(a);
        const pbList = getVarPrices(b);
        const pa = paList.length > 0 ? Math.max(...paList) : -1;
        const pb = pbList.length > 0 ? Math.max(...pbList) : -1;
        return pb - pa;
      });
    }
    return sorted;
  }, [publicProducts, activeFilter, groupFilter, HING_CAT_IDS, searchTerm, sortBy]);

  const handleSelectCategory = (catId) => {
    if (catId === 'all') {
      if (groupFilter !== 'all') setSearchParams({ range: groupFilter });
      else setSearchParams({});
    } else {
      setSearchParams({ category: catId });
    }
    trackEvent('filter_category', { category: catId });
  };

  const handleSelectGroup = (grp) => {
    if (grp === 'all') setSearchParams({});
    else setSearchParams({ range: grp });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <>
      <Header />

      <main id="main-content">
        {/* COMPACT OBSIDIAN CATALOG HERO */}
        <section className="catalog-hero">
          <div className="container catalog-hero-inner">
            <div>
              <div className="breadcrumb" style={{ justifyContent: 'flex-start', color: '#C4B8B0' }}>
                <Link to="/" style={{ color: 'var(--color-gold-bright)' }}>Home</Link>
                <span aria-hidden="true">/</span>
                <span>Products</span>
              </div>
              <h1>
                Complete Product <em>Catalogue</em>
              </h1>
              <p className="catalog-hero-sub">
                Transparent M.R.P., pack weights, box &amp; carton quantities — tap any item for
                full details or an instant WhatsApp quote.
              </p>
            </div>

            <div className="range-switcher" role="tablist" aria-label="Product range filter">
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'all' && groupFilter === 'all'}
                className={`range-tab${activeFilter === 'all' && groupFilter === 'all' ? ' active' : ''}`}
                onClick={() => handleSelectGroup('all')}
              >
                All Range <span>{publicProducts.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'all' && groupFilter === 'hing'}
                className={`range-tab${activeFilter === 'all' && groupFilter === 'hing' ? ' active' : ''}`}
                onClick={() => handleSelectGroup('hing')}
              >
                Hing <span>{hingCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'all' && groupFilter === 'puja'}
                className={`range-tab${activeFilter === 'all' && groupFilter === 'puja' ? ' active' : ''}`}
                onClick={() => handleSelectGroup('puja')}
              >
                Dhoop &amp; Puja <span>{pujaCount}</span>
              </button>
            </div>
          </div>
        </section>

        {/* CATALOG WORKSPACE */}
        <section className="catalog-workspace">
          <div className="container">
            {/* Clean Filter & Search Toolbar */}
            <div className="catalog-bar">
              <div className="catalog-search-wrap">
                <Search size={17} className="catalog-search-icon" aria-hidden="true" />
                <label htmlFor="catalogSearch" className="sr-only">
                  Search products
                </label>
                <input
                  id="catalogSearch"
                  type="search"
                  placeholder="Search by name, weight (e.g. 50 GM), outer (JAR, SHRINK)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="catalog-bar-right">
                <span className="catalog-count-label">
                  {filteredAndSorted.length} item{filteredAndSorted.length === 1 ? '' : 's'}
                </span>

                <label htmlFor="catalogSort" className="sr-only">
                  Sort products
                </label>
                <select
                  id="catalogSort"
                  className="catalog-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Featured first</option>
                  <option value="name-asc">Name (A–Z)</option>
                  <option value="price-asc">M.R.P. (Low → High)</option>
                  <option value="price-desc">M.R.P. (High → Low)</option>
                </select>

                <div className="view-toggle-group no-print" role="group" aria-label="Layout view">
                  <button
                    type="button"
                    className={`view-toggle-btn${viewMode === 'grid' ? ' active' : ''}`}
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    title="Card Grid View"
                  >
                    <LayoutGrid size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn${viewMode === 'list' ? ' active' : ''}`}
                    onClick={() => setViewMode('list')}
                    aria-label="Table list view"
                    title="Price-List Table View"
                  >
                    <List size={17} aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm no-print"
                  onClick={() => window.print()}
                  aria-label="Print product catalogue"
                >
                  <Printer size={16} aria-hidden="true" />
                  Print
                </button>
              </div>
            </div>

            {/* Category Pills Rail */}
            <div className="cat-rail" role="group" aria-label="Filter by product line">
              <button
                type="button"
                className={`cat-chip${activeFilter === 'all' ? ' active' : ''}`}
                onClick={() => handleSelectCategory('all')}
              >
                All Lines
              </button>
              {visibleCategoryPills.map((cat) => {
                const count = publicProducts.filter((p) => p.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`cat-chip${activeFilter === cat.id ? ' active' : ''}`}
                    onClick={() => handleSelectCategory(cat.id)}
                  >
                    <span className="cat-chip-dot" style={{ background: cat.color }} aria-hidden="true" />
                    {cat.label}
                    <span className="cat-chip-count">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Grid View OR Clean Price-List Table View */}
            {filteredAndSorted.length === 0 ? (
              <div className="empty-catalog-state">
                <h3>No matching products found</h3>
                <p>Try clearing your search term or switching back to all categories.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleResetFilters}>
                  <RotateCcw size={15} aria-hidden="true" />
                  Reset Filters
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="pcard-grid">
                {filteredAndSorted.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onViewDetails={(prod, variantId, quantity) =>
                      setModalState({ product: prod, variantId, quantity })
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="catalog-table-wrap">
                <table className="catalog-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Pack / Size</th>
                      <th>Outer</th>
                      <th>Qty / Box (Pack)</th>
                      <th>Qty / Carton</th>
                      <th>M.R.P.</th>
                      <th className="no-print" style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSorted.flatMap((p) => {
                      const cat = getCategoryById(p.category);
                      const activeVars =
                        Array.isArray(p.variants) && p.variants.length > 0
                          ? p.variants.filter((v) => v.active !== false)
                          : [p];
                      const rows = activeVars.length > 0 ? activeVars : [p];
                      return rows.map((vItem, vIdx) => {
                        const effectiveProd = {
                          ...p,
                          weight: vItem.weight || vItem.label || p.weight,
                          outer: vItem.outer ?? p.outer,
                          qtyInBox: vItem.qtyInBox ?? p.qtyInBox,
                          qtyInCarton: vItem.qtyInCarton ?? p.qtyInCarton,
                          price: vItem.price,
                          priceMode: vItem.priceMode,
                        };
                        const priceDisplay = formatPriceDisplay(vItem.price, vItem.priceMode);
                        const waUrl = buildWhatsappUrl(buildProductEnquiryMessage(effectiveProd));
                        return (
                          <tr key={`${p.id}-${vItem.id || vIdx}`}>
                            <td data-label="Product">
                              <strong>{p.name}</strong>
                            </td>
                            <td data-label="Category">
                              <span className="table-cat-pill">
                                <span
                                  className="cat-chip-dot"
                                  style={{ background: cat?.color || '#C8281E' }}
                                  aria-hidden="true"
                                />
                                {cat ? cat.label : p.category}
                              </span>
                            </td>
                            <td data-label="Pack / Size">{vItem.weight || vItem.label || '—'}</td>
                            <td data-label="Outer">{vItem.outer || '—'}</td>
                            <td data-label="Qty / Pack">{vItem.qtyInBox || '—'}</td>
                            <td data-label="Qty / Carton">{vItem.qtyInCarton || '—'}</td>
                            <td data-label="M.R.P.">
                              <strong style={{ color: 'var(--color-primary)' }}>{priceDisplay}</strong>
                            </td>
                            <td className="no-print" data-label="Actions">
                              <div className="table-row-btns">
                                <button
                                  type="button"
                                  className="pcard-icon-btn"
                                  onClick={() =>
                                    setModalState({ product: p, variantId: vItem.id || '', quantity: '' })
                                  }
                                  aria-label={`View details for ${p.name} ${vItem.weight || ''}`}
                                >
                                  <Eye size={15} aria-hidden="true" />
                                </button>
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="pcard-wa-btn"
                                  style={{ padding: '8px 14px' }}
                                >
                                  <MessageCircle size={14} aria-hidden="true" />
                                  <span>Enquire</span>
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <p className="whatsapp-clarity-note no-print">
              Clicking &ldquo;Enquire&rdquo; opens WhatsApp with a pre-filled draft containing the
              exact product, weight, box/carton specs, and M.R.P. — you review and send directly.
            </p>
          </div>
        </section>

        <CTASection
          heading="Ordering boxes, cartons, or bulk puja supplies?"
          description="Tell us the products and quantities you need — we'll confirm availability and dispatch details for your pincode on WhatsApp."
          whatsappLabel="Ask Us on WhatsApp"
          secondaryLabel="Or Use Our Contact Form"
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
