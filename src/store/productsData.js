/* ============================================================
   PRODUCT & CATEGORY DATA STORE
   Supabase PostgreSQL + Storage (when configured) with
   automatic localStorage fallback, multi-photo gallery,
   and multi-pack size/quantity variants support.
   ============================================================ */

import {
  getSupabaseClient,
  isSupabaseConfigured,
  isMissingTableError,
  isPermissionError,
} from '../lib/supabaseClient.js';
import { fileToOptimizedImage } from './imageHelpers.js';

export const PRODUCTS_STORAGE_KEY = 'doodee_products';
export const CATEGORIES_STORAGE_KEY = 'doodee_categories';
export const CATALOG_VERSION_KEY = 'doodee_catalog_version';
export const CATALOG_SEED_VERSION = '2026-12-02-v5.1-imaged';
export const SCHEMA_VERSION = 4;
export const MAX_FEATURED_ACTIVE = 3;
export const MAX_IMAGES_PER_PRODUCT = 6;
export const HING_CATEGORY_IDS = ['tadka', 'premium', 'nukra', 'yellow', 'pouch', 'gold', 'red'];

export const DEFAULT_CATEGORIES = [
  { id: 'tadka', slug: 'tadka', label: 'Doo-Dee TADKA', color: '#C8281E', sortOrder: 1, active: true },
  { id: 'premium', slug: 'premium', label: 'Doo-Dee Premium', color: '#F46B16', sortOrder: 2, active: true },
  { id: 'nukra', slug: 'nukra', label: 'Doo-Dee NUKRA', color: '#D97706', sortOrder: 3, active: true },
  { id: 'yellow', slug: 'yellow', label: 'Doo-Dee YELLOW', color: '#EAB308', sortOrder: 4, active: true },
  { id: 'pouch', slug: 'pouch', label: 'Doo-Dee POUCH', color: '#9E1B14', sortOrder: 5, active: true },
  { id: 'gold', slug: 'gold', label: 'Doo-Dee GOLD', color: '#B45309', sortOrder: 6, active: true },
  { id: 'red', slug: 'red', label: 'Doo-Dee RED', color: '#DC2626', sortOrder: 7, active: true },
  { id: 'dhoop', slug: 'dhoop', label: 'Dhoop', color: '#171311', sortOrder: 8, active: true },
  { id: 'hawan-samagri', slug: 'hawan-samagri', label: 'Hawan Samagri', color: '#B45309', sortOrder: 9, active: true },
  { id: 'camphor-gold', slug: 'camphor-gold', label: 'Camphor Gold', color: '#FFB800', sortOrder: 10, active: true },
  { id: 'roli', slug: 'roli', label: 'Roli', color: '#C8281E', sortOrder: 11, active: true },
  { id: 'sindoor', slug: 'sindoor', label: 'Sindoor', color: '#DC2626', sortOrder: 12, active: true },
  { id: 'kalawa', slug: 'kalawa', label: 'Kalawa', color: '#F46B16', sortOrder: 13, active: true },
  {
    id: 'puja-religious',
    slug: 'puja-religious',
    label: 'Other Puja Items',
    color: '#574B45',
    sortOrder: 14,
    active: true,
  },
];

const SEED_TS = '2026-12-02T00:00:00.000Z';

const G_TADKA = 'linear-gradient(165deg,#F46B16,#C8281E 60%,#171311)';
const G_PREMIUM = 'linear-gradient(165deg,#FFB800,#F46B16 55%,#C8281E)';
const G_NUKRA = 'linear-gradient(165deg,#C8281E,#8B1A12 60%,#171311)';
const G_YELLOW = 'linear-gradient(165deg,#FFD23F,#FFB800 55%,#F46B16)';
const G_POUCH = 'linear-gradient(165deg,#FFB800,#C8281E 60%,#171311)';
const G_GOLD = 'linear-gradient(165deg,#FFD23F,#D97706 55%,#171311)';

function v(id, label, weight, outer, qtyInBox, qtyInCarton, price, sku = '', sortOrder = 1, imageIndex = 0) {
  return {
    id,
    label: label || weight,
    weight,
    outer,
    qtyInBox,
    qtyInCarton,
    price,
    priceMode: price === null || price === undefined ? 'on_request' : 'fixed',
    sku,
    imageIndex,
    sortOrder,
    active: true,
  };
}

export const DEFAULT_PRODUCTS = [
  /* ---- HING RANGE (7 merged product lines covering 25 SKU variants) ---- */
  {
    id: 'hing-tadka',
    name: 'Doo-Dee TADKA',
    slug: 'doodee-tadka',
    category: 'tadka',
    description: 'Traditional aromatic Tadka Heeng in sealed glass jars — available in 5 GM & 10 GM retail box packs.',
    fullDescription: 'Strong, culinary-grade Tadka Heeng sealed fresh for everyday dal, kadhi, and sabzi tempering.',
    badge: 'Tadka Pack',
    tinColor: G_TADKA,
    tinSize: 'small',
    images: ['./products/tadka-heeng-jar.webp', './products/tadka-heeng-banner.webp'],
    imageAlt: 'Doo-Dee Tadka Heeng Jar',
    storageInstructions: 'Keep sealed in a cool, dry place away from moisture and direct sunlight.',
    sortOrder: 1,
    active: true,
    featured: true,
    variants: [
      v('v-tadka-5g', '5 GM', '5 GM', 'BOX', '12 PCS', '10 BOX', 151, 'DD-TADKA-5G', 1),
      v('v-tadka-10g', '10 GM', '10 GM', 'BOX', '6 PCS', '20 BOX', 285, 'DD-TADKA-10G', 2),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'hing-premium',
    name: 'Doo-Dee Premium',
    slug: 'doodee-premium',
    category: 'premium',
    description: 'Signature Premium Compound Heeng across 6 pack weights (2 GM to 100 GM) for homes and commercial kitchens.',
    fullDescription: 'Rich aroma Premium Compound Heeng packed cleanly in jars and retail display trays.',
    badge: 'Popular',
    tinColor: G_PREMIUM,
    tinSize: 'small',
    images: ['./products/premium-heeng-jar.webp'],
    imageAlt: 'Doo-Dee Premium Compound Heeng Jar',
    storageInstructions: 'Keep sealed in a cool, dry place away from moisture and direct sunlight.',
    sortOrder: 2,
    active: true,
    featured: true,
    variants: [
      v('v-prem-2g', '2 GM', '2 GM', 'JAR', '36 PCS', '24 JAR', 25, 'DD-PREM-2G', 1),
      v('v-prem-5g', '5 GM', '5 GM', 'JAR', '36 PCS', '24 JAR', 50, 'DD-PREM-5G', 2),
      v('v-prem-10g', '10 GM', '10 GM', 'JAR', '24 PCS', '24 JAR', 95, 'DD-PREM-10G', 3),
      v('v-prem-20g', '20 GM', '20 GM', 'JAR', '24 JAR', '24 JAR', 161, 'DD-PREM-20G', 4),
      v('v-prem-50g', '50 GM', '50 GM', 'JAR', '15 PCS', '9 JAR', 375, 'DD-PREM-50G', 5),
      v('v-prem-100g', '100 GM', '100 GM', 'TREY', '6 PCS', '48 TREY', 741, 'DD-PREM-100G', 6),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'hing-gold',
    name: 'Doo-Dee GOLD',
    slug: 'doodee-gold',
    category: 'gold',
    description: 'Bestselling Gold Compound Heeng jars & trays — 5 convenient pack sizes from 4 GM to 100 GM.',
    fullDescription: 'Balanced everyday flavour and value across small retail jars and family trays.',
    badge: 'Bestseller',
    tinColor: G_GOLD,
    tinSize: 'large',
    images: ['./products/gold-heeng-jar-white.webp', './products/gold-heeng-jar-orange.webp'],
    imageAlt: 'Doo-Dee Gold Compound Heeng Jar',
    storageInstructions: 'Keep sealed in a cool, dry place away from moisture and direct sunlight.',
    sortOrder: 3,
    active: true,
    featured: true,
    variants: [
      v('v-gold-4g', '4 GM', '4 GM', 'JAR', '30 PCS', '24 JAR', 10, 'DD-GOLD-4G', 1, 0),
      v('v-gold-10g', '10 GM', '10 GM', 'JAR', '30 PCS', '24 JAR', 25, 'DD-GOLD-10G', 2, 0),
      v('v-gold-20g', '20 GM', '20 GM', 'JAR', '20 PCS', '24 JAR', 45, 'DD-GOLD-20G', 3, 1),
      v('v-gold-50g', '50 GM', '50 GM', 'TREY', '15 PCS', '9 JAR', 91, 'DD-GOLD-50G', 4, 1),
      v('v-gold-100g', '100 GM', '100 GM', 'TREY', '6 PCS', '24 TREY', 175, 'DD-GOLD-100G', 5, 1),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'hing-red',
    name: 'Doo-Dee RED',
    slug: 'doodee-red',
    category: 'red',
    description: 'Doo-Dee Red Compound Hing (20 GM Jar) formulated for rich everyday Indian cooking.',
    fullDescription: 'Distinct Red Compound Hing blend sealed in a food-grade jar.',
    badge: 'New Photo',
    tinColor: G_NUKRA,
    tinSize: 'small',
    images: ['./products/red-heeng-jar.webp'],
    imageAlt: 'Doo-Dee Red Compound Hing 20g Jar',
    ingredients: 'Edible Gum, Wheat Flour, Asafoetida (Starch approx 50%) — as printed on label.',
    storageInstructions: 'Keep sealed in a cool, dry place away from moisture and direct sunlight.',
    sortOrder: 4,
    active: true,
    featured: false,
    variants: [
      v('v-red-20g', '20 GM', '20 GM', 'JAR', '20 PCS', '24 JAR', 165, 'DD-RED-20G', 1),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'hing-yellow',
    name: 'Doo-Dee YELLOW',
    slug: 'doodee-yellow',
    category: 'yellow',
    description: 'Doo-Dee Yellow Compound Heeng in yellow-cap jars & trays — 5 GM to 100 GM.',
    fullDescription: 'Consistent golden-hued compounded hing preferred by household kitchens and retailers.',
    badge: '',
    tinColor: G_YELLOW,
    tinSize: 'small',
    images: ['./products/yellow-heeng-jar.webp'],
    imageAlt: 'Doo-Dee Yellow Compound Heeng Jar',
    storageInstructions: 'Keep sealed in a cool, dry place away from moisture and direct sunlight.',
    sortOrder: 5,
    active: true,
    featured: false,
    variants: [
      v('v-ylw-5g', '5 GM', '5 GM', 'JAR', '30 PCS', '24 JAR', 41, 'DD-YLW-5G', 1),
      v('v-ylw-10g', '10 GM', '10 GM', 'JAR', '22 PCS', '24 JAR', 71, 'DD-YLW-10G', 2),
      v('v-ylw-20g', '20 GM', '20 GM', 'JAR', '12 PCS', '24 JAR', 131, 'DD-YLW-20G', 3),
      v('v-ylw-50g', '50 GM', '50 GM', 'JAR', '15 PCS', '9 JAR', 251, 'DD-YLW-50G', 4),
      v('v-ylw-100g', '100 GM', '100 GM', 'TREY', '6 PCS', '24 TREY', 485, 'DD-YLW-100G', 5),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'hing-nukra',
    name: 'Doo-Dee NUKRA',
    slug: 'doodee-nukra',
    category: 'nukra',
    description: 'Doo-Dee NUKRA range across 5 pack weights (5 GM to 100 GM) for retail shelves.',
    fullDescription: 'Available in compact jar and retail tray packs for kirana stores and home pantries.',
    badge: '',
    tinColor: G_NUKRA,
    tinSize: 'small',
    images: [],
    imageAlt: 'Doo-Dee NUKRA Pack',
    storageInstructions: 'Keep sealed in a cool, dry place away from moisture and direct sunlight.',
    sortOrder: 6,
    active: true,
    featured: false,
    variants: [
      v('v-nukra-5g', '5 GM', '5 GM', 'JAR', '30 PCS', '24 JAR', 22, 'DD-NUKRA-5G', 1),
      v('v-nukra-10g', '10 GM', '10 GM', 'JAR', '22 PCS', '24 JAR', 40, 'DD-NUKRA-10G', 2),
      v('v-nukra-20g', '20 GM', '20 GM', 'JAR', '12 PCS', '24 JAR', 75, 'DD-NUKRA-20G', 3),
      v('v-nukra-50g', '50 GM', '50 GM', 'JAR', '15 PCS', '9 JAR', 140, 'DD-NUKRA-50G', 4),
      v('v-nukra-100g', '100 GM', '100 GM', 'TREY', '6 PCS', '24 TREY', 270, 'DD-NUKRA-100G', 5),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'hing-pouch',
    name: 'Doo-Dee POUCH',
    slug: 'doodee-pouch',
    category: 'pouch',
    description: 'Single-use ₹10 Hanger Pouch (5 GM) — 30 PCS per hanger, 60 HANGER per carton.',
    fullDescription: 'Fast-moving ₹10 kirana hanger pouch packed for maximum retail convenience.',
    badge: '₹10 Pouch',
    tinColor: G_POUCH,
    tinSize: 'small',
    images: [],
    imageAlt: 'Doo-Dee POUCH 5 GM Hanger',
    storageInstructions: 'Keep sealed in a cool, dry place away from moisture and direct sunlight.',
    sortOrder: 7,
    active: true,
    featured: false,
    variants: [
      v('v-pouch-5g', '5 GM', '5 GM', 'HANGER', '30 PCS', '60 HANGER', 10, 'DD-POUCH-5G', 1),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },

  /* ---- DHOOP & PUJA RANGE (9 active merged products + 1 hidden draft covering 30 active SKUs) ---- */
  {
    id: 'dhoop-stick',
    name: 'DHOOP STICK (Chandan)',
    slug: 'dhoop-stick-chandan',
    category: 'dhoop',
    description: 'Doo-Dee Bhakti Chandan Premium Dhoop Sticks (100 GM Jar) — timeless sandalwood fragrance for daily puja.',
    fullDescription: 'Clean-burning Chandan dhoop sticks packed in reusable golden-lid jars.',
    badge: 'Chandan',
    tinColor: G_TADKA,
    tinSize: 'small',
    images: ['./products/dhoop-chandan-jar.webp', './products/dhoop-chandan-banner.webp'],
    imageAlt: 'Doo-Dee Bhakti Chandan Premium Dhoop Sticks Jar',
    storageInstructions: 'Keep lid tightly closed in a cool, dry place.',
    sortOrder: 8,
    active: true,
    featured: false,
    variants: [
      v('v-dhoop-stick-100g', '100 GM', '100 GM', 'SHRINK', '20 Pcs', '20 PACK', 100, 'DHOOP-STICK-100G', 1),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'dhoop-cone',
    name: 'DHOOP CONE (Jasmine & Mongra)',
    slug: 'dhoop-cone',
    category: 'dhoop',
    description: 'Doo-Dee Bhakti Premium Dhoop Cones in Jasmine & Mongra fragrances (100 GM Jar with holder).',
    fullDescription: 'Fragrant botanical dhoop cones crafted for serene home prayers and temple aarti.',
    badge: 'Jasmine / Mongra',
    tinColor: G_TADKA,
    tinSize: 'small',
    images: [
      './products/dhoop-jasmine-jar.webp',
      './products/dhoop-mongra-jar.webp',
      './products/dhoop-jasmine-banner.webp',
      './products/dhoop-mongra-banner.webp',
    ],
    imageAlt: 'Doo-Dee Bhakti Jasmine and Mongra Premium Dhoop Cone Jars',
    storageInstructions: 'Keep lid closed after use in a cool, dry place.',
    sortOrder: 9,
    active: true,
    featured: false,
    variants: [
      v('v-dhoop-cone-100g', '100 GM', '100 GM', 'SHRINK', '10 Pcs', '20 PACK', 100, 'DHOOP-CONE-100G', 1),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'dhoop-black',
    name: 'DHOOP BLACK',
    slug: 'dhoop-black',
    category: 'dhoop',
    description: 'Traditional DHOOP BLACK wet/dry sticks in 100 GM & 250 GM family packs.',
    fullDescription: 'Rich natural temple dhoop available in 100 GM and 250 GM bulk packs.',
    badge: '',
    tinColor: G_NUKRA,
    tinSize: 'large',
    images: [],
    imageAlt: 'Doo-Dee DHOOP BLACK Pack',
    storageInstructions: 'Keep sealed in a cool, dry place.',
    sortOrder: 10,
    active: true,
    featured: false,
    variants: [
      v('v-dhoop-blk-100g', '100 GM', '100 GM', 'SHRINK', '5 Pcs', '20 PACK', 61, 'DHOOP-BLK-100G', 1),
      v('v-dhoop-blk-250g', '250 GM', '250 GM', 'SHRINK', '1 Pcs', '40 PACK', 135, 'DHOOP-BLK-250G', 2),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'hawan-samagri',
    name: 'HAWAN SAMAGRI',
    slug: 'hawan-samagri',
    category: 'hawan-samagri',
    description: 'Doo-Dee Bhakti Hawan Samagri — pure herbal & aromatic blend in 50 GM, 100 GM, 200 GM boxes & 400 GM Jar.',
    fullDescription: 'Prepared from aromatic herbs, roots, and sacred woods for auspicious ceremonies and daily havan.',
    badge: 'Box & Jar',
    tinColor: G_GOLD,
    tinSize: 'large',
    images: [
      './products/hawan-samagri-box.webp',
      './products/hawan-samagri-jar.webp',
      './products/hawan-samagri-banner.webp',
    ],
    imageAlt: 'Doo-Dee Bhakti Hawan Samagri Box and Jar',
    storageInstructions: 'Store airtight in a cool, dry place.',
    sortOrder: 11,
    active: true,
    featured: false,
    variants: [
      v('v-hawan-50g', '50 GM Box', '50 GM', 'SHRINK', '20 Pcs', '20 PACK', 25, 'HAWAN-50G', 1, 0),
      v('v-hawan-100g', '100 GM Box', '100 GM', 'SHRINK', '10 Pcs', '20 PACK', 35, 'HAWAN-100G', 2, 0),
      v('v-hawan-200g', '200 GM Box', '200 GM', 'SHRINK', '5 Pcs', '20 PACK', 61, 'HAWAN-200G', 3, 0),
      v('v-hawan-400g', '400 GM Jar', '400 GM (JAR)', 'SHRINK', '1 Pcs', '40 PACK', 135, 'HAWAN-400G-JAR', 4, 1),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'camphor-gold',
    name: 'CAMPHOR GOLD (Kapoor)',
    slug: 'camphor-gold',
    category: 'camphor-gold',
    description: 'Doo-Dee Bhakti Kapoor Gold — pure clean-burning camphor tablets across 2 GM pouch to 100 GM jar.',
    fullDescription: 'Aromatic camphor tablets suitable for daily aarti, puja, and auspicious occasions.',
    badge: 'Pure Camphor',
    tinColor: G_YELLOW,
    tinSize: 'small',
    images: ['./products/kapoor-gold-jar.webp', './products/kapoor-gold-banner.webp'],
    imageAlt: 'Doo-Dee Bhakti Kapoor Gold Camphor Jar',
    storageInstructions: 'Keep lid tightly sealed in a cool place away from heat/flame.',
    sortOrder: 12,
    active: true,
    featured: false,
    variants: [
      v('v-kap-2g', '2 GM Pouch', '2 GM', 'SHRINK', '50 Pcs', '50 PACK', 5, 'KAPOOR-2G', 1),
      v('v-kap-10g', '10 GM', '10 GM', 'SHRINK', '24 Pcs', '36 PACK', 35, 'KAPOOR-10G', 2),
      v('v-kap-20g', '20 GM', '20 GM', 'SHRINK', '12 Pcs', '36 PACK', 55, 'KAPOOR-20G', 3),
      v('v-kap-50g', '50 GM', '50 GM', 'SHRINK', '12 Pcs', '24 PACK', 125, 'KAPOOR-50G', 4),
      v('v-kap-100g', '100 GM', '100 GM', 'SHRINK', '6 Pcs', '24 PACK', 245, 'KAPOOR-100G', 5),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'roli-pure',
    name: 'ROLI PURE',
    slug: 'roli-pure',
    category: 'roli',
    description: 'Doo-Dee Bhakti Pure Roli jars across 5 weights (20 GM to 500 GM) — vibrant crimson kumkum for rituals.',
    fullDescription: 'Fine-milled ceremonial Roli Pure crafted for tilak, festivals, and temple worship.',
    badge: 'Pure Roli',
    tinColor: G_NUKRA,
    tinSize: 'small',
    images: ['./products/roli-pure-jar.webp', './products/roli-pure-banner.webp'],
    imageAlt: 'Doo-Dee Bhakti Pure Roli Jar',
    storageInstructions: 'Keep sealed in a dry place.',
    sortOrder: 13,
    active: true,
    featured: false,
    variants: [
      v('v-rolip-20g', '20 GM', '20 GM', 'SHRINK', '6 Pcs', '36 PACK', 65, 'ROLI-PURE-20G', 1),
      v('v-rolip-50g', '50 GM', '50 GM', 'SHRINK', '12 Pcs', '24 PACK', 105, 'ROLI-PURE-50G', 2),
      v('v-rolip-100g', '100 GM', '100 GM', 'SHRINK', '6 Pcs', '24 PACK', 145, 'ROLI-PURE-100G', 3),
      v('v-rolip-200g', '200 GM', '200 GM', 'SHRINK', '6 Pcs', '12 PACK', 235, 'ROLI-PURE-200G', 4),
      v('v-rolip-500g', '500 GM', '500 GM', 'SHRINK', '1 Pcs', '24 PCS', 505, 'ROLI-PURE-500G', 5),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'roli-special',
    name: 'ROLI SPECIAL',
    slug: 'roli-special',
    category: 'roli',
    description: 'Doo-Dee Bhakti Special Roli (Kumkum) — available from ₹5 Pouch (5 GM) up to 500 GM bulk jar.',
    fullDescription: 'Smooth Special Roli (Kumkum) in pouches and value jars for everyday puja and events.',
    badge: 'Kumkum',
    tinColor: G_PREMIUM,
    tinSize: 'small',
    images: ['./products/roli-special-jar.webp'],
    imageAlt: 'Doo-Dee Bhakti Special Roli Kumkum Jar',
    storageInstructions: 'Keep sealed in a dry place.',
    sortOrder: 14,
    active: true,
    featured: false,
    variants: [
      v('v-rolis-5g', '5 GM Pouch', '5 GM', 'SHRINK', '50 Pcs', '50 PACK', 5, 'ROLI-SPL-5G', 1),
      v('v-rolis-20g', '20 GM', '20 GM', 'SHRINK', '20 Pcs', '36 PACK', 27, 'ROLI-SPL-20G', 2),
      v('v-rolis-50g', '50 GM', '50 GM', 'SHRINK', '20 Pcs', '15 PACK', 45, 'ROLI-SPL-50G', 3),
      v('v-rolis-100g', '100 GM', '100 GM', 'SHRINK', '10 Pcs', '15 PACK', 95, 'ROLI-SPL-100G', 4),
      v('v-rolis-500g', '500 GM', '500 GM', 'SHRINK', '1 Pcs', '30 PACK', 385, 'ROLI-SPL-500G', 5),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'sindoor',
    name: 'SINDOOR',
    slug: 'sindoor',
    category: 'sindoor',
    description: 'Ceremonial Sindoor in ₹5 Pouch (5 GM), 20 GM & 50 GM retail packs.',
    fullDescription: 'Traditional bright vermilion sindoor packed hygienically in pouches and jars.',
    badge: '',
    tinColor: G_NUKRA,
    tinSize: 'small',
    images: [],
    imageAlt: 'Doo-Dee Sindoor Packs',
    storageInstructions: 'Keep sealed in a dry place.',
    sortOrder: 15,
    active: true,
    featured: false,
    variants: [
      v('v-sin-5g', '5 GM Pouch', '5 GM', 'SHRINK', '50 Pcs', '50 PACK', 5, 'SINDOOR-5G', 1),
      v('v-sin-20g', '20 GM', '20 GM', 'SHRINK', '20 Pcs', '36 PACK', 27, 'SINDOOR-20G', 2),
      v('v-sin-50g', '50 GM', '50 GM', 'SHRINK', '20 Pcs', '15 PACK', 45, 'SINDOOR-50G', 3),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'kalawa',
    name: 'KALAWA',
    slug: 'kalawa',
    category: 'kalawa',
    description: 'Sacred Cotton Kalawa (Mouli) — ₹5 & ₹10 Pouches plus 75 MM & 125 MM Cones.',
    fullDescription: 'Soft, vibrant cotton Kalawa threads offered in retail pouches and temple cones.',
    badge: 'Pouch & Cone',
    tinColor: G_POUCH,
    tinSize: 'small',
    images: [],
    imageAlt: 'Doo-Dee Kalawa Pouches and Cones',
    storageInstructions: 'Keep in a cool, dry place.',
    sortOrder: 16,
    active: true,
    featured: false,
    variants: [
      v('v-kal-5', '5/- Pouch', '5/-', 'SHRINK', '72 Pcs', '50 PACK', 5, 'KALAWA-5', 1),
      v('v-kal-10', '10/- Pouch', '10/-', 'SHRINK', '36 Pcs', '50 PACK', 10, 'KALAWA-10', 2),
      v('v-kal-75', '75 MM Cone', '75 MM', 'SHRINK', '12 Pcs', '36 PACK', 27, 'KALAWA-75MM', 3),
      v('v-kal-125', '125 MM Cone', '125 MM', 'SHRINK', '6 Pcs', '15 PACK', 45, 'KALAWA-125MM', 4),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },

  /* ---- Draft Puja Item (no price sheet supplied yet) ---- */
  {
    id: 'puja-chaaval',
    name: 'Chaaval (Akshat)',
    slug: 'chaaval-akshat',
    category: 'puja-religious',
    description: 'Draft entry — add verified pack size, outer, qty in pack, carton qty, and MRP in Admin before publishing.',
    fullDescription: '',
    badge: '',
    tinColor: G_PREMIUM,
    tinSize: 'small',
    images: [],
    imageAlt: 'Chaaval (Akshat)',
    storageInstructions: '',
    sortOrder: 17,
    active: false,
    featured: false,
    variants: [
      v('v-chaaval-req', 'On Request', '', '', '', '', null, 'CHAAVAL-DRAFT', 1),
    ],
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
];

/* ============================================================
   STORAGE DIAGNOSTICS & SEED VERSION MIGRATION
   ============================================================ */
function notifyDataChanged() {
  try {
    window.dispatchEvent(new CustomEvent('doodee:data-updated'));
  } catch {
    // ignore
  }
}

function ensureLatestSeedInitialized() {
  try {
    const ver = localStorage.getItem(CATALOG_VERSION_KEY);
    if (ver !== CATALOG_SEED_VERSION) {
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(DEFAULT_PRODUCTS));
      localStorage.setItem(CATALOG_VERSION_KEY, CATALOG_SEED_VERSION);
    }
  } catch {
    // ignore storage errors here
  }
}

export function flagStorageProblem(err) {
  window.__doodeeStorageError = err ? err.message || String(err) : 'Unknown storage error';
}

export function getLastStorageError() {
  return window.__doodeeStorageError || '';
}

export function isStorageAvailable() {
  try {
    const testKey = '__doodee_storage_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    window.__doodeeStorageError = '';
    return true;
  } catch (err) {
    flagStorageProblem(err);
    return false;
  }
}

/* ============================================================
   NORMALIZATION, VARIANTS & SLUG HELPERS
   ============================================================ */
export function slugifyText(text) {
  const base = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'item';
}

export function normalizeImagesList(imagesInput, fallbackImageUrl = '') {
  const list = Array.isArray(imagesInput)
    ? imagesInput.map((u) => String(u || '').trim()).filter(Boolean)
    : [];
  const legacy = String(fallbackImageUrl || '').trim();
  if (list.length === 0 && legacy) list.push(legacy);
  const seen = new Set();
  const deduped = [];
  for (const url of list) {
    if (!seen.has(url)) {
      seen.add(url);
      deduped.push(url);
    }
    if (deduped.length >= MAX_IMAGES_PER_PRODUCT) break;
  }
  return deduped;
}

export function normalizeVariant(raw, idx = 0) {
  const priceMode =
    raw.priceMode === 'on_request' || raw.price === null || raw.price === undefined || raw.price === ''
      ? 'on_request'
      : 'fixed';
  const numPrice = priceMode === 'on_request' ? null : Number(raw.price);
  const validPrice = numPrice !== null && !Number.isNaN(numPrice) && numPrice >= 0 ? numPrice : null;
  const weight = String(raw.weight || raw.label || '').trim();
  const label = String(raw.label || weight || 'Standard Pack').trim();

  return {
    id: String(raw.id || `var_${idx + 1}_${slugifyText(label)}`),
    label,
    weight,
    outer: String(raw.outer || raw.outer_type || '').trim(),
    qtyInBox: String(raw.qtyInBox ?? raw.qty_in_box ?? '').trim(),
    qtyInCarton: String(raw.qtyInCarton ?? raw.qty_in_carton ?? '').trim(),
    price: validPrice,
    priceMode: validPrice !== null ? priceMode : 'on_request',
    sku: String(raw.sku || '').trim(),
    imageIndex: Number.isFinite(Number(raw.imageIndex)) ? Math.max(0, Number(raw.imageIndex)) : 0,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : idx + 1,
    active: raw.active !== false,
  };
}

export function normalizeVariantsList(variantsInput, fallback = {}) {
  if (Array.isArray(variantsInput) && variantsInput.length > 0) {
    return variantsInput
      .map((item, idx) => normalizeVariant(item, idx))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }
  return [
    normalizeVariant(
      {
        id: 'var_default',
        label: fallback.weight || (fallback.priceMode === 'on_request' ? 'On Request' : 'Standard Pack'),
        weight: fallback.weight || '',
        outer: fallback.outer || '',
        qtyInBox: fallback.qtyInBox || '',
        qtyInCarton: fallback.qtyInCarton || '',
        price: fallback.price,
        priceMode: fallback.priceMode,
        sku: fallback.sku || '',
        imageIndex: 0,
        sortOrder: 1,
        active: true,
      },
      0
    ),
  ];
}

function normalizeProduct(p, index = 0) {
  const images = normalizeImagesList(p.images, p.imageUrl);
  const variants = normalizeVariantsList(p.variants, p);
  const defaultVar = variants.find((item) => item.active !== false) || variants[0];

  return {
    id: String(p.id || `p${Date.now()}_${index}`),
    name: String(p.name || '').trim(),
    slug: p.slug ? slugifyText(p.slug) : slugifyText(`${p.name}-${defaultVar.weight || ''}`),
    category: String(p.category || 'tadka'),
    description: String(p.description || ''),
    fullDescription: String(p.fullDescription || ''),
    weight: defaultVar.weight,
    outer: defaultVar.outer,
    qtyInBox: defaultVar.qtyInBox,
    qtyInCarton: defaultVar.qtyInCarton,
    price: defaultVar.price,
    priceMode: defaultVar.priceMode,
    variants,
    badge: String(p.badge || ''),
    tinColor: p.tinColor || G_PREMIUM,
    tinSize: p.tinSize === 'large' ? 'large' : 'small',
    images,
    imageUrl: images[0] || '',
    imageAlt: String(p.imageAlt || p.name || '').trim(),
    ingredients: String(p.ingredients || ''),
    storageInstructions: String(p.storageInstructions || ''),
    sku: defaultVar.sku || String(p.sku || ''),
    sortOrder: Number.isFinite(Number(p.sortOrder)) ? Number(p.sortOrder) : index + 1,
    active: p.active !== false,
    featured: p.featured === true,
    createdAt: p.createdAt || SEED_TS,
    updatedAt: p.updatedAt || SEED_TS,
  };
}

function normalizeCategory(c, index = 0) {
  const slug = slugifyText(c.slug || c.id || c.label);
  return {
    id: String(c.id || slug),
    slug,
    label: String(c.label || '').trim(),
    color: c.color || '#C8281E',
    sortOrder: Number.isFinite(Number(c.sortOrder)) ? Number(c.sortOrder) : index + 1,
    active: c.active !== false,
  };
}

/* ============================================================
   SUPABASE ROW MAPPERS
   ============================================================ */
function rowToProduct(row, idx) {
  return normalizeProduct(
    {
      id: row.id,
      name: row.name,
      slug: row.slug,
      category: row.category,
      description: row.description,
      fullDescription: row.full_description,
      weight: row.weight,
      outer: row.outer_type,
      qtyInBox: row.qty_in_box,
      qtyInCarton: row.qty_in_carton,
      price: row.price,
      priceMode: row.price_mode,
      variants: Array.isArray(row.variants) ? row.variants : [],
      badge: row.badge,
      tinColor: row.tin_color,
      tinSize: row.tin_size,
      imageUrl: row.image_url,
      images: Array.isArray(row.images) ? row.images : [],
      imageAlt: row.image_alt,
      ingredients: row.ingredients,
      storageInstructions: row.storage_instructions,
      sku: row.sku,
      sortOrder: row.sort_order,
      active: row.active,
      featured: row.featured,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
    idx
  );
}

function productToRow(p) {
  const norm = normalizeProduct(p);
  return {
    id: norm.id,
    name: norm.name,
    slug: norm.slug,
    category: norm.category,
    description: norm.description || '',
    full_description: norm.fullDescription || '',
    weight: norm.weight || '',
    outer_type: norm.outer || '',
    qty_in_box: norm.qtyInBox || '',
    qty_in_carton: norm.qtyInCarton || '',
    price: norm.priceMode === 'on_request' ? null : norm.price,
    price_mode: norm.priceMode || 'fixed',
    variants: norm.variants,
    badge: norm.badge || '',
    tin_color: norm.tinColor || G_PREMIUM,
    tin_size: norm.tinSize || 'small',
    image_url: norm.imageUrl || '',
    images: norm.images,
    image_alt: norm.imageAlt || norm.name,
    ingredients: norm.ingredients || '',
    storage_instructions: norm.storageInstructions || '',
    sku: norm.sku || '',
    sort_order: Number(norm.sortOrder) || 1,
    active: norm.active !== false,
    featured: norm.featured === true,
    created_at: norm.createdAt || new Date().toISOString(),
    updated_at: norm.updatedAt || new Date().toISOString(),
  };
}

function rowToCategory(row, idx) {
  return normalizeCategory(
    {
      id: row.id,
      slug: row.slug,
      label: row.label,
      color: row.color,
      sortOrder: row.sort_order,
      active: row.active,
    },
    idx
  );
}

function categoryToRow(c) {
  return {
    id: c.id,
    slug: c.slug,
    label: c.label,
    color: c.color || '#C8281E',
    sort_order: Number(c.sortOrder) || 1,
    active: c.active !== false,
    updated_at: new Date().toISOString(),
  };
}

/* ============================================================
   LOCAL READ / WRITE HELPERS
   ============================================================ */
export function getProducts() {
  ensureLatestSeedInitialized();
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(DEFAULT_PRODUCTS));
      return JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)).map((p, i) => normalizeProduct(p, i));
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(DEFAULT_PRODUCTS));
      return JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)).map((p, i) => normalizeProduct(p, i));
    }
    return parsed.map((item, idx) => normalizeProduct(item, idx)).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    flagStorageProblem(err);
    return JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)).map((p, i) => normalizeProduct(p, i));
  }
}

export function saveProducts(products) {
  try {
    const clean = products.map((p, i) => normalizeProduct(p, i));
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(clean));
    localStorage.setItem(CATALOG_VERSION_KEY, CATALOG_SEED_VERSION);
    window.__doodeeStorageError = '';
    return { ok: true };
  } catch (err) {
    flagStorageProblem(err);
    const isQuota =
      err &&
      (err.name === 'QuotaExceededError' ||
        err.code === 22 ||
        String(err.message).toLowerCase().includes('quota'));
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage quota exceeded from images. Remove some photos or connect Supabase Storage.'
        : 'Could not save products to browser storage.',
    };
  }
}

export function getCategories() {
  ensureLatestSeedInitialized();
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      return JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      return JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    }
    return parsed.map((c, idx) => normalizeCategory(c, idx)).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    flagStorageProblem(err);
    return JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
  }
}

export function saveCategories(categories) {
  try {
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    localStorage.setItem(CATALOG_VERSION_KEY, CATALOG_SEED_VERSION);
    window.__doodeeStorageError = '';
    return { ok: true };
  } catch (err) {
    flagStorageProblem(err);
    return { ok: false, error: 'Could not save categories to browser storage.' };
  }
}

export function getCategoryById(id) {
  return getCategories().find((c) => c.id === id);
}

/* ============================================================
   CLOUD SYNC (SUPABASE)
   ============================================================ */
export function isLegacyUnmergedCloudCatalog(prodRows = []) {
  if (!Array.isArray(prodRows) || prodRows.length === 0) return false;
  const hasLegacyIds = prodRows.some((r) => /^(hing|dhoop|puja)-[0-9]+$/.test(String(r.id || '')));
  if (!hasLegacyIds) return false;
  const anyModernized = prodRows.some(
    (r) =>
      (Array.isArray(r.variants) && r.variants.length > 0) ||
      (Array.isArray(r.images) && r.images.length > 0) ||
      Boolean(r.image_url)
  );
  return !anyModernized;
}

export async function fetchCatalogFromCloud() {
  if (!isSupabaseConfigured()) {
    return { source: 'local', categories: getCategories(), products: getProducts() };
  }
  const supabase = getSupabaseClient();
  try {
    const [{ data: catRows, error: catErr }, { data: prodRows, error: prodErr }] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('products').select('*').order('sort_order', { ascending: true }),
    ]);
    if (catErr) throw catErr;
    if (prodErr) throw prodErr;

    if (isLegacyUnmergedCloudCatalog(prodRows)) {
      notifyDataChanged();
      return {
        source: 'supabase',
        needsCloudMigration: true,
        legacyRowCount: prodRows.length,
        categories: getCategories(),
        products: getProducts(),
      };
    }

    const categories =
      Array.isArray(catRows) && catRows.length > 0
        ? catRows.map((r, i) => rowToCategory(r, i))
        : getCategories();
    const products =
      Array.isArray(prodRows) && prodRows.length > 0
        ? prodRows.map((r, i) => rowToProduct(r, i))
        : getProducts();

    if (Array.isArray(catRows) && catRows.length > 0) saveCategories(categories);
    if (Array.isArray(prodRows) && prodRows.length > 0) saveProducts(products);
    notifyDataChanged();

    return {
      source: 'supabase',
      categories,
      products,
      cloudEmpty: (!catRows || catRows.length === 0) && (!prodRows || prodRows.length === 0),
    };
  } catch (err) {
    return {
      source: 'local-fallback',
      missingTable: isMissingTableError(err),
      permissionDenied: isPermissionError(err),
      error: err.message || 'Could not reach Supabase; showing local data.',
      categories: getCategories(),
      products: getProducts(),
    };
  }
}

export const LEGACY_UNMERGED_PRODUCT_IDS = [
  ...Array.from({ length: 24 }, (_, i) => `hing-${i + 1}`),
  ...Array.from({ length: 4 }, (_, i) => `dhoop-${i + 1}`),
  ...Array.from({ length: 26 }, (_, i) => `puja-${i + 1}`),
];

export async function syncLocalCatalogToSupabase() {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured.' };
  }
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    return {
      error:
        'No active Supabase Auth session. Log out and sign in with your Supabase admin email & password, or run supabase/seed.sql directly in SQL Editor.',
    };
  }
  const categories = getCategories();
  const products = getProducts();

  const { error: catErr } = await supabase
    .from('categories')
    .upsert(categories.map(categoryToRow), { onConflict: 'id' });
  if (catErr) return { error: `Category sync failed: ${catErr.message}` };

  // Check if variants column exists cleanly before writing
  const { error: varCheckErr } = await supabase.from('products').select('id,variants').limit(1);
  if (varCheckErr && String(varCheckErr.code || '') === '42703') {
    return {
      missingVariantsColumn: true,
      error:
        'Supabase table "products" is missing the new "variants" column. Run updated supabase/schema.sql in SQL Editor first.',
    };
  }

  // Remove legacy unmerged v4 seed rows if present so storefront doesn't show duplicates
  await supabase.from('products').delete().in('id', LEGACY_UNMERGED_PRODUCT_IDS);

  const { error: prodErr } = await supabase
    .from('products')
    .upsert(products.map(productToRow), { onConflict: 'id' });
  if (prodErr) return { error: `Product sync failed: ${prodErr.message}` };

  return { ok: true, categoryCount: categories.length, productCount: products.length };
}

export async function uploadProductImage(file, slugHint = 'product') {
  const optimized = await fileToOptimizedImage(file);
  let cloudWarning = '';
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase && optimized.blob) {
      const safeName = slugifyText(slugHint);
      const filePath = `${safeName}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
      const { error: uploadErr } = await supabase.storage
        .from('product-images')
        .upload(filePath, optimized.blob, { contentType: 'image/jpeg', upsert: false });
      if (!uploadErr) {
        const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
        if (data?.publicUrl) {
          return { url: data.publicUrl, sizeKB: optimized.sizeKB, storage: 'supabase' };
        }
      } else {
        cloudWarning = uploadErr.message || 'Supabase Storage upload blocked';
      }
    }
  }
  return {
    url: optimized.dataUrl,
    sizeKB: optimized.sizeKB,
    storage: 'local',
    ...(cloudWarning ? { cloudWarning } : {}),
  };
}

/* ============================================================
   PRODUCT VALIDATION & CRUD
   ============================================================ */
export function validateProductInput(productData, editingId = null) {
  const name = String(productData.name || '').trim();
  if (!name) return { error: "Product name can't be empty." };

  const variants = normalizeVariantsList(productData.variants, productData);
  for (let i = 0; i < variants.length; i++) {
    const item = variants[i];
    if (!item.label && !item.weight) {
      return { error: `Pack option #${i + 1} needs a size or weight label (e.g. 50 GM).` };
    }
    if (item.priceMode === 'fixed' && (item.price === null || item.price < 0)) {
      return { error: `Pack option "${item.label || item.weight}" must have a valid non-negative M.R.P. or be "On Request".` };
    }
  }

  const defaultVar = variants.find((item) => item.active !== false) || variants[0];
  const slug = slugifyText(productData.slug || name);
  const products = getProducts();

  if (products.some((p) => p.id !== editingId && p.name.toLowerCase() === name.toLowerCase())) {
    return { error: `A product named "${name}" already exists. Edit it to add more pack sizes.` };
  }

  if (products.some((p) => p.slug.toLowerCase() === slug.toLowerCase() && p.id !== editingId)) {
    return { error: `The URL slug "${slug}" is already used by another product.` };
  }

  const willBeActive = productData.active !== false;
  const willBeFeatured = productData.featured === true;
  if (willBeActive && willBeFeatured) {
    const otherActiveFeaturedCount = products.filter(
      (p) => p.id !== editingId && p.active !== false && p.featured === true
    ).length;
    if (otherActiveFeaturedCount >= MAX_FEATURED_ACTIVE) {
      return {
        error: `Only ${MAX_FEATURED_ACTIVE} active products can be featured on the homepage at once. Unfeature another product first.`,
      };
    }
  }

  const images = normalizeImagesList(productData.images, productData.imageUrl);

  return {
    ok: true,
    normalized: {
      ...productData,
      name,
      slug,
      variants,
      weight: defaultVar.weight,
      outer: defaultVar.outer,
      qtyInBox: defaultVar.qtyInBox,
      qtyInCarton: defaultVar.qtyInCarton,
      price: defaultVar.price,
      priceMode: defaultVar.priceMode,
      sku: defaultVar.sku || String(productData.sku || ''),
      images,
      imageUrl: images[0] || '',
    },
  };
}

export function addProduct(productData) {
  const check = validateProductInput(productData, null);
  if (check.error) return { error: check.error };

  const products = getProducts();
  const now = new Date().toISOString();
  const nextSort = products.length > 0 ? Math.max(...products.map((p) => p.sortOrder || 0)) + 1 : 1;

  const newProduct = normalizeProduct(
    {
      ...check.normalized,
      id: 'p' + Date.now(),
      sortOrder:
        productData.sortOrder !== undefined && productData.sortOrder !== ''
          ? Number(productData.sortOrder)
          : nextSort,
      createdAt: now,
      updatedAt: now,
    },
    products.length
  );

  const saved = saveProducts([...products, newProduct]);
  if (!saved.ok) return { error: saved.error };
  notifyDataChanged();
  return { ok: true, product: newProduct };
}

async function ensureCategoryInSupabase(supabase, categoryId) {
  const cat = getCategoryById(categoryId);
  if (!cat) return null;
  const { error } = await supabase
    .from('categories')
    .upsert(categoryToRow(cat), { onConflict: 'id' });
  return error || null;
}

export async function addProductAsync(productData) {
  const res = addProduct(productData);
  if (res.error) return res;
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const catErr = await ensureCategoryInSupabase(supabase, res.product.category);
    if (catErr) return { ok: true, product: res.product, cloudWarning: catErr.message };
    const { error } = await supabase.from('products').upsert(productToRow(res.product), { onConflict: 'id' });
    if (error) return { ok: true, product: res.product, cloudWarning: error.message };
    return { ...res, syncedToCloud: true };
  }
  return res;
}

export function updateProduct(id, updatedFields) {
  const check = validateProductInput(updatedFields, id);
  if (check.error) return { error: check.error };

  const products = getProducts();
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) return { error: 'That product no longer exists.' };

  const updated = normalizeProduct(
    {
      ...products[index],
      ...check.normalized,
      id,
      updatedAt: new Date().toISOString(),
    },
    index
  );

  const nextList = [...products];
  nextList[index] = updated;
  const saved = saveProducts(nextList);
  if (!saved.ok) return { error: saved.error };
  notifyDataChanged();
  return { ok: true, product: updated };
}

export async function updateProductAsync(id, updatedFields) {
  const res = updateProduct(id, updatedFields);
  if (res.error) return res;
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const catErr = await ensureCategoryInSupabase(supabase, res.product.category);
    if (catErr) return { ok: true, product: res.product, cloudWarning: catErr.message };
    const { error } = await supabase.from('products').upsert(productToRow(res.product), { onConflict: 'id' });
    if (error) return { ok: true, product: res.product, cloudWarning: error.message };
    return { ...res, syncedToCloud: true };
  }
  return res;
}

export function deleteProduct(id) {
  const products = getProducts();
  const filtered = products.filter((p) => p.id !== id);
  const saved = saveProducts(filtered);
  if (!saved.ok) return { error: saved.error };
  notifyDataChanged();
  return { ok: true };
}

function extractBucketObjectPaths(images = []) {
  const marker = '/storage/v1/object/public/product-images/';
  return (Array.isArray(images) ? images : [])
    .map((u) => {
      const idx = String(u || '').indexOf(marker);
      return idx >= 0 ? decodeURIComponent(String(u).slice(idx + marker.length).split('?')[0]) : '';
    })
    .filter(Boolean);
}

export async function deleteProductAsync(id) {
  const targetProduct = getProducts().find((p) => p.id === id);
  const res = deleteProduct(id);
  if (res.error) return res;
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) return { ok: true, cloudWarning: error.message };

    const bucketPaths = extractBucketObjectPaths(targetProduct?.images);
    if (bucketPaths.length > 0) {
      try {
        await supabase.storage.from('product-images').remove(bucketPaths);
      } catch {
        // best-effort storage cleanup
      }
    }
  }
  return res;
}

export function resetProductsToDefault() {
  const res = saveProducts(JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)));
  if (res.ok) notifyDataChanged();
  return res;
}

export async function resetProductsAndSyncAsync() {
  const res = resetProductsToDefault();
  if (!res.ok) return res;
  if (isSupabaseConfigured()) {
    const syncRes = await syncLocalCatalogToSupabase();
    if (syncRes.error) return { ok: true, cloudWarning: syncRes.error };
  }
  return res;
}

/* ============================================================
   CATEGORY CRUD
   ============================================================ */
export function slugifyCategoryLabel(label, excludeId = null) {
  const base = slugifyText(label);
  const existing = getCategories().filter((c) => c.id !== excludeId);
  const existingIds = existing.map((c) => c.id);
  const existingSlugs = existing.map((c) => c.slug);

  let candidate = base;
  let suffix = 2;
  while (existingIds.includes(candidate) || existingSlugs.includes(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix++;
  }
  return candidate;
}

export function addCategory(label, color, customSlug = '', sortOrder = '') {
  const trimmedLabel = (label || '').trim();
  if (trimmedLabel === '') return { error: "Category name can't be empty." };

  const categories = getCategories();
  if (categories.some((c) => c.label.toLowerCase() === trimmedLabel.toLowerCase())) {
    return { error: `A category named "${trimmedLabel}" already exists.` };
  }

  const slug = customSlug.trim() ? slugifyText(customSlug) : slugifyCategoryLabel(trimmedLabel);
  if (categories.some((c) => c.slug === slug || c.id === slug)) {
    return { error: `The slug "${slug}" is already in use.` };
  }

  const nextSort =
    sortOrder !== '' && Number.isFinite(Number(sortOrder))
      ? Number(sortOrder)
      : categories.length > 0
      ? Math.max(...categories.map((c) => c.sortOrder || 0)) + 1
      : 1;

  const newCategory = {
    id: slug,
    slug,
    label: trimmedLabel,
    color: color || '#C8281E',
    sortOrder: nextSort,
    active: true,
  };

  const saved = saveCategories([...categories, newCategory]);
  if (!saved.ok) return { error: saved.error };
  notifyDataChanged();
  return newCategory;
}

export async function addCategoryAsync(label, color, customSlug = '', sortOrder = '') {
  const res = addCategory(label, color, customSlug, sortOrder);
  if (res.error) return res;
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('categories').upsert(categoryToRow(res), { onConflict: 'id' });
    if (error) return { ...res, cloudWarning: error.message };
  }
  return res;
}

export function updateCategory(id, updatedFields) {
  const categories = getCategories();
  const index = categories.findIndex((c) => c.id === id);
  if (index === -1) return { error: 'That category no longer exists.' };

  const nextFields = { ...updatedFields };
  if (nextFields.label !== undefined) {
    const trimmedLabel = nextFields.label.trim();
    if (trimmedLabel === '') return { error: "Category name can't be empty." };
    if (categories.some((c) => c.id !== id && c.label.toLowerCase() === trimmedLabel.toLowerCase())) {
      return { error: `A category named "${trimmedLabel}" already exists.` };
    }
    nextFields.label = trimmedLabel;
  }

  if (nextFields.slug !== undefined) {
    const cleanSlug = slugifyText(nextFields.slug);
    if (categories.some((c) => c.id !== id && c.slug === cleanSlug)) {
      return { error: `The slug "${cleanSlug}" is already used by another category.` };
    }
    nextFields.slug = cleanSlug;
  }

  if (nextFields.sortOrder !== undefined && nextFields.sortOrder !== '') {
    nextFields.sortOrder = Number(nextFields.sortOrder);
  }

  const nextList = [...categories];
  nextList[index] = normalizeCategory({ ...categories[index], ...nextFields }, index);
  const saved = saveCategories(nextList);
  if (!saved.ok) return { error: saved.error };
  notifyDataChanged();
  return nextList[index];
}

export async function updateCategoryAsync(id, updatedFields) {
  const res = updateCategory(id, updatedFields);
  if (res.error) return res;
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('categories').upsert(categoryToRow(res), { onConflict: 'id' });
    if (error) return { ...res, cloudWarning: error.message };
  }
  return res;
}

export function countProductsInCategory(categoryId) {
  return getProducts().filter((p) => p.category === categoryId).length;
}

export function deleteCategory(id, reassignToId) {
  const categories = getCategories();
  if (categories.length <= 1) {
    return { error: 'You need at least one category — add another before deleting this one.' };
  }

  const inUseCount = countProductsInCategory(id);
  if (inUseCount > 0) {
    if (!reassignToId || reassignToId === id) {
      return {
        error: `${inUseCount} product(s) still use this category. Reassign them first.`,
        inUseCount,
      };
    }
    const products = getProducts();
    const reassignedProducts = products.map((p) =>
      p.category === id ? { ...p, category: reassignToId, updatedAt: new Date().toISOString() } : p
    );
    const savedProds = saveProducts(reassignedProducts);
    if (!savedProds.ok) return { error: savedProds.error };
  }

  const filtered = categories.filter((c) => c.id !== id);
  const savedCats = saveCategories(filtered);
  if (!savedCats.ok) return { error: savedCats.error };
  notifyDataChanged();
  return { success: true, reassigned: inUseCount };
}

export async function deleteCategoryAsync(id, reassignToId) {
  const inUseCount = countProductsInCategory(id);
  const res = deleteCategory(id, reassignToId);
  if (res.error) return res;
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (inUseCount > 0 && reassignToId) {
      const { error: upErr } = await supabase
        .from('products')
        .update({ category: reassignToId, updated_at: new Date().toISOString() })
        .eq('category', id);
      if (upErr) return { ...res, cloudWarning: upErr.message };
    }
    const { error: delErr } = await supabase.from('categories').delete().eq('id', id);
    if (delErr) return { ...res, cloudWarning: delErr.message };
  }
  return res;
}

export function resetCategoriesToDefault() {
  const res = saveCategories(JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)));
  if (res.ok) notifyDataChanged();
  return res;
}

export async function resetCategoriesAndSyncAsync() {
  const res = resetCategoriesToDefault();
  if (!res.ok) return res;
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const categories = getCategories();
    const { error } = await supabase
      .from('categories')
      .upsert(categories.map(categoryToRow), { onConflict: 'id' });
    if (error) return { ok: true, cloudWarning: error.message };
  }
  return res;
}

/* ============================================================
   EXPORT / IMPORT
   ============================================================ */
export function exportProductsAsJSON() {
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      categories: getCategories(),
      products: getProducts(),
    },
    null,
    2
  );
}

export function parseAndValidateImportJSON(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return {
      valid: false,
      error: "That doesn't look like valid JSON. Check the syntax and try again.",
    };
  }

  let rawProducts = null;
  let rawCategories = null;
  let version = 1;

  if (Array.isArray(parsed)) {
    rawProducts = parsed;
    version = 1;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products)) {
    rawProducts = parsed.products;
    rawCategories = Array.isArray(parsed.categories) ? parsed.categories : null;
    version = parsed.schemaVersion || 2;
  } else {
    return {
      valid: false,
      error: 'Expected a DooDee backup object ({ products, categories }) or a product array.',
    };
  }

  const invalidProduct = rawProducts.find(
    (p) => !p || typeof p !== 'object' || typeof p.name !== 'string' || p.name.trim() === ''
  );
  if (invalidProduct !== undefined) {
    return { valid: false, error: 'One or more products are missing a valid name.' };
  }

  const negativePrice = rawProducts.find(
    (p) => p.price !== null && p.price !== undefined && p.price !== '' && Number(p.price) < 0
  );
  if (negativePrice) {
    return {
      valid: false,
      error: `Product "${negativePrice.name}" has a negative MRP, which is invalid.`,
    };
  }

  const normalizedProducts = rawProducts.map((p, idx) => normalizeProduct(p, idx));
  let normalizedCategories = null;
  if (rawCategories) {
    if (rawCategories.length === 0) return { valid: false, error: 'Imported category list cannot be empty.' };
    if (rawCategories.some((c) => !c || typeof c !== 'object' || typeof c.label !== 'string' || c.label.trim() === '')) {
      return { valid: false, error: 'One or more categories are missing a valid label.' };
    }
    normalizedCategories = rawCategories.map((c, idx) => normalizeCategory(c, idx));
  }

  const activeFeatured = normalizedProducts.filter((p) => p.active && p.featured);
  const warnings = [];
  if (!normalizedCategories) {
    warnings.push('This is a v1 product-only backup; your current categories will be kept.');
  }
  if (activeFeatured.length > MAX_FEATURED_ACTIVE) {
    warnings.push(
      `Backup contains ${activeFeatured.length} featured active products; the storefront displays up to ${MAX_FEATURED_ACTIVE}.`
    );
  }

  return {
    valid: true,
    schemaVersion: version,
    data: { products: normalizedProducts, categories: normalizedCategories },
    summary: {
      productCount: normalizedProducts.length,
      activeCount: normalizedProducts.filter((p) => p.active).length,
      hiddenCount: normalizedProducts.filter((p) => !p.active).length,
      categoryCount: normalizedCategories ? normalizedCategories.length : getCategories().length,
    },
    warnings,
  };
}

export function applyImportedCatalog(validatedData) {
  if (!validatedData || !Array.isArray(validatedData.products)) {
    return { success: false, error: 'Invalid validated payload.' };
  }
  const prevProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
  const prevCategories = localStorage.getItem(CATEGORIES_STORAGE_KEY);

  const prodRes = saveProducts(validatedData.products);
  if (!prodRes.ok) return { success: false, error: prodRes.error };

  if (validatedData.categories) {
    const catRes = saveCategories(validatedData.categories);
    if (!catRes.ok) {
      if (prevProducts !== null) localStorage.setItem(PRODUCTS_STORAGE_KEY, prevProducts);
      if (prevCategories !== null) localStorage.setItem(CATEGORIES_STORAGE_KEY, prevCategories);
      return { success: false, error: catRes.error };
    }
  }
  notifyDataChanged();
  return { success: true, count: validatedData.products.length };
}

export function importProductsFromJSON(jsonString) {
  const check = parseAndValidateImportJSON(jsonString);
  if (!check.valid) return { success: false, error: check.error };
  return applyImportedCatalog(check.data);
}

export async function applyImportedCatalogAndSyncAsync(validatedData) {
  const res = applyImportedCatalog(validatedData);
  if (!res.success) return res;
  if (isSupabaseConfigured()) {
    const syncRes = await syncLocalCatalogToSupabase();
    if (syncRes.error) {
      return { ...res, cloudWarning: syncRes.error };
    }
  }
  return res;
}
