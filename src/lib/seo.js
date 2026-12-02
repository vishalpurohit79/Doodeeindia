import { useEffect } from 'react';
import { getLiveSiteConfig } from '../config/siteConfig';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function usePageMeta({ title, description }) {
  useEffect(() => {
    const live = getLiveSiteConfig();
    const fullTitle = title ? `${title} | ${live.brandName}` : `${live.brandName} | ${live.taglinePrimary}`;
    document.title = fullTitle;
    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
    }
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', live.brandName);
  }, [title, description]);
}
