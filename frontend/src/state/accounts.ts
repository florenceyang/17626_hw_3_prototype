import { COPY } from "../config/copy";
import type { HelpRequest } from "../types";
import { listOfficeRequests } from "./officeStore";
import { loadAccounts, saveAccounts } from "./storage";

// Simulated, nickname-only accounts (FR-018, FR-020, R5). No password, email, or phone.
// Feature 002: `statusesFor` continues to read the local list of confirmation
// numbers (which contain no answers, FR-027), and `statusesFromOffice` refreshes
// each item's status from the off-device office store (FR-020 preserved).
// Open issues K13 and K14 may change this design.

export type Result = { ok: true } | { ok: false; error: string };

export function validateNickname(raw: string): Result {
  const nickname = raw.trim();
  if (nickname.length < 1) return { ok: false, error: "Please type a nickname." };
  if (nickname.length > 30) return { ok: false, error: "Please use 30 characters or fewer." };
  return { ok: true };
}

export function createAccount(raw: string): Result {
  const valid = validateNickname(raw);
  if (!valid.ok) return valid;
  const nickname = raw.trim();
  const accounts = loadAccounts();
  if (accounts[nickname]) return { ok: false, error: "That nickname is already used in this browser. Try another." };
  accounts[nickname] = { nickname, draft: null, submittedConfirmationNumbers: [] };
  saveAccounts(accounts);
  return { ok: true };
}

export function logIn(raw: string): Result {
  const nickname = raw.trim();
  if (!loadAccounts()[nickname]) return { ok: false, error: "We could not find that nickname in this browser." };
  return { ok: true };
}

export function saveDraft(nickname: string, draft: HelpRequest | null): void {
  const accounts = loadAccounts();
  const account = accounts[nickname];
  if (!account) return;
  account.draft = draft ? { ...draft, ownerNickname: nickname } : null;
  saveAccounts(accounts);
}

export function loadDraft(nickname: string): HelpRequest | null {
  return loadAccounts()[nickname]?.draft ?? null;
}

export function addSubmitted(nickname: string, confirmationNumber: string): void {
  const accounts = loadAccounts();
  const account = accounts[nickname];
  if (!account) return;
  if (!account.submittedConfirmationNumbers.includes(confirmationNumber)) {
    account.submittedConfirmationNumbers.push(confirmationNumber);
  }
  saveAccounts(accounts);
}

export function statusesFor(nickname: string): { confirmationNumber: string; status: string }[] {
  const account = loadAccounts()[nickname];
  return (account?.submittedConfirmationNumbers ?? []).map((confirmationNumber) => ({
    confirmationNumber,
    status: COPY.confirmation.status,
  }));
}

/**
 * Feature 002 (FR-029): refresh status entries against the off-device office
 * store. The returned list contains only the confirmation number and the
 * current status; it never contains any answer, date or document metadata
 * (FR-027). Confirmation numbers the store does not know are returned with
 * "Not available from this device".
 */
export async function statusesFromOffice(
  nickname: string,
): Promise<{ confirmationNumber: string; status: string }[]> {
  const local = statusesFor(nickname);
  if (local.length === 0) return [];
  let known = new Map<string, boolean>();
  try {
    const items = await listOfficeRequests();
    known = new Map(items.map((r) => [r.confirmationNumber ?? "", r.status === "waitingForStaffReview"]));
  } catch {
    // Fall through: local list, default status.
  }
  return local.map((s) => ({
    confirmationNumber: s.confirmationNumber,
    status: known.has(s.confirmationNumber)
      ? COPY.confirmation.status
      : "Not available from this device",
  }));
}
