import type { Plugin, Connect } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";

// Feature 002 (specs/002-cr4-off-device-privacy): in-process mock office store.
// Backs POST / GET / DELETE on /api/office/requests during `vite dev` and `vite preview`.
// Overrides feature 001's "no server code" principle only for this endpoint (spec.md §2).
//
// In production (Vercel), the same contract is served by frontend/api/office/requests.ts.

// HelpRequest shape is defined in src/types.ts; we keep this module decoupled
// so the dev server has no TypeScript dependency on the client bundle.
interface StoredRequest {
  id: string;
  confirmationNumber: string | null;
  submittedAt: string | null;
  callbackMessage: string | null;
  missingDocuments: string[];
  documents: Array<{ type: string; readability: string }>;
  urgent: { isUrgent: boolean; reasons: string[] };
  [key: string]: unknown;
}

type Store = Map<string, StoredRequest>;
const store: Store = new Map();

function documentsReceived(r: StoredRequest): string[] {
  return [...new Set((r.documents ?? []).filter((d) => d.readability === "readable").map((d) => d.type))];
}

function receiptFor(r: StoredRequest) {
  return {
    confirmationNumber: r.confirmationNumber,
    callbackMessage: r.callbackMessage,
    documentsReceived: documentsReceived(r),
    submittedAtIso: r.submittedAt,
  };
}

function send(res: ServerResponse, status: number, body?: unknown): void {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(body === undefined ? "" : JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString("utf-8");
  return raw ? JSON.parse(raw) : null;
}

const middleware: Connect.NextHandleFunction = async (req, res, next) => {
  const url = req.url ?? "";
  if (!url.startsWith("/api/office/requests")) return next();
  try {
    if (req.method === "GET") {
      const items = [...store.values()].sort((a, b) =>
        (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""),
      );
      return send(res, 200, items);
    }
    if (req.method === "POST") {
      const body = (await readJson(req)) as StoredRequest | null;
      if (!body || typeof body.id !== "string") return send(res, 400, { error: "invalid body" });
      // Idempotent on id: re-submit replaces (FR-031 "retrying never duplicates").
      store.set(body.id, body);
      return send(res, 200, receiptFor(body));
    }
    if (req.method === "DELETE") {
      store.clear();
      return send(res, 204);
    }
    return send(res, 405, { error: "method not allowed" });
  } catch (error) {
    return send(res, 500, { error: (error as Error).message });
  }
};

export function officeStorePlugin(): Plugin {
  return {
    name: "lai-office-store",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
