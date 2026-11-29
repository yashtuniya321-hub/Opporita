import { beforeEach, describe, expect, it } from 'vitest';
import {
  canAccessWorkspaceOrGrantGuest,
  getStoredAuthUser,
  GUEST_ACTIVE_SESSION_KEY,
  GUEST_SEEN_STORAGE_KEY,
  hasUsedGuestAccess,
  isGuestSessionActive,
  loginLocalAccount,
  logoutLocalAccount,
  registerLocalAccount,
} from '@/lib/localAuth';

describe('Local Auth & One-Time Guest Access', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('grants one-time guest access to first-time visitors and stores status in localStorage & sessionStorage', () => {
    expect(hasUsedGuestAccess()).toBe(false);
    expect(isGuestSessionActive()).toBe(false);

    const allowed = canAccessWorkspaceOrGrantGuest();
    expect(allowed).toBe(true);
    expect(localStorage.getItem(GUEST_SEEN_STORAGE_KEY)).toBe('true');
    expect(sessionStorage.getItem(GUEST_ACTIVE_SESSION_KEY)).toBe('true');

    // Subsequent navigation in same session remains allowed
    expect(canAccessWorkspaceOrGrantGuest()).toBe(true);
  });

  it('requires login/signup when a returning guest starts a new browsing session', () => {
    // First session
    expect(canAccessWorkspaceOrGrantGuest()).toBe(true);

    // Simulate closing browser / starting a new session (sessionStorage cleared, localStorage persists)
    sessionStorage.clear();
    expect(hasUsedGuestAccess()).toBe(true);
    expect(isGuestSessionActive()).toBe(false);
    expect(canAccessWorkspaceOrGrantGuest()).toBe(false);
  });

  it('registers, logs in, and logs out browser-local accounts', async () => {
    const signupRes = await registerLocalAccount('Aarav Sharma', 'aarav@example.edu', 'secret123');
    expect(signupRes.error).toBeUndefined();
    expect(signupRes.user?.email).toBe('aarav@example.edu');
    expect(getStoredAuthUser()?.fullName).toBe('Aarav Sharma');
    expect(canAccessWorkspaceOrGrantGuest()).toBe(true);

    // Duplicate email rejected
    const dupRes = await registerLocalAccount('Aarav Two', 'aarav@example.edu', 'secret123');
    expect(dupRes.error).toBeTruthy();

    // Logout clears session and requires login next time
    logoutLocalAccount();
    expect(getStoredAuthUser()).toBeNull();
    expect(canAccessWorkspaceOrGrantGuest()).toBe(false);

    // Wrong password rejected
    const badLogin = await loginLocalAccount('aarav@example.edu', 'wrongpass');
    expect(badLogin.error).toBeTruthy();

    // Correct password succeeds
    const goodLogin = await loginLocalAccount('aarav@example.edu', 'secret123');
    expect(goodLogin.error).toBeUndefined();
    expect(goodLogin.user?.email).toBe('aarav@example.edu');
    expect(canAccessWorkspaceOrGrantGuest()).toBe(true);
  });
});
