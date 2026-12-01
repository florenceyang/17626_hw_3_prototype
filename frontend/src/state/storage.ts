import type { MockAccount } from "../types";
import { clearOfficeRequests } from "./officeStore";
import { lockStaff } from "./staffAuth";

// Feature 001 contract: browser storage adapter. Feature 002 removes
// `lai.v1.requests`: submitted requests now live off the device in the mock
// office store (FR-027). Only accounts remain in `localStorage`, and an
// account record is a nickname plus a list of confirmation numbers (FR-020);
// it holds no answers.
export const ACCOUNTS_KEY = "lai.v1.accounts";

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
  write(ACCOUNTS_KEY, accounts);
}

/**
 * Clear every piece of prototype data this device holds plus the shared
 * office store. Used by the staff "Clear prototype data" button. Also locks
 * the staff list again (staff must re-enter the code).
 */
export async function clearPrototypeData(): Promise<void> {
  try {
    localStorage.removeItem(ACCOUNTS_KEY);
    // Belt-and-braces: remove any legacy V2 key still in the browser.
    localStorage.removeItem("lai.v1.requests");
  } catch {
    // ignore
  }
  lockStaff();
  await clearOfficeRequests();
}
