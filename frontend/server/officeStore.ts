import { newConfirmationNumber } from "../src/rules/confirmationNumber.js";
import type { HelpRequest } from "../src/types";

// Mock office store (FR-027, A4-CR-4; contracts/office-store.md; plan R11–R13, R16).
// SIMULATED: fictional data only, and the staff code is a fixed prototype value, not real authentication.
// Allowed by the Principle IV exception in constitution 2.0.0. Runs in the Vercel function (api/office.ts)
// and, with the memory back end, inside the Vite dev and preview servers.

export const MOCK_STAFF_CODE = "demo-staff";
export const OFFICE_TIME_ZONE = "America/New_York";
export const STATUS_TEXT = "Waiting for staff review";

export interface OfficeBackend {
  get(space: string, id: string): Promise<HelpRequest | null>;
  put(space: string, request: HelpRequest): Promise<void>;
  all(space: string): Promise<HelpRequest[]>;
  clear(space: string): Promise<void>;
}

export function memoryBackend(): OfficeBackend {
  const spaces = new Map<string, Map<string, HelpRequest>>();
  const of = (space: string) => {
    let s = spaces.get(space);
    if (!s) spaces.set(space, (s = new Map()));
    return s;
  };
  return {
    async get(space, id) {
      return of(space).get(id) ?? null;
    },
    async put(space, request) {
      of(space).set(request.id, request);
    },
    async all(space) {
      return [...of(space).values()];
    },
    async clear(space) {
      spaces.delete(space);
    },
  };
}

/** Upstash Redis over its REST API with plain fetch (no SDK). One hash per space: id → JSON. */
export function redisBackend(url: string, token: string): OfficeBackend {
  const key = (space: string) => `lai:office:${space}`;
  async function command(args: string[]): Promise<unknown> {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!res.ok) throw new Error(`office store back end: ${res.status}`);
    const body = (await res.json()) as { result?: unknown; error?: string };
    if (body.error) throw new Error(`office store back end: ${body.error}`);
    return body.result;
  }
  const parse = (raw: unknown): HelpRequest | null => {
    if (typeof raw !== "string") return null;
    try {
      return JSON.parse(raw) as HelpRequest;
    } catch {
      return null;
    }
  };
  return {
    async get(space, id) {
      return parse(await command(["HGET", key(space), id]));
    },
    async put(space, request) {
      await command(["HSET", key(space), request.id, JSON.stringify(request)]);
    },
    async all(space) {
      const flat = (await command(["HGETALL", key(space)])) as unknown[] | null;
      const out: HelpRequest[] = [];
      for (let i = 1; i < (flat?.length ?? 0); i += 2) {
        const r = parse(flat![i]);
        if (r) out.push(r);
      }
      return out;
    },
    async clear(space) {
      await command(["DEL", key(space)]);
    },
  };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function validRequest(v: unknown): v is HelpRequest {
  return (
    isRecord(v) &&
    typeof v.id === "string" &&
    v.id.length > 0 &&
    v.id.length <= 100 &&
    typeof v.submittedAt === "string" &&
    !Number.isNaN(Date.parse(v.submittedAt)) &&
    isRecord(v.answers) &&
    Array.isArray(v.documents) &&
    Array.isArray(v.missingDocuments) &&
    isRecord(v.urgent)
  );
}

function newestFirst(list: HelpRequest[]): HelpRequest[] {
  return [...list].sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
}

/** One endpoint, POST /api/office, with a JSON body { action, … } (contracts/office-store.md). */
export async function handleOffice(request: Request, backend: OfficeBackend): Promise<Response> {
  if (request.method !== "POST") return json(405, { error: "Use POST." });
  const space = (request.headers.get("x-office-space") || "default").slice(0, 200);
  const staff = request.headers.get("x-staff-code") === MOCK_STAFF_CODE;
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!isRecord(parsed)) return json(400, { error: "Bad body." });
    body = parsed;
  } catch {
    return json(400, { error: "Bad body." });
  }

  try {
    switch (body.action) {
      case "submit": {
        if (!validRequest(body.request)) return json(400, { error: "Bad request record." });
        const incoming = body.request;
        // Idempotent by id: a retry after a lost acknowledgment never creates a second copy (US6-AS3).
        const existing = await backend.get(space, incoming.id);
        if (existing?.confirmationNumber) return json(200, { confirmationNumber: existing.confirmationNumber });
        const taken = (await backend.all(space)).map((r) => r.confirmationNumber).filter((n): n is string => Boolean(n));
        const confirmationNumber = newConfirmationNumber(new Date(incoming.submittedAt as string), taken, OFFICE_TIME_ZONE);
        const ownerNickname = typeof incoming.ownerNickname === "string" ? incoming.ownerNickname.slice(0, 30) : null;
        await backend.put(space, { ...incoming, ownerNickname, confirmationNumber, status: "waitingForStaffReview" });
        return json(200, { confirmationNumber });
      }
      case "list": {
        if (!staff) return json(401, { error: "Mock staff sign-in needed." });
        return json(200, { requests: newestFirst(await backend.all(space)) });
      }
      case "clear": {
        if (!staff) return json(401, { error: "Mock staff sign-in needed." });
        await backend.clear(space);
        return json(200, { ok: true });
      }
      case "statuses": {
        if (typeof body.nickname !== "string" || !body.nickname) return json(400, { error: "Nickname needed." });
        const mine = newestFirst((await backend.all(space)).filter((r) => r.ownerNickname === body.nickname));
        return json(200, {
          statuses: mine.map((r) => ({ confirmationNumber: r.confirmationNumber, submittedAt: r.submittedAt, status: STATUS_TEXT })),
        });
      }
      case "link": {
        if (typeof body.nickname !== "string" || !body.nickname || typeof body.confirmationNumber !== "string") {
          return json(400, { error: "Nickname and confirmation number needed." });
        }
        const match = (await backend.all(space)).find((r) => r.confirmationNumber === body.confirmationNumber);
        if (!match) return json(404, { error: "Unknown confirmation number." });
        await backend.put(space, { ...match, ownerNickname: body.nickname.slice(0, 30) });
        return json(200, { ok: true });
      }
      default:
        return json(400, { error: "Unknown action." });
    }
  } catch {
    return json(503, { error: "The office store is not available." });
  }
}
