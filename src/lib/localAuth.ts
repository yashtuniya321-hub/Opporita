export interface LocalAuthUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

interface StoredLocalAccount extends LocalAuthUser {
  passwordHash: string;
}

export const ACCOUNTS_STORAGE_KEY = 'opportia_local_accounts_v1';
export const SESSION_STORAGE_KEY = 'opportia_auth_session_v1';
export const GUEST_SEEN_STORAGE_KEY = 'opportia_guest_seen';
export const GUEST_ACTIVE_SESSION_KEY = 'opportia_guest_active';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function hashPassword(password: string): Promise<string> {
  const input = `opportia-local:${password}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(input);
      const buffer = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback for environments without SubtleCrypto
  }
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16)}`;
}

function readAccounts(): StoredLocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredLocalAccount[]): void {
  localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

export function getStoredAuthUser(): LocalAuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalAuthUser;
    if (!parsed || !parsed.id || !parsed.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveAuthSession(user: LocalAuthUser): void {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
  localStorage.setItem(GUEST_SEEN_STORAGE_KEY, 'true');
  sessionStorage.removeItem(GUEST_ACTIVE_SESSION_KEY);
}

export function isGuestSessionActive(): boolean {
  try {
    return sessionStorage.getItem(GUEST_ACTIVE_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function hasUsedGuestAccess(): boolean {
  try {
    return localStorage.getItem(GUEST_SEEN_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Grants a one-time guest browsing session for first-time visitors.
 * Returning visitors in a new session must log in or sign up.
 */
export function canAccessWorkspaceOrGrantGuest(): boolean {
  if (getStoredAuthUser()) return true;
  if (isGuestSessionActive()) return true;
  if (!hasUsedGuestAccess()) {
    try {
      sessionStorage.setItem(GUEST_ACTIVE_SESSION_KEY, 'true');
      localStorage.setItem(GUEST_SEEN_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage quota errors
    }
    return true;
  }
  return false;
}

export async function registerLocalAccount(
  fullName: string,
  email: string,
  password: string
): Promise<{ user?: LocalAuthUser; error?: string }> {
  const cleanName = fullName.trim();
  const cleanEmail = normalizeEmail(email);

  if (cleanName.length < 2) {
    return { error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  const accounts = readAccounts();
  if (accounts.some((acc) => normalizeEmail(acc.email) === cleanEmail)) {
    return { error: 'An account with this email already exists in this browser. Please log in.' };
  }

  const passwordHash = await hashPassword(password);
  const newUser: LocalAuthUser = {
    id: `local-user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    fullName: cleanName,
    email: cleanEmail,
    createdAt: new Date().toISOString(),
  };

  writeAccounts([...accounts, { ...newUser, passwordHash }]);
  saveAuthSession(newUser);
  return { user: newUser };
}

export async function loginLocalAccount(
  email: string,
  password: string
): Promise<{ user?: LocalAuthUser; error?: string }> {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !password) {
    return { error: 'Please enter both your email and password.' };
  }

  const accounts = readAccounts();
  const matched = accounts.find((acc) => normalizeEmail(acc.email) === cleanEmail);
  if (!matched) {
    return { error: 'No browser-local account found for this email. Please sign up first.' };
  }

  const passwordHash = await hashPassword(password);
  if (matched.passwordHash !== passwordHash) {
    return { error: 'Incorrect password. Please try again.' };
  }

  const sessionUser: LocalAuthUser = {
    id: matched.id,
    fullName: matched.fullName,
    email: matched.email,
    createdAt: matched.createdAt,
  };
  saveAuthSession(sessionUser);
  return { user: sessionUser };
}

export function logoutLocalAccount(): void {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  sessionStorage.removeItem(GUEST_ACTIVE_SESSION_KEY);
  localStorage.setItem(GUEST_SEEN_STORAGE_KEY, 'true');
}
