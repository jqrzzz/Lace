const descriptions = {
  400: "Check the request fields.",
  401: "A valid studio access key is required.",
  403: "The key does not grant this permission.",
  404: "Unknown report.",
  409: "This request ID is already in use.",
  413: "Request too large.",
  415: "Send JSON in UTF-8.",
  429: "Too many requests. Try again in one minute.",
  503: "Studio records are unavailable. Check the connection and try again.",
} as const;

export function studioResponse(payload: unknown, status = 200) {
  return Response.json(payload, {
    status, headers: {
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
      Vary: "Authorization",
      ...(status === 401 ? { "WWW-Authenticate": 'Bearer realm="Lace studio"' } : {}),
      ...(status === 429 ? { "Retry-After": "60" } : {}),
    },
  });
}

export function studioError(status: keyof typeof descriptions) {
  return studioResponse({ error: descriptions[status] }, status);
}
