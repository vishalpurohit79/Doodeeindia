import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Cloud,
  UploadCloud,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Star,
  ImagePlus,
  Plus,
  Copy,
  Search,
  LayoutGrid,
  List,
  Download,
  Upload,
  RotateCcw,
  Package,
  Tags,
  MessageSquareText,
  Database,
  Layers,
  AlertTriangle,
  X,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import {
  getProducts,
  getCategories,
  getCategoryById,
  addProductAsync,
  updateProductAsync,
  deleteProductAsync,
  resetProductsAndSyncAsync,
  exportProductsAsJSON,
  parseAndValidateImportJSON,
  applyImportedCatalogAndSyncAsync,
  fetchCatalogFromCloud,
  uploadProductImage,
  isStorageAvailable,
  getLastStorageError,
  slugifyText,
  normalizeVariantsList,
  MAX_IMAGES_PER_PRODUCT,
} from '../store/productsData';
import { countNewEnquiries, ENQUIRIES_STORAGE_KEY } from '../store/enquiriesData';
import {
  pushAllSeedToSupabase,
  syncAllFromCloud,
  autoSeedIfCloudEmpty,
  uploadSeedImagesAndSyncToSupabase,
} from '../store/cloudSync';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { TIN_COLOR_OPTIONS, formatPriceDisplay } from '../config/siteConfig';
import { usePageMeta } from '../lib/seo';

export default function AdminDashboardPage() {
  usePageMeta({
    title: 'Products — Admin Console',
    description: 'Manage DooDee India products, pack sizes, photo galleries, Supabase sync, and backups.',
  });

  const supabaseEnabled = isSupabaseConfigured();

  const [products, setProducts] = useState(() => getProducts());
  const [categories, setCategories] = useState(() => getCategories());
  const [newEnquiryCount, setNewEnquiryCount] = useState(() => countNewEnquiries());
  const [storageOk, setStorageOk] = useState(() => isStorageAvailable());
  const [storageErrDetail, setStorageErrDetail] = useState(() => getLastStorageError());
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(supabaseEnabled ? 'ready' : 'local');

  const [currentFilter, setCurrentFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [adminView, setAdminView] = useState('table'); // 'table' | 'grid'
  const [toasts, setToasts] = useState([]);

  // Add / Edit Tabbed Studio Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('details'); // 'details' | 'variants' | 'media'
  const [editingId, setEditingId] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [formCategory, setFormCategory] = useState('');
  const [formBadge, setFormBadge] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formFullDescription, setFormFullDescription] = useState('');
  const [formVariants, setFormVariants] = useState([]);
  const [formTinColor, setFormTinColor] = useState(TIN_COLOR_OPTIONS[0].value);
  const [formTinSize, setFormTinSize] = useState('small');
  const [formImages, setFormImages] = useState([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [formImageAlt, setFormImageAlt] = useState('');
  const [formIngredients, setFormIngredients] = useState('');
  const [formStorage, setFormStorage] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formSortOrder, setFormSortOrder] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [formFeatured, setFormFeatured] = useState(false);

  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageSizeHint, setImageSizeHint] = useState(
    `Upload up to ${MAX_IMAGES_PER_PRODUCT} photos (JPG, PNG, WEBP). First photo is the cover.`
  );
  const [imageError, setImageError] = useState('');
  const [formError, setFormError] = useState('');

  // Delete & Import modals
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [importPreview, setImportPreview] = useState(null);

  const fileInputRef = useRef(null);
  const importFileRef = useRef(null);

  const reloadAll = () => {
    setProducts(getProducts());
    setCategories(getCategories());
    setNewEnquiryCount(countNewEnquiries());
    setStorageOk(isStorageAvailable());
    setStorageErrDetail(getLastStorageError());
  };

  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  useEffect(() => {
    if (supabaseEnabled) {
      syncAllFromCloud({ includeEnquiries: true }).then(async (syncRes) => {
        const res = syncRes?.catalog;
        if (res?.source === 'supabase') {
          if (res.needsCloudMigration) {
            setCloudStatus('needs-migration');
          } else if (res.cloudEmpty) {
            const seedRes = await autoSeedIfCloudEmpty();
            if (seedRes?.autoSeeded) {
              setCloudStatus('synced');
              showToast(
                `Auto-seeded ${seedRes.categoryCount} categories & ${seedRes.productCount} products to Supabase!`,
                'success'
              );
            } else {
              setCloudStatus('empty-cloud');
            }
          } else {
            setCloudStatus('synced');
          }
          reloadAll();
        } else if (res?.missingTable) {
          setCloudStatus('missing-tables');
        } else if (res?.permissionDenied) {
          setCloudStatus('permission-denied');
        } else if (res?.error) {
          setCloudStatus('error');
        }
      });
    }

    const handleUpdate = () => reloadAll();
    const handleStorage = (e) => {
      if (
        e.key === 'doodee_products' ||
        e.key === 'doodee_categories' ||
        e.key === ENQUIRIES_STORAGE_KEY
      ) {
        reloadAll();
      }
    };
    window.addEventListener('doodee:data-updated', handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('doodee:data-updated', handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, [supabaseEnabled]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
        setDeleteModalOpen(false);
        setImportModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleRefreshCloud = async () => {
    setCloudSyncing(true);
    const res = await fetchCatalogFromCloud();
    setCloudSyncing(false);
    if (res.missingTable) {
      setCloudStatus('missing-tables');
      showToast('Database tables not created yet. Open Settings & DB to copy schema.sql.', 'danger');
      return;
    }
    if (res.permissionDenied) {
      setCloudStatus('permission-denied');
      showToast('Database GRANT permissions missing. Open Settings & DB to copy updated schema.sql.', 'danger');
      return;
    }
    if (res.error) {
      setCloudStatus('error');
      showToast(res.error, 'danger');
      return;
    }
    if (res.needsCloudMigration) {
      setCloudStatus('needs-migration');
      reloadAll();
      showToast('Local catalog has merged variants & photos; click Upload Photos & Sync to update Supabase.', 'success');
      return;
    }
    setCloudStatus(res.cloudEmpty ? 'empty-cloud' : 'synced');
    reloadAll();
    showToast(
      res.cloudEmpty
        ? 'Connected to Supabase (tables currently empty — click Push Local to Supabase to seed).'
        : 'Synced latest data from Supabase ✓',
      'success'
    );
  };

  const handleUploadImagesAndMigrate = async () => {
    if (
      !window.confirm(
        'Upload all product photos into your Supabase Storage bucket and migrate Supabase products to the merged multi-size catalog?'
      )
    ) {
      return;
    }
    setCloudSyncing(true);
    const res = await uploadSeedImagesAndSyncToSupabase();
    setCloudSyncing(false);
    if (res.missingVariantsColumn) {
      setCloudStatus('missing-variants');
      showToast(res.error, 'danger');
      return;
    }
    if (res.error) {
      if (res.error.toLowerCase().includes('permission denied')) {
        setCloudStatus('permission-denied');
      }
      showToast(res.error, 'danger');
      return;
    }
    setCloudStatus('synced');
    reloadAll();
    showToast(
      `Uploaded ${res.uploadedImages} photos to Supabase Storage & synced ${res.productCount} products!`,
      'success'
    );
  };

  const handlePushToSupabase = async () => {
    if (
      !window.confirm(
        'Upload your local Categories, Products, FAQs, and Site Settings into Supabase? Existing matching IDs will be updated.'
      )
    ) {
      return;
    }
    setCloudSyncing(true);
    const res = await pushAllSeedToSupabase();
    setCloudSyncing(false);
    if (res.missingVariantsColumn) {
      setCloudStatus('missing-variants');
      showToast(res.error, 'danger');
      return;
    }
    if (res.error) {
      if (res.error.toLowerCase().includes('permission denied')) {
        setCloudStatus('permission-denied');
      }
      showToast(res.error, 'danger');
      return;
    }
    setCloudStatus('synced');
    showToast(
      `Synced ${res.categoryCount} categories, ${res.productCount} products & ${res.faqCount} FAQs to Supabase ✓`,
      'success'
    );
  };

  const makeEmptyVariant = (idx = 0) => ({
    id: `var_${Date.now()}_${idx}`,
    label: '',
    weight: '',
    outer: 'JAR',
    qtyInBox: '',
    qtyInCarton: '',
    priceMode: 'fixed',
    price: '',
    sku: '',
    imageIndex: 0,
    sortOrder: idx + 1,
    active: true,
  });

  const openAddModal = () => {
    const cats = getCategories();
    setEditingId(null);
    setModalTab('details');
    setFormName('');
    setFormSlug('');
    setSlugTouched(false);
    setFormCategory(cats.length > 0 ? cats[0].id : '');
    setFormBadge('');
    setFormDescription('');
    setFormFullDescription('');
    setFormVariants([makeEmptyVariant(0)]);
    setFormTinColor(TIN_COLOR_OPTIONS[0].value);
    setFormTinSize('small');
    setFormImages([]);
    setPhotoUrlInput('');
    setFormImageAlt('');
    setFormIngredients('');
    setFormStorage('');
    setFormSku('');
    setFormSortOrder(String(products.length + 1));
    setFormActive(true);
    setFormFeatured(false);
    setImageError('');
    setImageSizeHint(
      `Upload up to ${MAX_IMAGES_PER_PRODUCT} photos (JPG, PNG, WEBP). First photo is the cover.`
    );
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (product, asDuplicate = false) => {
    const existingImages =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.imageUrl
        ? [product.imageUrl]
        : [];
    const normalizedVars = normalizeVariantsList(product.variants, product).map((item, idx) => ({
      ...item,
      id: asDuplicate ? `var_${Date.now()}_${idx}` : item.id,
      price: item.price === null || item.priceMode === 'on_request' ? '' : String(item.price),
      imageIndex: Number.isFinite(Number(item.imageIndex)) ? Number(item.imageIndex) : 0,
    }));
    setEditingId(asDuplicate ? null : product.id);
    setModalTab('details');
    setFormName(asDuplicate ? `${product.name} (Copy)` : product.name);
    setFormSlug(asDuplicate ? slugifyText(`${product.name}-copy`) : product.slug || slugifyText(product.name));
    setSlugTouched(!asDuplicate);
    setFormCategory(product.category);
    setFormBadge(product.badge || '');
    setFormDescription(product.description || '');
    setFormFullDescription(product.fullDescription || '');
    setFormVariants(normalizedVars);
    setFormTinColor(product.tinColor || TIN_COLOR_OPTIONS[0].value);
    setFormTinSize(product.tinSize || 'small');
    setFormImages(existingImages);
    setPhotoUrlInput('');
    setFormImageAlt(product.imageAlt || product.name || '');
    setFormIngredients(product.ingredients || '');
    setFormStorage(product.storageInstructions || '');
    setFormSku(asDuplicate ? '' : product.sku || '');
    setFormSortOrder(String(asDuplicate ? products.length + 1 : product.sortOrder ?? ''));
    setFormActive(asDuplicate ? false : product.active !== false);
    setFormFeatured(asDuplicate ? false : product.featured === true);
    setImageError('');
    setImageSizeHint(
      `${existingImages.length} / ${MAX_IMAGES_PER_PRODUCT} photos attached. First photo is the cover.`
    );
    setFormError('');
    setModalOpen(true);
  };

  const handleNameChange = (val) => {
    setFormName(val);
    if (!slugTouched) setFormSlug(val ? slugifyText(val) : '');
  };

  const handleVariantChange = (idx, field, val) => {
    setFormVariants((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, [field]: val };
        if (field === 'weight' && (!item.label || item.label === item.weight)) {
          next.label = val;
        }
        if (field === 'priceMode' && val === 'on_request') {
          next.price = '';
        }
        return next;
      })
    );
  };

  const handleMoveVariant = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= formVariants.length) return;
    setFormVariants((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleAddVariant = () => {
    setFormVariants((prev) => [...prev, makeEmptyVariant(prev.length)]);
  };

  const handleRemoveVariant = (idx) => {
    if (formVariants.length <= 1) return;
    setFormVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMultipleImagesChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = MAX_IMAGES_PER_PRODUCT - formImages.length;
    if (remainingSlots <= 0) {
      setImageError(`Maximum of ${MAX_IMAGES_PER_PRODUCT} photos per product reached.`);
      return;
    }

    const toProcess = files.slice(0, remainingSlots);
    setImageError('');
    setImageProcessing(true);

    const uploadedUrls = [];
    const errors = [];
    let storageType = 'local';

    for (const file of toProcess) {
      try {
        const res = await uploadProductImage(file, formSlug || formName || 'product');
        uploadedUrls.push(res.url);
        storageType = res.storage;
        if (res.cloudWarning) {
          errors.push(`Supabase Storage note for "${file.name}": ${res.cloudWarning} (kept local compressed copy).`);
        }
      } catch (err) {
        errors.push(typeof err === 'string' ? err : `Failed to process "${file.name}".`);
      }
    }

    const merged = [...formImages, ...uploadedUrls].slice(0, MAX_IMAGES_PER_PRODUCT);
    setFormImages(merged);
    if (!formImageAlt && formName) setFormImageAlt(formName);

    if (files.length > remainingSlots) {
      errors.push(`Only ${remainingSlots} additional photo(s) could be added (max ${MAX_IMAGES_PER_PRODUCT}).`);
    }

    if (errors.length > 0) setImageError(errors.join(' '));
    setImageSizeHint(
      `${merged.length} / ${MAX_IMAGES_PER_PRODUCT} photo(s) attached${
        storageType === 'supabase' ? ' (stored in Supabase Storage)' : ' (compressed)'
      }.`
    );

    setImageProcessing(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddPhotoUrl = () => {
    const url = photoUrlInput.trim();
    if (!url) return;
    if (formImages.length >= MAX_IMAGES_PER_PRODUCT) {
      setImageError(`Maximum of ${MAX_IMAGES_PER_PRODUCT} photos reached.`);
      return;
    }
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('./') && !url.startsWith('/')) {
      setImageError('Enter a valid image URL starting with https:// or ./products/...');
      return;
    }
    setImageError('');
    const merged = [...formImages, url];
    setFormImages(merged);
    setPhotoUrlInput('');
    setImageSizeHint(`${merged.length} / ${MAX_IMAGES_PER_PRODUCT} photos attached.`);
  };

  const moveImage = (idx, direction) => {
    const target = idx + direction;
    if (target < 0 || target >= formImages.length) return;
    const next = [...formImages];
    [next[idx], next[target]] = [next[target], next[idx]];
    setFormImages(next);
  };

  const setPrimaryImage = (idx) => {
    if (idx === 0 || idx >= formImages.length) return;
    const next = [formImages[idx], ...formImages.filter((_, i) => i !== idx)];
    setFormImages(next);
  };

  const removeImageAt = (idx) => {
    const next = formImages.filter((_, i) => i !== idx);
    setFormImages(next);
    setImageSizeHint(`${next.length} / ${MAX_IMAGES_PER_PRODUCT} photos attached.`);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formName.trim()) {
      setModalTab('details');
      setFormError("Product name can't be empty.");
      return;
    }

    if (formVariants.length === 0) {
      setModalTab('variants');
      setFormError('Add at least one pack size option.');
      return;
    }

    for (let i = 0; i < formVariants.length; i++) {
      const vItem = formVariants[i];
      if (!String(vItem.label || vItem.weight || '').trim()) {
        setModalTab('variants');
        setFormError(`Pack option #${i + 1} needs a Pack / Weight label (e.g. 50 GM).`);
        return;
      }
      if (vItem.priceMode === 'fixed' && vItem.price === '') {
        setModalTab('variants');
        setFormError(
          `Enter a numeric M.R.P. for "${vItem.label || vItem.weight}", or switch it to "On Request".`
        );
        return;
      }
    }

    const preparedVariants = formVariants.map((vItem, idx) => ({
      id: vItem.id || `var_${Date.now()}_${idx}`,
      label: String(vItem.label || vItem.weight).trim(),
      weight: String(vItem.weight || vItem.label).trim(),
      outer: String(vItem.outer || '').trim(),
      qtyInBox: String(vItem.qtyInBox || '').trim(),
      qtyInCarton: String(vItem.qtyInCarton || '').trim(),
      priceMode: vItem.priceMode === 'on_request' ? 'on_request' : 'fixed',
      price: vItem.priceMode === 'on_request' ? null : Number(vItem.price),
      sku: String(vItem.sku || '').trim(),
      imageIndex: Number.isFinite(Number(vItem.imageIndex)) ? Math.max(0, Number(vItem.imageIndex)) : 0,
      sortOrder: idx + 1,
      active: vItem.active !== false,
    }));

    const leadVar = preparedVariants.find((item) => item.active !== false) || preparedVariants[0];

    setSavingProduct(true);
    const payload = {
      name: formName.trim(),
      slug: formSlug.trim() || slugifyText(formName),
      category: formCategory,
      badge: formBadge.trim(),
      description: formDescription.trim(),
      fullDescription: formFullDescription.trim(),
      variants: preparedVariants,
      weight: leadVar.weight,
      outer: leadVar.outer,
      qtyInBox: leadVar.qtyInBox,
      qtyInCarton: leadVar.qtyInCarton,
      priceMode: leadVar.priceMode,
      price: leadVar.price,
      tinColor: formTinColor || TIN_COLOR_OPTIONS[0].value,
      tinSize: formTinSize,
      images: formImages,
      imageUrl: formImages[0] || '',
      imageAlt: formImageAlt.trim() || formName.trim(),
      ingredients: formIngredients.trim(),
      storageInstructions: formStorage.trim(),
      sku: leadVar.sku || formSku.trim(),
      sortOrder: formSortOrder !== '' ? Number(formSortOrder) : undefined,
      active: formActive,
      featured: formFeatured,
    };

    const res = editingId ? await updateProductAsync(editingId, payload) : await addProductAsync(payload);
    setSavingProduct(false);

    if (res.error) {
      setFormError(res.error);
      return;
    }

    if (res.cloudWarning) {
      showToast(`Saved locally, but Supabase sync warned: ${res.cloudWarning}`, 'danger');
    } else {
      showToast(
        res.syncedToCloud
          ? editingId
            ? 'Product updated & synced to Supabase ✓'
            : 'Product added & synced to Supabase ✓'
          : editingId
          ? 'Product updated.'
          : 'Product added.',
        'success'
      );
    }

    setModalOpen(false);
    reloadAll();
  };

  const handleToggleActive = async (product) => {
    const res = await updateProductAsync(product.id, {
      ...product,
      active: product.active === false,
    });
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    if (res.cloudWarning) {
      showToast(`Updated locally, but Supabase sync warned: ${res.cloudWarning}`, 'danger');
    } else {
      const suffix = res.syncedToCloud ? ' (synced to Supabase ✓)' : '';
      showToast(
        res.product.active
          ? `"${product.name}" is now visible publicly.${suffix}`
          : `"${product.name}" hidden from public catalog.${suffix}`,
        'success'
      );
    }
    reloadAll();
  };

  const handleToggleFeatured = async (product) => {
    const res = await updateProductAsync(product.id, {
      ...product,
      featured: !product.featured,
    });
    if (res.error) {
      showToast(res.error, 'danger');
      return;
    }
    if (res.cloudWarning) {
      showToast(`Updated locally, but Supabase sync warned: ${res.cloudWarning}`, 'danger');
    } else {
      const suffix = res.syncedToCloud ? ' (synced to Supabase ✓)' : '';
      showToast(
        res.product.featured
          ? `"${product.name}" featured on homepage.${suffix}`
          : `"${product.name}" removed from homepage featured.${suffix}`,
        'success'
      );
    }
    reloadAll();
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    const res = await deleteProductAsync(deletingProduct.id);
    if (res.error) {
      showToast(res.error, 'danger');
    } else if (res.cloudWarning) {
      showToast(`Deleted locally (cloud notice: ${res.cloudWarning})`, 'danger');
    } else {
      showToast('Product deleted.', 'danger');
    }
    setDeleteModalOpen(false);
    setDeletingProduct(null);
    reloadAll();
  };

  const handleResetCatalog = async () => {
    if (
      !window.confirm(
        "Reset the catalog to DooDee India's merged seed entries (16 active product lines covering 55+ pack sizes + 1 Chaaval draft)?"
      )
    )
      return;
    const res = await resetProductsAndSyncAsync();
    if (res && !res.ok) {
      showToast(res.error || 'Could not reset catalog.', 'danger');
      return;
    }
    reloadAll();
    showToast(
      res?.cloudWarning
        ? `Reset locally (Supabase note: ${res.cloudWarning})`
        : 'Catalog reset to default seed products.',
      res?.cloudWarning ? 'danger' : 'success'
    );
  };

  const handleExport = () => {
    const json = exportProductsAsJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doodee-catalog-v4-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('JSON catalog backup exported.', 'success');
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setImportText(String(evt.target?.result || ''));
      setImportError('');
      setImportPreview(null);
    };
    reader.onerror = () => setImportError("Couldn't read that file.");
    reader.readAsText(file);
  };

  const handlePreviewImport = () => {
    setImportError('');
    setImportPreview(null);
    if (!importText.trim()) {
      setImportError('Choose a JSON file or paste backup JSON first.');
      return;
    }
    const result = parseAndValidateImportJSON(importText.trim());
    if (!result.valid) {
      setImportError(result.error);
      return;
    }
    setImportPreview(result);
  };

  const handleApplyImport = async () => {
    if (!importPreview?.data) return;
    const res = await applyImportedCatalogAndSyncAsync(importPreview.data);
    if (!res.success) {
      setImportError(res.error);
      return;
    }
    setImportModalOpen(false);
    setImportText('');
    setImportPreview(null);
    reloadAll();
    showToast(
      res.cloudWarning
        ? `Imported ${res.count} products locally (Supabase warning: ${res.cloudWarning})`
        : `Backup imported — ${res.count} products synced.`,
      res.cloudWarning ? 'danger' : 'success'
    );
  };

  const activeCount = products.filter((p) => p.active !== false).length;
  const totalVariantsCount = products.reduce(
    (sum, p) => sum + (Array.isArray(p.variants) && p.variants.length > 0 ? p.variants.length : 1),
    0
  );
  const activeCatCount = categories.filter((c) => c.active !== false).length;

  const filteredProducts = products.filter((p) => {
    if (currentFilter !== 'all' && p.category !== currentFilter) return false;
    if (visibilityFilter === 'active' && p.active === false) return false;
    if (visibilityFilter === 'hidden' && p.active !== false) return false;
    if (searchTerm.trim() !== '') {
      const term = searchTerm.trim().toLowerCase();
      const variantMatch = (p.variants || []).some(
        (v) =>
          (v.label || '').toLowerCase().includes(term) ||
          (v.weight || '').toLowerCase().includes(term) ||
          (v.outer || '').toLowerCase().includes(term) ||
          (v.qtyInBox || '').toLowerCase().includes(term) ||
          (v.qtyInCarton || '').toLowerCase().includes(term) ||
          (v.sku || '').toLowerCase().includes(term)
      );
      const match =
        p.name.toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term) ||
        (p.weight || '').toLowerCase().includes(term) ||
        (p.outer || '').toLowerCase().includes(term) ||
        (p.qtyInBox || '').toLowerCase().includes(term) ||
        (p.qtyInCarton || '').toLowerCase().includes(term) ||
        (p.sku || '').toLowerCase().includes(term) ||
        variantMatch;
      if (!match) return false;
    }
    return true;
  });

  const renderPackSummary = (p) => {
    const vars = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants : [p];
    const fixedPrices = vars
      .map((v) => (v.priceMode === 'on_request' || v.price === null ? null : Number(v.price)))
      .filter((n) => n !== null && !Number.isNaN(n));
    const priceSummary =
      vars.length > 1 && fixedPrices.length > 1
        ? `₹${Math.min(...fixedPrices).toLocaleString('en-IN')} – ₹${Math.max(...fixedPrices).toLocaleString('en-IN')}`
        : formatPriceDisplay(p.price, p.priceMode);
    return { vars, priceSummary };
  };

  return (
    <AdminLayout>
      {/* Topbar */}
      <div className="admin-topbar">
        <div>
          <h1>Product Catalogue</h1>
          <p>
            Manage merged product lines, pack sizes, multi-photo galleries, and live Supabase sync.
          </p>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleExport} title="Download JSON backup">
            <Download size={15} aria-hidden="true" /> Export
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setImportError('');
              setImportText('');
              setImportPreview(null);
              setImportModalOpen(true);
            }}
            title="Restore JSON backup"
          >
            <Upload size={15} aria-hidden="true" /> Import
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleResetCatalog} title="Reset to defaults">
            <RotateCcw size={15} aria-hidden="true" /> Reset
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} aria-hidden="true" /> Add Product
          </button>
        </div>
      </div>

      {!storageOk && (
        <div className="admin-alert-danger" role="alert">
          <div className="banner-msg">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              <strong>Browser storage unavailable{storageErrDetail ? ` (${storageErrDetail})` : ''}.</strong>{' '}
              Use normal browsing mode or free up local browser storage.
            </span>
          </div>
        </div>
      )}

      {/* Database Sync Status Banner */}
      {supabaseEnabled ? (
        <div
          className={
            cloudStatus === 'missing-tables' ||
            cloudStatus === 'permission-denied' ||
            cloudStatus === 'needs-migration' ||
            cloudStatus === 'missing-variants'
              ? 'admin-sync-notice'
              : 'admin-cloud-banner'
          }
          role="status"
        >
          <div className="banner-msg">
            <Cloud size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>
              <strong>Supabase Cloud Connected</strong>{' '}
              {cloudStatus === 'missing-tables'
                ? '— Tables not created yet. Open Settings & DB to copy schema.sql.'
                : cloudStatus === 'permission-denied'
                ? '— Missing table GRANTs. Open Settings & DB to run updated schema.sql.'
                : cloudStatus === 'missing-variants'
                ? '— Add the variants column in SQL Editor (see Settings & DB) to sync multi-size packs.'
                : cloudStatus === 'needs-migration'
                ? '— Storefront shows merged packs & photos locally; click Upload Photos & Sync to update Supabase.'
                : cloudStatus === 'empty-cloud'
                ? '— Tables are empty. Push your seed catalog to initialize.'
                : cloudStatus === 'error'
                ? '— Network fallback active; edits saved in browser cache.'
                : '— Real-time sync enabled with PostgreSQL & Storage.'}
            </span>
          </div>
          <div className="banner-actions">
            {(cloudStatus === 'missing-tables' ||
              cloudStatus === 'permission-denied' ||
              cloudStatus === 'missing-variants') && (
              <Link to="/admin/settings" className="btn btn-primary btn-sm">
                Open Setup &amp; SQL
              </Link>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleRefreshCloud}
              disabled={cloudSyncing}
            >
              <RefreshCw size={14} aria-hidden="true" /> Refresh
            </button>
            {cloudStatus !== 'missing-tables' &&
              cloudStatus !== 'permission-denied' &&
              cloudStatus !== 'missing-variants' && (
                <>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleUploadImagesAndMigrate}
                    disabled={cloudSyncing}
                  >
                    <ImagePlus size={14} aria-hidden="true" /> Upload Photos &amp; Sync
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handlePushToSupabase}
                    disabled={cloudSyncing}
                  >
                    <UploadCloud size={14} aria-hidden="true" /> Push to Cloud
                  </button>
                </>
              )}
          </div>
        </div>
      ) : (
        <div className="admin-sync-notice" role="note">
          <div className="banner-msg">
            <Database size={18} aria-hidden="true" />
            <span>
              <strong>Local Browser Mode:</strong> Add Supabase keys in <code>.env</code> for multi-device sync.
            </span>
          </div>
        </div>
      )}

      {/* KPI Overview */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Product Lines</span>
            <span className="stat-icon" aria-hidden="true">
              <Package size={16} />
            </span>
          </div>
          <div className="stat-value">{products.length}</div>
          <div className="stat-sub">
            {activeCount} active · {totalVariantsCount} pack sizes
          </div>
        </div>

        <Link to="/admin/categories" className="stat-card clickable">
          <div className="stat-top">
            <span className="stat-label">Categories</span>
            <span className="stat-icon" aria-hidden="true">
              <Tags size={16} />
            </span>
          </div>
          <div className="stat-value">{categories.length}</div>
          <div className="stat-sub">{activeCatCount} visible on storefront →</div>
        </Link>

        <Link to="/admin/enquiries" className="stat-card clickable">
          <div className="stat-top">
            <span className="stat-label">Unread Enquiries</span>
            <span className="stat-icon" aria-hidden="true">
              <MessageSquareText size={16} />
            </span>
          </div>
          <div className="stat-value">{newEnquiryCount}</div>
          <div className="stat-sub">Open customer inbox →</div>
        </Link>

        <Link to="/admin/settings" className="stat-card clickable">
          <div className="stat-top">
            <span className="stat-label">Cloud Database</span>
            <span className="stat-icon" aria-hidden="true">
              <Database size={16} />
            </span>
          </div>
          <div className="stat-value" style={{ fontSize: '1.25rem', paddingTop: '6px' }}>
            {cloudStatus === 'synced'
              ? 'Synced'
              : cloudStatus === 'needs-migration'
              ? 'Ready to Sync'
              : cloudStatus === 'missing-variants' || cloudStatus === 'permission-denied' || cloudStatus === 'missing-tables'
              ? 'SQL Needed'
              : 'Connected'}
          </div>
          <div className="stat-sub">Diagnostics &amp; settings →</div>
        </Link>
      </div>

      {/* Unified Filter & Search Console Toolbar */}
      <div className="console-toolbar">
        <div className="console-toolbar-left">
          <div className="search-box">
            <Search size={16} aria-hidden="true" />
            <label htmlFor="adminSearch" className="sr-only">
              Search products
            </label>
            <input
              id="adminSearch"
              type="search"
              placeholder="Search name, weight (50 GM), outer, SKU…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by category"
            className="admin-select"
            value={currentFilter}
            onChange={(e) => setCurrentFilter(e.target.value)}
          >
            <option value="all">All Categories ({products.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <div className="segmented-control" role="group" aria-label="Filter by visibility">
            {['all', 'active', 'hidden'].map((vis) => (
              <button
                key={vis}
                type="button"
                className={`segmented-btn${visibilityFilter === vis ? ' active' : ''}`}
                onClick={() => setVisibilityFilter(vis)}
              >
                {vis === 'all' ? 'All' : vis === 'active' ? 'Active' : 'Drafts'}
              </button>
            ))}
          </div>
        </div>

        <div className="console-toolbar-right">
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-soft)' }}>
            {filteredProducts.length} shown
          </span>
          <div className="segmented-control" role="group" aria-label="Admin layout toggle">
            <button
              type="button"
              className={`segmented-btn${adminView === 'table' ? ' active' : ''}`}
              onClick={() => setAdminView('table')}
              aria-label="Table view"
              title="Table view"
            >
              <List size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`segmented-btn${adminView === 'grid' ? ' active' : ''}`}
              onClick={() => setAdminView('grid')}
              aria-label="Card grid view"
              title="Grid view"
            >
              <LayoutGrid size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Products View: Empty / Table / Grid */}
      {filteredProducts.length === 0 ? (
        <div className="table-card">
          <div className="empty-table-state">
            <div className="empty-icon-wrap" aria-hidden="true">
              <Package size={24} />
            </div>
            <h3>No matching products</h3>
            <p>Clear your filters or search query, or add a new product line.</p>
          </div>
        </div>
      ) : adminView === 'table' ? (
        <div className="table-card">
          <table className="product-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Pack Sizes</th>
                <th>M.R.P. Range</th>
                <th>Photos</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const cat = getCategoryById(p.category);
                const catLabel = cat ? cat.label : p.category || 'Uncategorized';
                const catColor = cat ? cat.color : '#C8281E';
                const photoCount =
                  Array.isArray(p.images) && p.images.length > 0 ? p.images.length : p.imageUrl ? 1 : 0;
                const { vars, priceSummary } = renderPackSummary(p);

                return (
                  <tr key={p.id}>
                    <td data-label="Product">
                      <div className="row-product">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt="" className="tin-swatch" />
                        ) : (
                          <div className="tin-swatch" style={{ background: p.tinColor }} aria-hidden="true" />
                        )}
                        <div>
                          <div className="row-product-name">
                            {p.name}{' '}
                            {p.badge && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  background: '#FFF2DF',
                                  color: '#9E1B14',
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  marginLeft: '4px',
                                }}
                              >
                                {p.badge}
                              </span>
                            )}
                          </div>
                          <div className="row-product-desc">{p.description}</div>
                        </div>
                      </div>
                    </td>

                    <td data-label="Category">
                      <span className="badge-pill" style={{ background: `${catColor}18`, color: catColor }}>
                        {catLabel}
                      </span>
                    </td>

                    <td data-label="Pack Sizes">
                      <div className="variant-chip-list">
                        {vars.slice(0, 4).map((vItem, idx) => (
                          <span key={vItem.id || idx} className="variant-mini-chip">
                            {vItem.label || vItem.weight || '—'}
                          </span>
                        ))}
                        {vars.length > 4 && (
                          <span className="variant-mini-chip">+{vars.length - 4} more</span>
                        )}
                      </div>
                    </td>

                    <td data-label="M.R.P. Range">
                      <strong style={{ color: 'var(--color-dark)' }}>{priceSummary}</strong>
                    </td>

                    <td data-label="Photos">
                      <span style={{ fontSize: '0.82rem', color: 'var(--color-text-soft)', fontWeight: 600 }}>
                        {photoCount > 0 ? `${photoCount} photo${photoCount > 1 ? 's' : ''}` : 'Emblem'}
                      </span>
                    </td>

                    <td data-label="Status">
                      <button
                        type="button"
                        className={`status-toggle-btn ${p.active !== false ? 'is-active' : 'is-hidden'}`}
                        onClick={() => handleToggleActive(p)}
                        title={p.active !== false ? 'Click to hide from site' : 'Click to publish'}
                      >
                        {p.active !== false ? (
                          <>
                            <Eye size={13} aria-hidden="true" /> Active
                          </>
                        ) : (
                          <>
                            <EyeOff size={13} aria-hidden="true" /> Hidden
                          </>
                        )}
                      </button>
                    </td>

                    <td data-label="Actions">
                      <div className="row-actions">
                        <button
                          type="button"
                          className={`icon-btn${p.featured ? ' active-star' : ''}`}
                          onClick={() => handleToggleFeatured(p)}
                          aria-label={p.featured ? `Unfeature ${p.name}` : `Feature ${p.name}`}
                          title={p.featured ? 'Remove from Homepage Featured' : 'Feature on Homepage'}
                        >
                          <Star size={15} fill={p.featured ? 'currentColor' : 'none'} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditModal(p, false)}
                          aria-label={`Edit ${p.name}`}
                          title="Edit product & variants"
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditModal(p, true)}
                          aria-label={`Duplicate ${p.name}`}
                          title="Duplicate product"
                        >
                          <Copy size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => {
                            setDeletingProduct(p);
                            setDeleteModalOpen(true);
                          }}
                          aria-label={`Delete ${p.name}`}
                          title="Delete"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-pgrid">
          {filteredProducts.map((p) => {
            const cat = getCategoryById(p.category);
            const catLabel = cat ? cat.label : p.category || 'Uncategorized';
            const catColor = cat ? cat.color : '#C8281E';
            const { vars, priceSummary } = renderPackSummary(p);

            return (
              <article key={p.id} className="admin-pcard">
                <div className="admin-pcard-media">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.imageAlt || p.name} />
                  ) : (
                    <div
                      style={{
                        width: '72px',
                        height: '72px',
                        borderRadius: '14px',
                        background: p.tinColor,
                      }}
                    />
                  )}
                </div>
                <div className="admin-pcard-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span className="badge-pill" style={{ background: `${catColor}18`, color: catColor }}>
                      {catLabel}
                    </span>
                    <button
                      type="button"
                      className={`status-toggle-btn ${p.active !== false ? 'is-active' : 'is-hidden'}`}
                      onClick={() => handleToggleActive(p)}
                    >
                      {p.active !== false ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                  <strong style={{ fontSize: '1rem', color: 'var(--color-dark)' }}>{p.name}</strong>
                  <div className="variant-chip-list">
                    {vars.slice(0, 4).map((vItem, idx) => (
                      <span key={vItem.id || idx} className="variant-mini-chip">
                        {vItem.label || vItem.weight}
                      </span>
                    ))}
                    {vars.length > 4 && <span className="variant-mini-chip">+{vars.length - 4}</span>}
                  </div>
                  <div className="admin-pcard-foot">
                    <strong>{priceSummary}</strong>
                    <div className="row-actions">
                      <button
                        type="button"
                        className={`icon-btn${p.featured ? ' active-star' : ''}`}
                        onClick={() => handleToggleFeatured(p)}
                        title={p.featured ? 'Unfeature' : 'Feature on Homepage'}
                      >
                        <Star size={14} fill={p.featured ? 'currentColor' : 'none'} />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => openEditModal(p, false)} title="Edit">
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => {
                          setDeletingProduct(p);
                          setDeleteModalOpen(true);
                        }}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TABBED PRODUCT STUDIO MODAL */}
      {modalOpen && (
        <div
          className="modal-overlay open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="productModalTitle"
          onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}
        >
          <div className="modal-card">
            <div className="modal-head">
              <h2 id="productModalTitle">{editingId ? `Edit: ${formName || 'Product'}` : 'Add New Product'}</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close product modal"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="modal-tabs" role="tablist" aria-label="Product editor sections">
              <button
                type="button"
                role="tab"
                aria-selected={modalTab === 'details'}
                className={`modal-tab-btn${modalTab === 'details' ? ' active' : ''}`}
                onClick={() => setModalTab('details')}
              >
                <Package size={15} aria-hidden="true" /> Details &amp; Visibility
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modalTab === 'variants'}
                className={`modal-tab-btn${modalTab === 'variants' ? ' active' : ''}`}
                onClick={() => setModalTab('variants')}
              >
                <Layers size={15} aria-hidden="true" /> Pack Sizes &amp; M.R.P. ({formVariants.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modalTab === 'media'}
                className={`modal-tab-btn${modalTab === 'media' ? ' active' : ''}`}
                onClick={() => setModalTab('media')}
              >
                <ImagePlus size={15} aria-hidden="true" /> Photos &amp; Specs ({formImages.length})
              </button>
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="modal-scroll-body">
                {modalTab === 'details' && (
                  <>
                    <div className="form-row">
                      <div className="form-field">
                        <label htmlFor="productNameInput">Product Name *</label>
                        <input
                          type="text"
                          id="productNameInput"
                          placeholder="e.g. Doo-Dee Gold Hing"
                          value={formName}
                          onChange={(e) => handleNameChange(e.target.value)}
                          autoFocus
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="productSlugInput">URL Slug *</label>
                        <input
                          type="text"
                          id="productSlugInput"
                          placeholder="doodee-gold-hing"
                          value={formSlug}
                          onChange={(e) => {
                            setSlugTouched(true);
                            setFormSlug(e.target.value);
                          }}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-field">
                        <label htmlFor="productCategorySelect">Category *</label>
                        <select
                          id="productCategorySelect"
                          value={formCategory}
                          onChange={(e) => setFormCategory(e.target.value)}
                          required
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-field">
                        <label htmlFor="productBadgeInput">Highlight Badge (optional)</label>
                        <input
                          type="text"
                          id="productBadgeInput"
                          placeholder="e.g. Bestseller, Pure Camphor"
                          value={formBadge}
                          onChange={(e) => setFormBadge(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-field">
                      <label htmlFor="productDescInput">Short Description *</label>
                      <textarea
                        id="productDescInput"
                        placeholder="Concise summary displayed on product cards."
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="productFullDescInput">Full Description (optional)</label>
                      <textarea
                        id="productFullDescInput"
                        placeholder="Extended product story or details shown inside View Details modal."
                        value={formFullDescription}
                        onChange={(e) => setFormFullDescription(e.target.value)}
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-field">
                        <label>Fallback Packaging Theme</label>
                        <div className="color-swatch-row">
                          {TIN_COLOR_OPTIONS.map((opt) => (
                            <button
                              key={opt.name}
                              type="button"
                              className={`color-swatch ${formTinColor === opt.value ? 'selected' : ''}`}
                              style={{ background: opt.value }}
                              title={opt.name}
                              aria-label={`Select color ${opt.name}`}
                              onClick={() => setFormTinColor(opt.value)}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="form-field">
                        <label htmlFor="productTinSizeSelect">Fallback Tin Size</label>
                        <select
                          id="productTinSizeSelect"
                          value={formTinSize}
                          onChange={(e) => setFormTinSize(e.target.value)}
                        >
                          <option value="small">Standard Pack</option>
                          <option value="large">Large / Bulk Pack</option>
                        </select>
                      </div>
                    </div>

                    <div className="checkbox-row">
                      <input
                        type="checkbox"
                        id="productActiveCheck"
                        checked={formActive}
                        onChange={(e) => setFormActive(e.target.checked)}
                      />
                      <label htmlFor="productActiveCheck">Published (visible to customers on website)</label>
                    </div>

                    <div className="checkbox-row" style={{ marginBottom: 0 }}>
                      <input
                        type="checkbox"
                        id="productFeaturedCheck"
                        checked={formFeatured}
                        onChange={(e) => setFormFeatured(e.target.checked)}
                      />
                      <label htmlFor="productFeaturedCheck">Feature on Homepage (up to 3 active products)</label>
                    </div>
                  </>
                )}

                {modalTab === 'variants' && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        marginBottom: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontSize: '0.84rem', color: 'var(--color-text-soft)' }}>
                        Each option appears as a selectable pack size button on the website card &amp; modal.
                      </span>
                      <button type="button" className="btn btn-primary btn-sm" onClick={handleAddVariant}>
                        <Plus size={14} aria-hidden="true" /> Add Pack Size
                      </button>
                    </div>

                    <datalist id="outerOptionsList">
                      <option value="BOX" />
                      <option value="JAR" />
                      <option value="TREY" />
                      <option value="HANGER" />
                      <option value="SHRINK" />
                      <option value="POUCH" />
                    </datalist>

                    <div className="variant-editor-list">
                      {formVariants.map((vItem, vIdx) => (
                        <div key={vItem.id || vIdx} className="variant-editor-card">
                          <div className="variant-editor-head">
                            <strong>Option #{vIdx + 1}</strong>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                type="button"
                                className="tile-btn"
                                title="Move up"
                                disabled={vIdx === 0}
                                onClick={() => handleMoveVariant(vIdx, -1)}
                              >
                                <ArrowUp size={12} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="tile-btn"
                                title="Move down"
                                disabled={vIdx === formVariants.length - 1}
                                onClick={() => handleMoveVariant(vIdx, 1)}
                              >
                                <ArrowDown size={12} aria-hidden="true" />
                              </button>
                              <label
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  fontSize: '0.78rem',
                                  margin: '0 4px',
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={vItem.active !== false}
                                  onChange={(e) => handleVariantChange(vIdx, 'active', e.target.checked)}
                                />
                                Visible
                              </label>
                              {formVariants.length > 1 && (
                                <button
                                  type="button"
                                  className="tile-btn danger"
                                  title="Remove pack size"
                                  aria-label={`Remove pack size #${vIdx + 1}`}
                                  onClick={() => handleRemoveVariant(vIdx)}
                                >
                                  <X size={13} aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="variant-grid-3">
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>Pack / Weight *</label>
                              <input
                                type="text"
                                placeholder="e.g. 50 GM"
                                value={vItem.weight}
                                onChange={(e) => handleVariantChange(vIdx, 'weight', e.target.value)}
                                required
                              />
                            </div>
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>Button Label *</label>
                              <input
                                type="text"
                                placeholder="e.g. 50 GM Box"
                                value={vItem.label}
                                onChange={(e) => handleVariantChange(vIdx, 'label', e.target.value)}
                                required
                              />
                            </div>
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>Outer</label>
                              <input
                                type="text"
                                list="outerOptionsList"
                                placeholder="BOX / JAR / SHRINK"
                                value={vItem.outer}
                                onChange={(e) => handleVariantChange(vIdx, 'outer', e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="variant-grid-3" style={{ marginTop: '10px' }}>
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>Qty in Box / Pack</label>
                              <input
                                type="text"
                                placeholder="e.g. 12 PCS"
                                value={vItem.qtyInBox}
                                onChange={(e) => handleVariantChange(vIdx, 'qtyInBox', e.target.value)}
                              />
                            </div>
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>Qty in Carton</label>
                              <input
                                type="text"
                                placeholder="e.g. 24 JAR"
                                value={vItem.qtyInCarton}
                                onChange={(e) => handleVariantChange(vIdx, 'qtyInCarton', e.target.value)}
                              />
                            </div>
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>SKU (optional)</label>
                              <input
                                type="text"
                                placeholder="e.g. DD-GOLD-50G"
                                value={vItem.sku}
                                onChange={(e) => handleVariantChange(vIdx, 'sku', e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="variant-grid-3" style={{ marginTop: '10px' }}>
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>M.R.P. Mode</label>
                              <select
                                value={vItem.priceMode}
                                onChange={(e) => handleVariantChange(vIdx, 'priceMode', e.target.value)}
                              >
                                <option value="fixed">Fixed M.R.P. (₹)</option>
                                <option value="on_request">On Request</option>
                              </select>
                            </div>
                            {vItem.priceMode === 'fixed' ? (
                              <div className="form-field" style={{ marginBottom: 0 }}>
                                <label>M.R.P. (₹) *</label>
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  placeholder="e.g. 91"
                                  value={vItem.price}
                                  onChange={(e) => handleVariantChange(vIdx, 'price', e.target.value)}
                                  required
                                />
                              </div>
                            ) : (
                              <div />
                            )}
                            <div className="form-field" style={{ marginBottom: 0 }}>
                              <label>Highlight Photo # (0 = Cover)</label>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={vItem.imageIndex ?? 0}
                                onChange={(e) => handleVariantChange(vIdx, 'imageIndex', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {modalTab === 'media' && (
                  <>
                    <div className="form-field">
                      <label>Upload Product Photos (up to {MAX_IMAGES_PER_PRODUCT})</label>
                      <div className="multi-image-toolbar">
                        <input
                          type="file"
                          ref={fileInputRef}
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          style={{ display: 'none' }}
                          onChange={handleMultipleImagesChange}
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={imageProcessing || formImages.length >= MAX_IMAGES_PER_PRODUCT}
                        >
                          <ImagePlus size={15} aria-hidden="true" />
                          {imageProcessing
                            ? 'Processing…'
                            : formImages.length > 0
                            ? 'Add More Photos'
                            : 'Upload Photos'}
                        </button>
                        <span className="hint" style={{ margin: 0 }}>
                          {imageSizeHint}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <input
                          type="text"
                          placeholder="Or paste image URL (https://… or ./products/…)"
                          value={photoUrlInput}
                          onChange={(e) => setPhotoUrlInput(e.target.value)}
                          style={{ flex: 1 }}
                        />
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={handleAddPhotoUrl}
                          disabled={!photoUrlInput.trim()}
                        >
                          Add URL
                        </button>
                      </div>

                      {imageError && (
                        <p className="hint" style={{ color: 'var(--admin-danger)', marginTop: '6px' }} role="alert">
                          {imageError}
                        </p>
                      )}

                      {formImages.length > 0 && (
                        <div className="multi-image-grid">
                          {formImages.map((url, idx) => (
                            <div key={idx} className={`multi-image-tile${idx === 0 ? ' is-cover' : ''}`}>
                              {idx === 0 && <span className="cover-badge">Cover</span>}
                              <img src={url} alt={`${formName || 'Product'} photo ${idx + 1}`} />
                              <div className="tile-actions">
                                <button
                                  type="button"
                                  className="tile-btn"
                                  title="Move left"
                                  aria-label="Move photo left"
                                  disabled={idx === 0}
                                  onClick={() => moveImage(idx, -1)}
                                >
                                  <ArrowLeft size={13} aria-hidden="true" />
                                </button>
                                {idx !== 0 && (
                                  <button
                                    type="button"
                                    className="tile-btn"
                                    title="Set as cover photo"
                                    aria-label="Set as cover photo"
                                    onClick={() => setPrimaryImage(idx)}
                                  >
                                    <Star size={13} aria-hidden="true" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="tile-btn"
                                  title="Move right"
                                  aria-label="Move photo right"
                                  disabled={idx === formImages.length - 1}
                                  onClick={() => moveImage(idx, 1)}
                                >
                                  <ArrowRight size={13} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="tile-btn danger"
                                  title="Remove photo"
                                  aria-label="Remove photo"
                                  onClick={() => removeImageAt(idx)}
                                >
                                  <X size={13} aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="productImageAltInput">Image Alt Text</label>
                      <input
                        type="text"
                        id="productImageAltInput"
                        placeholder="Describe the photo for accessibility"
                        value={formImageAlt}
                        onChange={(e) => setFormImageAlt(e.target.value)}
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-field">
                        <label htmlFor="productIngredientsInput">Ingredients / Composition (optional)</label>
                        <input
                          type="text"
                          id="productIngredientsInput"
                          placeholder="Only verified label text"
                          value={formIngredients}
                          onChange={(e) => setFormIngredients(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="productStorageInput">Storage Guidance (optional)</label>
                        <input
                          type="text"
                          id="productStorageInput"
                          placeholder="e.g. Keep sealed in cool, dry place"
                          value={formStorage}
                          onChange={(e) => setFormStorage(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-field" style={{ maxWidth: '180px', marginBottom: 0 }}>
                      <label htmlFor="productSortInput">Display Sort Order</label>
                      <input
                        type="number"
                        id="productSortInput"
                        min="0"
                        step="1"
                        value={formSortOrder}
                        onChange={(e) => setFormSortOrder(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="modal-sticky-foot">
                {formError && (
                  <p className="login-error" role="alert" style={{ marginBottom: '10px' }}>
                    {formError}
                  </p>
                )}
                <div className="modal-foot">
                  <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingProduct}>
                    {savingProduct
                      ? 'Saving & Syncing…'
                      : supabaseEnabled
                      ? 'Save & Sync to Supabase'
                      : 'Save Product'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteModalOpen && deletingProduct && (
        <div
          className="modal-overlay open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deleteModalTitle"
          onClick={(e) => e.target === e.currentTarget && setDeleteModalOpen(false)}
        >
          <div className="modal-card modal-compact confirm-card">
            <div className="icon" aria-hidden="true">
              <Trash2 size={24} />
            </div>
            <h2 id="deleteModalTitle">Delete this product?</h2>
            <p>
              Remove <strong>{deletingProduct.name}</strong> and all its pack variants permanently.
            </p>
            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setDeleteModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={handleConfirmDelete}>
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Backup Modal */}
      {importModalOpen && (
        <div
          className="modal-overlay open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="importModalTitle"
          onClick={(e) => e.target === e.currentTarget && setImportModalOpen(false)}
        >
          <div className="modal-card modal-compact">
            <div className="modal-head">
              <h2 id="importModalTitle">Import JSON Backup</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setImportModalOpen(false)}
                aria-label="Close import modal"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="form-field">
              <label htmlFor="importFileInput">Choose backup `.json` file</label>
              <input
                type="file"
                id="importFileInput"
                ref={importFileRef}
                accept=".json,application/json"
                onChange={handleImportFile}
              />
            </div>

            <div className="form-field">
              <label htmlFor="importTextArea">Or paste JSON backup</label>
              <textarea
                id="importTextArea"
                style={{ minHeight: '110px', fontFamily: 'monospace', fontSize: '0.8rem' }}
                placeholder='{"schemaVersion": 4, "categories": [...], "products": [...]}'
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportPreview(null);
                }}
              />
            </div>

            {importPreview && (
              <div className="import-preview-box">
                <strong>Backup validated (schema v{importPreview.schemaVersion}):</strong>
                <ul>
                  <li>
                    {importPreview.summary.productCount} products ({importPreview.summary.activeCount} active)
                  </li>
                  <li>{importPreview.summary.categoryCount} categories</li>
                </ul>
              </div>
            )}

            {importError && (
              <p className="login-error" role="alert">
                {importError}
              </p>
            )}

            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={handlePreviewImport}>
                Validate JSON
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!importPreview}
                onClick={handleApplyImport}
              >
                Import &amp; Sync
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="toast-container" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
