// Feature 002 (specs/002-cr4-off-device-privacy): mock staff sign-in.
// The staff code is published in README.md for grading (spec.md §1.3 bullet 4).
// A single sessionStorage flag unlocks the staff list for the current tab only.

export const STAFF_CODE = "STAFF-2026";
export const STAFF_UNLOCK_KEY = "lai.v2.staffUnlocked";

export function isStaffUnlocked(): boolean {
  try {
    return sessionStorage.getItem(STAFF_UNLOCK_KEY) === "1";
  } catch {
    return false;
  }
}

export function tryUnlock(code: string): boolean {
  if (code.trim() !== STAFF_CODE) return false;
  try {
    sessionStorage.setItem(STAFF_UNLOCK_KEY, "1");
  } catch {
    // ignore
  }
  return true;
}

export function lockStaff(): void {
  try {
    sessionStorage.removeItem(STAFF_UNLOCK_KEY);
  } catch {
    // ignore
  }
}
