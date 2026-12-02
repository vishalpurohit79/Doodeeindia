/* ============================================================
   DEFAULT SITE CONFIGURATION & PACKAGING SWATCH CONSTANTS
   ============================================================ */

export const DEFAULT_SITE_CONFIG = {
  brandName: 'DooDee India',
  subBrand: 'Pure Hing Co.',
  copyright: '© 2026 DooDee India. All rights reserved.',
  taglinePrimary: 'Pure asafoetida, straight from the root.',
  taglineKicker: 'Ek chutki hing, asli swaad',
  taglineFooter:
    'Honest asafoetida and daily puja essentials — sourced with care, packed with pride, delivered all over India.',

  contact: {
    phoneDisplay: '+91 90587 31729',
    phoneHref: 'tel:+919058731729',
    whatsappNumber: '919058731729',
    hours: 'Monday – Saturday, 10:00 AM – 7:00 PM IST',
    email: 'help@doodeeindia.com',
    location: 'Circular Road, Hathras - 204 101 (U.P.), India',
    mapUrl: 'https://share.google/YbNR3L1ehQxsRfhJU',
    instagramUrl: 'https://www.instagram.com/doodeeindia',
    instagramHandle: '@doodeeindia',
  },

  showTrustMetrics: true,
  trustMetrics: [
    { value: '25,000+', label: 'households served' },
    { value: '100%', label: 'natural sourcing' },
    { value: 'All India', label: 'we deliver all over India' },
  ],

  whatsappDefaultMessage:
    "Namaste DooDee India, I'd like to know more about your hing and puja products.",
};

export function formatPriceDisplay(price, priceMode) {
  if (priceMode === 'on_request' || price === null || price === undefined || price === '') {
    return 'On Request';
  }
  const num = Number(price);
  if (Number.isNaN(num) || num < 0) return 'On Request';
  return '₹' + num.toLocaleString('en-IN');
}

export const TIN_COLOR_OPTIONS = [
  { name: 'Saffron Gold', value: 'linear-gradient(165deg,#FFB800,#F46B16 55%,#C8281E)' },
  { name: 'Crimson Flame', value: 'linear-gradient(165deg,#F46B16,#C8281E 60%,#171311)' },
  { name: 'Turmeric Glow', value: 'linear-gradient(165deg,#FFD23F,#FFB800 55%,#F46B16)' },
  { name: 'Amber Ember', value: 'linear-gradient(165deg,#FFB800,#C8281E 60%,#171311)' },
  { name: 'Obsidian Spice', value: 'linear-gradient(165deg,#C8281E,#8B1A12 60%,#171311)' },
  { name: 'Royal Orange', value: 'linear-gradient(165deg,#F46B16,#9E1B14 60%,#171311)' },
];
