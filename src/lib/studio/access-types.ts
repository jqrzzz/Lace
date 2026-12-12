// Shared with the browser. Never put credential values on a StudioKey.
export const studioScopes = ["operations", "restock", "sales", "drafts", "finance", "workflow"] as const;
export type StudioScope = typeof studioScopes[number];

export interface StudioKey {
  id: string;
  name: string;
  prefix: string;
  scopes: StudioScope[];
  created_at: string;
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export function validScopes(input: unknown): input is StudioScope[] {
  return Array.isArray(input) && input.length > 0 && input.length <= studioScopes.length &&
    input.every(scope => studioScopes.includes(scope)) && new Set(input).size === input.length;
}

export function validKeyName(name: unknown): name is string {
  return typeof name === "string" && !!name.trim() && name.length <= 64 &&
    !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|lace_sk_/iu.test(name);
}

export function studioId(id: unknown): id is string {
  return typeof id === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
}
