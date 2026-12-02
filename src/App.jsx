import { useEffect, useState, lazy, Suspense } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { isLoggedIn, restoreSupabaseSession, subscribeAuthChanges } from './store/authStore';
import { syncAllFromCloud, subscribeCloudChanges } from './store/cloudSync';
import { isSupabaseConfigured } from './lib/supabaseClient';

import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const ProcessPage = lazy(() => import('./pages/ProcessPage'));
const FaqPage = lazy(() => import('./pages/FaqPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ShippingPolicyPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.ShippingPolicyPage }))
);
const ReturnsPolicyPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.ReturnsPolicyPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.TermsPage }))
);
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const AdminCategoriesPage = lazy(() => import('./pages/AdminCategoriesPage'));
const AdminEnquiriesPage = lazy(() => import('./pages/AdminEnquiriesPage'));
const AdminFaqsPage = lazy(() => import('./pages/AdminFaqsPage'));
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'));

function PageLoader() {
  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'grid',
        placeItems: 'center',
        fontFamily: 'var(--font-body)',
        color: 'var(--color-text-soft)',
      }}
    >
      Loading…
    </div>
  );
}

function PrivateRoute({ children }) {
  const [checking, setChecking] = useState(() => isSupabaseConfigured() && !isLoggedIn());
  const [allowed, setAllowed] = useState(() => isLoggedIn());

  useEffect(() => {
    const unsub = subscribeAuthChanges((authed) => {
      setAllowed(authed);
      setChecking(false);
    });

    if (isSupabaseConfigured() && !allowed) {
      let cancelled = false;
      restoreSupabaseSession().then((ok) => {
        if (!cancelled) {
          setAllowed(ok);
          setChecking(false);
        }
      });
      return () => {
        cancelled = true;
        unsub();
      };
    }

    return unsub;
  }, [allowed]);

  if (checking) return <PageLoader />;
  if (!allowed && !isLoggedIn()) return <Navigate to="/admin/login" replace />;
  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  useEffect(() => {
    syncAllFromCloud({ includeEnquiries: false });
    const unsubRealtime = subscribeCloudChanges();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        syncAllFromCloud({ includeEnquiries: false });
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubRealtime();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <HashRouter>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/process" element={<ProcessPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/faqs" element={<FaqPage />} />
          <Route path="/contact" element={<ContactPage />} />

          <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
          <Route path="/returns-policy" element={<ReturnsPolicyPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/dashboard"
            element={
              <PrivateRoute>
                <AdminDashboardPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <PrivateRoute>
                <AdminCategoriesPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/enquiries"
            element={
              <PrivateRoute>
                <AdminEnquiriesPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/faqs"
            element={
              <PrivateRoute>
                <AdminFaqsPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <PrivateRoute>
                <AdminSettingsPage />
              </PrivateRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
