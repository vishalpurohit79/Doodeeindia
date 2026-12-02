/* ============================================================
   CENTRAL SITE CONFIGURATION & WHATSAPP HELPERS
   Reads dynamic values from siteSettingsData when customized
   in Supabase/Admin, falling back cleanly to DEFAULT_SITE_CONFIG.
   ============================================================ */

import {
  DEFAULT_SITE_CONFIG,
  TIN_COLOR_OPTIONS,
  formatPriceDisplay,
} from './siteDefaults.js';
import { getSiteSettings } from '../store/siteSettingsData.js';

export const SITE_CONFIG = DEFAULT_SITE_CONFIG;
export { TIN_COLOR_OPTIONS, formatPriceDisplay };

export function getLiveSiteConfig() {
  return getSiteSettings();
}

export function buildWhatsappUrl(message, numberOverride = '') {
  const live = getSiteSettings();
  const number =
    String(numberOverride || live.contact.whatsappNumber || DEFAULT_SITE_CONFIG.contact.whatsappNumber).replace(
      /\D/g,
      ''
    ) || DEFAULT_SITE_CONFIG.contact.whatsappNumber;
  const text = message || live.whatsappDefaultMessage || DEFAULT_SITE_CONFIG.whatsappDefaultMessage;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function buildProductEnquiryMessage(product, options = {}) {
  const priceText = formatPriceDisplay(product.price, product.priceMode);
  const packText = product.weight || 'Standard pack (to confirm)';
  const outerText = product.outer ? `Outer: ${product.outer}` : '';
  const boxText = product.qtyInBox ? `Qty in Box: ${product.qtyInBox}` : '';
  const cartonText = product.qtyInCarton ? `Qty in Carton: ${product.qtyInCarton}` : '';
  const isBulk = options.isBulk || product.priceMode === 'on_request' || product.price === null;

  const packDetails = [outerText, boxText, cartonText].filter(Boolean).join(' | ');

  if (isBulk) {
    const qtyLine = options.quantity ? `Quantity required: ${options.quantity}` : 'Quantity required: To be discussed';
    const pinLine = options.pincode ? `Delivery pincode: ${options.pincode}` : 'Delivery pincode: To be shared';
    return [
      "Namaste DooDee India, I'm interested in a bulk quote for:",
      `Product: ${product.name}`,
      `Weight: ${packText}`,
      packDetails,
      `M.R.P.: ${priceText}`,
      qtyLine,
      pinLine,
      'Please share pricing and sample availability.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    "Namaste DooDee India, I'm interested in:",
    `Product: ${product.name}`,
    `Weight: ${packText}`,
    packDetails,
    `M.R.P.: ${priceText}`,
    options.quantity ? `Quantity required: ${options.quantity}` : '',
    options.pincode ? `Delivery pincode: ${options.pincode}` : '',
    'Please share availability and delivery details for my pincode.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildBulkSampleMessage(details = '') {
  const extra = details ? `\nRequirement details: ${details}` : '';
  return `Namaste DooDee India, I'm interested in a bulk order / sample enquiry for our kitchen, restaurant, temple, or retail store.${extra}\nPlease share wholesale pricing, box/carton options, and sample availability.`;
}

export function buildContactEnquiryMessage({ name, phone, enquiryType, message, pincode = '', productName = '', quantity = '' }) {
  return [
    'Namaste DooDee India,',
    `Name: ${name}`,
    `Phone: ${phone || 'Not provided'}`,
    `Enquiry type: ${enquiryType || 'General'}`,
    productName ? `Product: ${productName}` : '',
    quantity ? `Quantity: ${quantity}` : '',
    pincode ? `Pincode: ${pincode}` : '',
    `Message: ${message}`,
  ]
    .filter(Boolean)
    .join('\n');
}
