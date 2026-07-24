import { env } from "cloudflare:workers";
import {
  createExecutionContext,
  waitOnExecutionContext,
} from "cloudflare:test";
import { describe, it, expect } from "vitest";

// Import the Worker so we can unit test its fetch handler directly.
import worker from "../src/index.js";

const IncomingRequest = Request;

describe("simple-worker-alpha", () => {
  it("returns 404 for unknown routes", async () => {
    const request = new IncomingRequest("https://example.com/nope");
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    expect(response.status).toBe(404);
  });

  it("rejects POST /save with no value", async () => {
    const request = new IncomingRequest("https://example.com/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    expect(response.status).toBe(400);
  });

  it("saves a value via JSON body and lists it back", async () => {
    const saveRequest = new IncomingRequest("https://example.com/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: "hello test" }),
    });
    const saveCtx = createExecutionContext();
    const saveResponse = await worker.fetch(saveRequest, env, saveCtx);
    await waitOnExecutionContext(saveCtx);
    expect(saveResponse.status).toBe(200);

    const listRequest = new IncomingRequest("https://example.com/entries");
    const listCtx = createExecutionContext();
    const listResponse = await worker.fetch(listRequest, env, listCtx);
    await waitOnExecutionContext(listCtx);
    expect(listResponse.status).toBe(200);

    const entries = await listResponse.json();
    expect(entries.some((entry) => entry.value === "hello test")).toBe(true);
  });

  it("saves a value via raw text body", async () => {
    const request = new IncomingRequest("https://example.com/save", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "raw text value",
    });
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    expect(response.status).toBe(200);
  });

  it("enforces SAVE_TOKEN auth when configured", async () => {
    const request = new IncomingRequest("https://example.com/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: "should be blocked" }),
    });
    const ctx = createExecutionContext();
    const response = await worker.fetch(
      request,
      { ...env, SAVE_TOKEN: "test-secret" },
      ctx,
    );
    await waitOnExecutionContext(ctx);
    expect(response.status).toBe(401);
  });

  it("allows POST /save with a correct SAVE_TOKEN", async () => {
    const request = new IncomingRequest("https://example.com/save", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer test-secret",
      },
      body: JSON.stringify({ value: "authed value" }),
    });
    const ctx = createExecutionContext();
    const response = await worker.fetch(
      request,
      { ...env, SAVE_TOKEN: "test-secret" },
      ctx,
    );
    await waitOnExecutionContext(ctx);
    expect(response.status).toBe(200);
  });
});
