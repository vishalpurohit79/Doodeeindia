import { useState, useEffect } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { Eye, EyeOff, ShieldAlert, Cloud, ArrowLeft, Lock } from 'lucide-react';
import {
  verifyAdminPassword,
  signInWithSupabase,
  getLockoutRemainingSeconds,
  logIn,
  isLoggedIn,
} from '../store/authStore';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { usePageMeta } from '../lib/seo';
import logo from '../assets/logo.png';
import '../admin-styles.css';

export default function AdminLoginPage() {
  const settings = useSiteSettings();

  usePageMeta({
    title: 'Admin Sign In',
    description: `Sign in to the ${settings.brandName} Business Console.`,
  });

  const navigate = useNavigate();
  const cloudAuth = isSupabaseConfigured();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lockSeconds, setLockSeconds] = useState(() => getLockoutRemainingSeconds());

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => {
      const rem = getLockoutRemainingSeconds();
      setLockSeconds(rem);
      if (rem <= 0) setErrorMsg('');
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  if (isLoggedIn()) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (cloudAuth) {
      setSubmitting(true);
      const res = await signInWithSupabase(email, password);
      setSubmitting(false);
      if (res.ok) {
        navigate('/admin/dashboard');
      } else {
        setErrorMsg(res.error || 'Could not sign in with Supabase Auth.');
      }
      return;
    }

    const res = verifyAdminPassword(password);
    if (res.ok) {
      logIn();
      navigate('/admin/dashboard');
      return;
    }

    setPassword('');
    if (res.lockedSeconds) {
      setLockSeconds(res.lockedSeconds);
      setErrorMsg(`Too many incorrect attempts. Try again in ${res.lockedSeconds}s.`);
    } else if (typeof res.remainingAttempts === 'number') {
      setErrorMsg(
        `Incorrect access code. ${res.remainingAttempts} attempt(s) remaining before temporary lockout.`
      );
    } else {
      setErrorMsg('Incorrect access code. Please try again.');
    }
  }

  return (
    <div className="login-body">
      <div className="login-card">
        <div className="login-brand">
          <img src={logo} alt={`${settings.brandName} logo`} />
          <span>
            {settings.brandName}
            <small>Business Console</small>
          </span>
        </div>

        <h1>Welcome back</h1>
        <p className="login-sub">
          {cloudAuth
            ? 'Sign in with your Supabase admin credentials to manage products, pack variants, and customer enquiries.'
            : 'Enter your local access code to manage products, galleries, and JSON backups.'}
        </p>

        {cloudAuth ? (
          <div className="login-cloud-note" role="note">
            <Cloud size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              <strong>Supabase Connected:</strong> Use an admin email &amp; password from your
              Supabase Authentication → Users panel.
            </span>
          </div>
        ) : (
          <div className="login-prototype-note" role="note">
            <ShieldAlert size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              <strong>Local Fallback Mode:</strong> Add <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in <code>.env</code> for cloud sync.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {cloudAuth && (
            <div className="form-field">
              <label htmlFor="adminEmail">Admin Email</label>
              <input
                type="email"
                id="adminEmail"
                placeholder="admin@doodeeindia.com"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="adminPassword">{cloudAuth ? 'Password' : 'Access Code'}</label>
            <div className="password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                id="adminPassword"
                placeholder={cloudAuth ? 'Enter your Supabase password' : 'Enter admin access code'}
                required
                autoComplete="current-password"
                disabled={!cloudAuth && lockSeconds > 0}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg && lockSeconds <= 0) setErrorMsg('');
                }}
              />
              <button
                type="button"
                className="toggle-visibility"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="login-error" role="alert">
              {!cloudAuth && lockSeconds > 0
                ? `Locked for ${lockSeconds}s due to failed attempts.`
                : errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || (!cloudAuth && lockSeconds > 0)}
          >
            <Lock size={15} aria-hidden="true" />
            {submitting
              ? 'Signing in…'
              : !cloudAuth && lockSeconds > 0
              ? `Wait ${lockSeconds}s`
              : 'Sign In to Console'}
          </button>
        </form>

        <Link to="/" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Back to website
        </Link>
      </div>
    </div>
  );
}
