/* ============================================================
   ADMIN AUTHENTICATION (Supabase Auth + Local Prototype Fallback)
   ============================================================
   - When VITE_SUPABASE_URL & publishable/anon key are configured,
     authentication uses Supabase Auth (email + password) so RLS
     authenticated policies work securely.
   - When Supabase is not configured yet, falls back to the local
     sessionStorage SHA-256 prototype gate.
   ============================================================ */

import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient.js';

const DEFAULT_PASSWORD_SHA256 =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ADMIN_PASSWORD_HASH) ||
  'd32e08776147da08c8d3c7be64226a1e3473785f81967fdaef211768ee841a91';

export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
export const SESSION_KEY = 'doodee_admin_session';
const LOCKOUT_KEY = 'doodee_admin_lockout';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;

function sha256Hex(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const hash = [];
  const k = [];
  let primeCounter = 0;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  const bytes = unescape(encodeURIComponent(ascii));
  let padded = bytes + '\x80';
  while ((padded.length % 64) - 56) padded += '\x00';
  for (let i = 0; i < padded.length; i++) {
    const j = padded.charCodeAt(i);
    if (j >> 8) return '';
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  const bitLen = bytes.length * 8;
  words[words.length] = (bitLen / maxWord) | 0;
  words[words.length] = bitLen | 0;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export function getLockoutRemainingSeconds() {
  try {
    const raw = sessionStorage.getItem(LOCKOUT_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    if (data.lockedUntil && data.lockedUntil > Date.now()) {
      return Math.ceil((data.lockedUntil - Date.now()) / 1000);
    }
    return 0;
  } catch {
    return 0;
  }
}

export function verifyAdminPassword(enteredPassword) {
  const remaining = getLockoutRemainingSeconds();
  if (remaining > 0) return { ok: false, lockedSeconds: remaining };

  const enteredHash = sha256Hex(String(enteredPassword || ''));
  if (enteredHash === DEFAULT_PASSWORD_SHA256) {
    try {
      sessionStorage.removeItem(LOCKOUT_KEY);
    } catch {
      // ignore
    }
    return { ok: true };
  }

  try {
    const raw = sessionStorage.getItem(LOCKOUT_KEY);
    const prev = raw ? JSON.parse(raw) : { attempts: 0 };
    const attempts = (prev.attempts || 0) + 1;
    if (attempts >= MAX_ATTEMPTS) {
      sessionStorage.setItem(
        LOCKOUT_KEY,
        JSON.stringify({ attempts: 0, lockedUntil: Date.now() + LOCKOUT_MS })
      );
      return { ok: false, lockedSeconds: Math.ceil(LOCKOUT_MS / 1000) };
    }
    sessionStorage.setItem(LOCKOUT_KEY, JSON.stringify({ attempts }));
    return { ok: false, remainingAttempts: MAX_ATTEMPTS - attempts };
  } catch {
    return { ok: false };
  }
}

export async function signInWithSupabase(email, password) {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email || '').trim(),
    password: String(password || ''),
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  if (data?.session) {
    logIn(data.session.user?.email || 'supabase-admin', 'supabase');
    return { ok: true, user: data.session.user };
  }
  return { ok: false, error: 'Sign-in did not return an active session.' };
}

export async function restoreSupabaseSession() {
  if (!isSupabaseConfigured()) return isLoggedIn();
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (!error && data?.session) {
      logIn(data.session.user?.email || 'supabase-admin', 'supabase');
      return true;
    }
  } catch {
    // ignore
  }
  sessionStorage.removeItem(SESSION_KEY);
  return false;
}

export function subscribeAuthChanges(callback) {
  if (!isSupabaseConfigured()) return () => {};
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session) {
      logIn(session.user?.email || 'supabase-admin', 'supabase');
      callback(true, session.user);
    } else {
      sessionStorage.removeItem(SESSION_KEY);
      callback(false, null);
    }
  });
  return () => data?.subscription?.unsubscribe();
}

export function isLoggedIn() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const session = JSON.parse(raw);
    const validTime = typeof session.expires === 'number' && session.expires > Date.now();
    if (!validTime) return false;
    if (isSupabaseConfigured() && session.mode !== 'supabase') {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getSessionUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (typeof session.expires !== 'number' || session.expires <= Date.now()) return null;
    return {
      user: session.user || 'admin',
      mode: session.mode || 'local',
    };
  } catch {
    return null;
  }
}

export function logIn(userLabel = 'local-admin', mode = 'local') {
  const session = {
    expires: Date.now() + SESSION_DURATION_MS,
    user: userLabel,
    mode,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function logOut() {
  sessionStorage.removeItem(SESSION_KEY);
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // ignore signOut errors on redirect
      }
    }
  }
  window.location.hash = '#/admin/login';
}
