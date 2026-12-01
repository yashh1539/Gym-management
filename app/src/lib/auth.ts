/**
 * Session / auth management.
 * Token stored in localStorage (PWA needs persistence across app restarts).
 * Trade-off documented in ASSUMPTIONS.md #5.
 */

const TOKEN_KEY = 'gym_session_token';
const USER_KEY = 'gym_session_user';

export interface SessionUser {
  name: string;
  role: 'owner' | 'staff';
  expiresAt: number;
}

export function getToken(): string | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  // Check expiry from stored user data
  const user = getSessionUser();
  if (user && user.expiresAt < Date.now() / 1000) {
    clearSession();
    return null;
  }

  return token;
}

export function getSessionUser(): SessionUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function setSession(token: string, name: string, role: 'owner' | 'staff', expiresAt: number): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify({ name, role, expiresAt }));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isOwner(): boolean {
  const user = getSessionUser();
  return user?.role === 'owner';
}

export function isAuthenticated(): boolean {
  return getToken() !== null;
}
