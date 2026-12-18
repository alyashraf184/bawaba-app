import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchWithLimit, fetchWithTimeout } from "./fetch-timeout";

function hangingFetch() {
  return vi.fn(
    (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      }),
  );
}

describe("fetchWithTimeout", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives up on a request that hangs", async () => {
    vi.stubGlobal("fetch", hangingFetch());
    await expect(fetchWithLimit(20)("https://db.example/rest/v1/x")).rejects.toThrow(
      expect.objectContaining({ name: "TimeoutError" }),
    );
  });

  it("still honours the caller's own abort signal", async () => {
    vi.stubGlobal("fetch", hangingFetch());
    const controller = new AbortController();
    const request = fetchWithTimeout("https://db.example/rest/v1/x", { signal: controller.signal });
    controller.abort(new Error("caller aborted"));
    await expect(request).rejects.toThrow("caller aborted");
  });

  it("passes the request through unchanged otherwise", async () => {
    const ok = vi.fn(async () => new Response("ok"));
    vi.stubGlobal("fetch", ok);
    const response = await fetchWithTimeout("https://db.example/x", { method: "POST", body: "b" });
    expect(await response.text()).toBe("ok");
    expect(ok).toHaveBeenCalledWith(
      "https://db.example/x",
      expect.objectContaining({ method: "POST", body: "b", signal: expect.any(AbortSignal) }),
    );
  });
});
