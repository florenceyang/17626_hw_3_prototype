// Feature 002: Vercel-compatible serverless handler for the mock office store.
// Mirrors frontend/server/officeStorePlugin.ts. The data lives in a module-level
// Map; cold starts reset it, which is explicitly accepted in
// docs/a4/quality-requirement.md §5 (mock, no real persistence).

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

const store = new Map<string, StoredRequest>();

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

// Minimal Request/Response handler. Works on Vercel's "Edge" and Node runtimes.
export default async function handler(request: Request): Promise<Response> {
  const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
  try {
    if (request.method === "GET") {
      const items = [...store.values()].sort((a, b) =>
        (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""),
      );
      return new Response(JSON.stringify(items), { status: 200, headers });
    }
    if (request.method === "POST") {
      const body = (await request.json()) as StoredRequest;
      if (!body || typeof body.id !== "string") {
        return new Response(JSON.stringify({ error: "invalid body" }), { status: 400, headers });
      }
      store.set(body.id, body);
      return new Response(JSON.stringify(receiptFor(body)), { status: 200, headers });
    }
    if (request.method === "DELETE") {
      store.clear();
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify({ error: "method not allowed" }), { status: 405, headers });
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), { status: 500, headers });
  }
}

export const config = { runtime: "edge" };
