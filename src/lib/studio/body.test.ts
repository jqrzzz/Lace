import { describe, expect, it } from "vitest";
import { readStudioBody } from "./body";

function request(body: BodyInit, headers: Record<string, string> = {}) {
  return new Request("https://store.example", {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body, duplex: "half",
  } as RequestInit);
}

describe("bounded studio JSON", () => {
  it("reads a UTF-8 character split across chunks and accepts a charset parameter", async () => {
    const bytes = new TextEncoder().encode('{"title":"Bogotá"}');
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(bytes.slice(0, -3));
        controller.enqueue(bytes.slice(-3));
        controller.close();
      },
    });
    expect(await readStudioBody(request(stream, { "content-type": "Application/JSON; charset=utf-8" })))
      .toEqual({ ok: true, value: { title: "Bogotá" } });
  });

  it("bounds declared and actual bytes even without a trustworthy length", async () => {
    const atLimit = JSON.stringify("a".repeat(16382));
    expect((await readStudioBody(request(atLimit))).ok).toBe(true);
    expect(await readStudioBody(request("{}", { "content-length": "16385" }))).toEqual({ ok: false, status: 413 });
    const tooLarge = JSON.stringify("é".repeat(8192));
    expect(await readStudioBody(request(tooLarge, { "content-length": "2" }))).toEqual({ ok: false, status: 413 });
  });

  it("rejects malformed bytes, empty or invalid JSON and unexpected media types", async () => {
    for (const body of ["", "{", new Uint8Array([34, 255, 34])]) {
      expect(await readStudioBody(request(body))).toEqual({ ok: false, status: 400 });
    }
    expect(await readStudioBody(request("{}", { "content-type": "text/plain" }))).toEqual({ ok: false, status: 415 });
    expect(await readStudioBody(request("{}", { "content-encoding": "gzip" }))).toEqual({ ok: false, status: 415 });
  });
});
