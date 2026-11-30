import { handleOffice, memoryBackend, redisBackend } from "../server/officeStore.js";

// Vercel function: the mock office store (FR-027; Principle IV exception, constitution 2.0.0). SIMULATED.
// With an Upstash Redis store attached to the Vercel project, requests persist across instances.
// Without one, they live in this instance's memory only (fine for a short demo, lost on cold start).
const env = (globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
const backend = url && token ? redisBackend(url, token) : memoryBackend();

export async function POST(request: Request): Promise<Response> {
  return handleOffice(request, backend);
}
