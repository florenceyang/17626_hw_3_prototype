import { describe, expect, test, vi } from "vitest";
import {
  ACCOUNTS_KEY,
  clearPrototypeData,
  loadAccounts,
  saveAccounts,
} from "../../src/state/storage";

// Feature 002 (specs/002-cr4-off-device-privacy): `lai.v1.requests` is no longer
// used; submitted requests live off the device in the mock office store. This
// suite now covers only the accounts store, which remains device-local and
// may hold only the nickname and confirmation numbers (FR-027 §1.1).

describe("storage (accounts)", () => {
  test("accounts: saveAccounts round-trips under lai.v1.accounts", () => {
    saveAccounts({ x: { nickname: "x", draft: null, submittedConfirmationNumbers: ["LA-1"] } });
    expect(loadAccounts().x?.submittedConfirmationNumbers).toEqual(["LA-1"]);
    expect(localStorage.getItem(ACCOUNTS_KEY)).not.toBeNull();
  });

  test("accounts: corrupt JSON is treated as empty and never throws", () => {
    localStorage.setItem(ACCOUNTS_KEY, "[1,2");
    expect(loadAccounts()).toEqual({});
  });

  test("accounts: wrong shapes are treated as empty", () => {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([1]));
    expect(loadAccounts()).toEqual({});
  });

  test("FR-027: clearPrototypeData removes accounts, any legacy requests key, and calls the office store DELETE", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method ?? "GET" });
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      saveAccounts({ x: { nickname: "x", draft: null, submittedConfirmationNumbers: [] } });
      localStorage.setItem("lai.v1.requests", "[]");
      sessionStorage.setItem("lai.v2.staffUnlocked", "1");
      await clearPrototypeData();
      expect(localStorage.getItem(ACCOUNTS_KEY)).toBeNull();
      expect(localStorage.getItem("lai.v1.requests")).toBeNull();
      expect(sessionStorage.getItem("lai.v2.staffUnlocked")).toBeNull();
      expect(calls).toEqual([{ url: "/api/office/requests", method: "DELETE" }]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
