const limit = 16 * 1024;

type Result = { ok: true; value: unknown } | { ok: false; status: 400 | 413 | 415 };

// Bound the bytes actually received, including chunked requests. Callers
// validate the decoded JSON against the schema of their own operation.
export async function readStudioBody(req: Request): Promise<Result> {
  const media = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  const encoding = req.headers.get("content-encoding")?.trim().toLowerCase();
  if (media !== "application/json" || (encoding && encoding !== "identity")) {
    return { ok: false, status: 415 };
  }
  if (Number(req.headers.get("content-length")) > limit) return { ok: false, status: 413 };
  if (!req.body || req.bodyUsed || req.body.locked) return { ok: false, status: 400 };

  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let json = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        void reader.cancel().catch(() => {});
        return { ok: false, status: 413 };
      }
      json += decoder.decode(value, { stream: true });
    }
    return { ok: true, value: JSON.parse(json + decoder.decode()) };
  } catch {
    return { ok: false, status: 400 };
  } finally {
    reader.releaseLock();
  }
}
