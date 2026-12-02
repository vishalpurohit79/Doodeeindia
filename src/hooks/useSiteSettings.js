import { useState, useEffect } from 'react';
import { getSiteSettings, SITE_SETTINGS_STORAGE_KEY } from '../store/siteSettingsData';

export function useSiteSettings() {
  const [settings, setSettings] = useState(() => getSiteSettings());

  useEffect(() => {
    const refresh = () => setSettings(getSiteSettings());
    const onStorage = (e) => {
      if (e.key === SITE_SETTINGS_STORAGE_KEY) refresh();
    };
    window.addEventListener('doodee:data-updated', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('doodee:data-updated', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return settings;
}
