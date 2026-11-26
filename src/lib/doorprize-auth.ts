'use client';

const AUTH_STORAGE_KEY = 'airdraw_auth_session';

export interface AuthSession {
  username: string;
  name: string;
  role: string;
  loginTime: string;
}

export function getStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Verifikasi sesi aktif langsung ke server (HTTP-only signed cookie).
 */
export async function fetchServerSession(): Promise<AuthSession | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/auth/session', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.authenticated && data?.session) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data.session));
      return data.session as AuthSession;
    }
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

/**
 * Login operator melalui server-side API (/api/auth/login).
 * Kredensial tidak pernah disimpan di kode client/browser.
 */
export async function loginUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; session?: AuthSession }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (res.ok && data?.success && data?.session) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data.session));
      }
      return {
        success: true,
        session: data.session as AuthSession,
      };
    }

    return {
      success: false,
      message: data?.message || 'Username atau password yang Anda masukkan salah.',
    };
  } catch {
    return {
      success: false,
      message: 'Gagal terhubung ke server autentikasi. Periksa koneksi Anda.',
    };
  }
}

export function isAuthenticated(): boolean {
  return getStoredSession() !== null;
}

export async function logoutUser(): Promise<void> {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
  }
}
