import type { DocumentType, HelpRequest } from "../types";

// Feature 002 (specs/002-cr4-off-device-privacy): client for the off-device
// mock office store. Implements FR-027 (no device persistence of requests),
// FR-029 (store lives off the device, staff list reads it) and
// FR-031 (atomic submit; retry never duplicates).

export interface OfficeReceipt {
  confirmationNumber: string;
  callbackMessage: string | null;
  documentsReceived: DocumentType[];
  submittedAtIso: string;
}

const ENDPOINT = "/api/office/requests";

export class OfficeStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OfficeStoreError";
  }
}

/**
 * Send a request to the office. Idempotent on `request.id`: retrying after a
 * failure with the same object cannot produce a duplicate (FR-031).
 * Throws `OfficeStoreError` on any non-2xx or network failure, leaving the
 * caller responsible for keeping the draft in memory.
 */
export async function submitToOffice(request: HelpRequest): Promise<OfficeReceipt> {
  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch (error) {
    throw new OfficeStoreError((error as Error).message || "network error");
  }
  if (!response.ok) {
    throw new OfficeStoreError(`office store returned ${response.status}`);
  }
  const body = (await response.json()) as Partial<OfficeReceipt> | null;
  if (!body || typeof body.confirmationNumber !== "string" || typeof body.submittedAtIso !== "string") {
    throw new OfficeStoreError("office store returned a malformed receipt");
  }
  return {
    confirmationNumber: body.confirmationNumber,
    callbackMessage: body.callbackMessage ?? null,
    documentsReceived: (body.documentsReceived ?? []) as DocumentType[],
    submittedAtIso: body.submittedAtIso,
  };
}

/** Read every submitted request. Only called from the gated staff list. */
export async function listOfficeRequests(): Promise<HelpRequest[]> {
  const response = await fetch(ENDPOINT, { method: "GET", headers: { accept: "application/json" } });
  if (!response.ok) throw new OfficeStoreError(`office store returned ${response.status}`);
  const body = (await response.json()) as unknown;
  return Array.isArray(body) ? (body as HelpRequest[]) : [];
}

/** Empty the office store. Used by the staff "Clear prototype data" button and by test setup. */
export async function clearOfficeRequests(): Promise<void> {
  try {
    await fetch(ENDPOINT, { method: "DELETE" });
  } catch {
    // Mock store, best-effort. Not a user-visible error.
  }
}
