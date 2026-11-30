import type { MockAccount } from "../types";

// contracts/storage.md (R4, R15). Browser storage holds only mock accounts and their unsent drafts.
// Submitted requests live in the mock office store, never on the device (FR-027).
export const ACCOUNTS_KEY = "lai.v1.accounts";
/** V2 kept submitted requests on the device; removed on start-up (R15). */
export const LEGACY_REQUESTS_KEY = "lai.v1.requests";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode, quota): the prototype keeps working without it.
  }
}

export function loadAccounts(): Record<string, MockAccount> {
  const value = read<unknown>(ACCOUNTS_KEY, {});
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, MockAccount>)
    : {};
}

export function saveAccounts(accounts: Record<string, MockAccount>): void {
  const clean = Object.fromEntries(
    Object.entries(accounts).map(([name, a]) => [name, { nickname: a.nickname, draft: a.draft ?? null }]),
  );
  write(ACCOUNTS_KEY, clean);
}

/** Remove what V2 left on the device: stored requests and account status lists (R15, FR-027). */
export function cleanLegacyData(): void {
  try {
    localStorage.removeItem(LEGACY_REQUESTS_KEY);
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw !== null && raw.includes("submittedConfirmationNumbers")) saveAccounts(loadAccounts());
  } catch {
    // ignore
  }
}

/** Removes this browser's mock accounts and their drafts (the office store is cleared separately). */
export function clearLocalPrototypeData(): void {
  try {
    localStorage.removeItem(ACCOUNTS_KEY);
    localStorage.removeItem(LEGACY_REQUESTS_KEY);
  } catch {
    // ignore
  }
}
