import { afterEach, describe, expect, test, vi } from "vitest";
import { OfficeStoreError, clearOfficeRequests, listOfficeRequests, submitToOffice } from "../../src/state/officeStore";
import { makeRequest } from "./fixtures";

// Feature 002 (specs/002-cr4-off-device-privacy, FR-029/FR-031):
// unit tests for the off-device office-store client.

function mockFetch(impl: (url: string, init?: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("officeStore client", () => {
  test("FR-029: submitToOffice POSTs the request and returns the receipt", async () => {
    const fn = mockFetch(async (url, init) => {
      expect(url).toBe("/api/office/requests");
      expect(init?.method).toBe("POST");
      return new Response(
        JSON.stringify({
          confirmationNumber: "LA-261117-AAAA",
          callbackMessage: "Expect a call today",
          documentsReceived: ["evictionNotice"],
          submittedAtIso: "2026-11-17T15:00:00.000Z",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    const receipt = await submitToOffice(makeRequest({ id: "a", confirmationNumber: "LA-261117-AAAA" }));
    expect(receipt.confirmationNumber).toBe("LA-261117-AAAA");
    expect(receipt.documentsReceived).toEqual(["evictionNotice"]);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("FR-031: submitToOffice throws OfficeStoreError on a non-2xx response", async () => {
    mockFetch(async () => new Response("err", { status: 500 }));
    await expect(submitToOffice(makeRequest({ id: "a" }))).rejects.toBeInstanceOf(OfficeStoreError);
  });

  test("FR-031: submitToOffice throws OfficeStoreError on a network failure", async () => {
    mockFetch(async () => {
      throw new TypeError("network down");
    });
    await expect(submitToOffice(makeRequest({ id: "a" }))).rejects.toBeInstanceOf(OfficeStoreError);
  });

  test("FR-029: listOfficeRequests returns parsed items", async () => {
    mockFetch(async () => new Response(JSON.stringify([{ id: "a" }]), { status: 200 }));
    const items = await listOfficeRequests();
    expect(items).toEqual([{ id: "a" }]);
  });

  test("clearOfficeRequests never throws on a network failure", async () => {
    mockFetch(async () => {
      throw new Error("down");
    });
    await expect(clearOfficeRequests()).resolves.toBeUndefined();
  });
});
