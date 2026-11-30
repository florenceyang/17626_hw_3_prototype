import type { HelpRequest } from "../types";

// Client for the mock office store (FR-027; contracts/office-store.md; plan R11). SIMULATED.
// Requests send no cookies and ask for no caching, so nothing about the request lands on the device.
const ENDPOINT = "/api/office";

export class OfficeError extends Error {
  constructor(public status: number) {
    super(`Office store answered ${status}`);
  }
}

async function call<T>(body: Record<string, unknown>, staffCode?: string): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (staffCode) headers["x-staff-code"] = staffCode;
  let res: Response;
  try {
    res = await fetch(ENDPOINT, { method: "POST", headers, body: JSON.stringify(body), cache: "no-store", credentials: "omit" });
  } catch {
    throw new OfficeError(0);
  }
  if (!res.ok) throw new OfficeError(res.status);
  return (await res.json()) as T;
}

/** Resolves only once the office store has acknowledged the request (US6-AS3). */
export async function submitRequest(request: HelpRequest): Promise<string> {
  const { confirmationNumber } = await call<{ confirmationNumber: string }>({ action: "submit", request });
  if (typeof confirmationNumber !== "string" || !confirmationNumber) throw new OfficeError(502);
  return confirmationNumber;
}

export async function listRequests(staffCode: string): Promise<HelpRequest[]> {
  return (await call<{ requests: HelpRequest[] }>({ action: "list" }, staffCode)).requests;
}

export async function clearOffice(staffCode: string): Promise<void> {
  await call({ action: "clear" }, staffCode);
}

export interface StatusEntry {
  confirmationNumber: string;
  submittedAt: string;
  status: string;
}

export async function statusesFor(nickname: string): Promise<StatusEntry[]> {
  return (await call<{ statuses: StatusEntry[] }>({ action: "statuses", nickname })).statuses;
}

export async function linkRequest(nickname: string, confirmationNumber: string): Promise<void> {
  await call({ action: "link", nickname, confirmationNumber });
}
