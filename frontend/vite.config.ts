/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { handleOffice, memoryBackend } from "./server/officeStore.js";

// Static build. The only off-device code is the mock office store (FR-027; Principle IV exception,
// constitution 2.0.0). In production it is the Vercel function in api/office.ts; here the dev and preview
// servers mount the same handler with an in-memory back end (plan R11).
function mockOfficeStore(): Plugin {
  const backend = memoryBackend();
  type Req = AsyncIterable<Uint8Array> & { method?: string; headers: Record<string, string | string[] | undefined> };
  type Res = { statusCode: number; setHeader(name: string, value: string): unknown; end(body: string): unknown };
  const middleware = async (req: Req, res: Res) => {
    const chunks: Uint8Array[] = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
    let offset = 0;
    for (const c of chunks) {
      body.set(c, offset);
      offset += c.length;
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
    const method = req.method ?? "GET";
    const request = new Request("http://localhost/api/office", {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : body,
    });
    const response = await handleOffice(request, backend);
    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(await response.text());
  };
  return {
    name: "mock-office-store",
    configureServer(server) {
      server.middlewares.use("/api/office", (req, res) => void middleware(req as unknown as Req, res as unknown as Res));
    },
    configurePreviewServer(server) {
      server.middlewares.use("/api/office", (req, res) => void middleware(req as unknown as Req, res as unknown as Res));
    },
  };
}

export default defineConfig({
  plugins: [react(), mockOfficeStore()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/unit/**/*.test.ts", "tests/component/**/*.test.tsx"],
  },
});
