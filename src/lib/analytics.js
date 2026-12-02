/* ============================================================
   COOKIE-FREE ANALYTICS-READY HOOKS
   ============================================================
   Dispatches lightweight DOM CustomEvents without installing
   any third-party tracking scripts or cookies by default.
   Supported events:
   - view_products
   - filter_category
   - click_product_whatsapp
   - click_bulk_enquiry
   - submit_contact_whatsapp
   ============================================================ */

export function trackEvent(eventName, payload = {}) {
  try {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('doodee:analytics', {
        detail: {
          event: eventName,
          payload,
          timestamp: Date.now(),
        },
      })
    );
  } catch {
    // Ignore errors in restricted environments
  }
}
