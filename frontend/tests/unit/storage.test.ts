import { describe, expect, test } from "vitest";
import {
  ACCOUNTS_KEY,
  LEGACY_REQUESTS_KEY,
  cleanLegacyData,
  clearLocalPrototypeData,
  loadAccounts,
  saveAccounts,
} from "../../src/state/storage";
import { makeRequest } from "./fixtures";

describe("contracts/storage.md", () => {
  test("storage: accounts keep only nickname and draft", () => {
    saveAccounts({ x: { nickname: "x", draft: makeRequest({ id: "d" }) } });
    expect(loadAccounts()).toEqual({ x: { nickname: "x", draft: makeRequest({ id: "d" }) } });
  });

  test("storage: corrupt JSON is treated as empty and never throws", () => {
    localStorage.setItem(ACCOUNTS_KEY, "[1,2");
    expect(loadAccounts()).toEqual({});
  });

  test("storage: wrong shapes are treated as empty", () => {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([1]));
    expect(loadAccounts()).toEqual({});
  });

  test("FR-027 legacy V2 data is removed: stored requests and account status lists", () => {
    localStorage.setItem(LEGACY_REQUESTS_KEY, JSON.stringify([makeRequest({ id: "old" })]));
    localStorage.setItem(
      ACCOUNTS_KEY,
      JSON.stringify({ x: { nickname: "x", draft: null, submittedConfirmationNumbers: ["LA-261117-ABCD"] } }),
    );
    cleanLegacyData();
    expect(localStorage.getItem(LEGACY_REQUESTS_KEY)).toBeNull();
    expect(localStorage.getItem(ACCOUNTS_KEY)).not.toContain("LA-261117-ABCD");
    expect(loadAccounts()).toEqual({ x: { nickname: "x", draft: null } });
  });

  test("FR-027 legacy cleanup writes nothing when there is nothing to clean", () => {
    cleanLegacyData();
    expect(localStorage.length).toBe(0);
  });

  test("storage: clearLocalPrototypeData removes the accounts key", () => {
    saveAccounts({ x: { nickname: "x", draft: null } });
    clearLocalPrototypeData();
    expect(localStorage.getItem(ACCOUNTS_KEY)).toBeNull();
  });
});
