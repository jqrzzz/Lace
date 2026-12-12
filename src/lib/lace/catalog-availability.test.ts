import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRODUCTS } from "@/lib/products";
import { getProductBySlug, listProducts } from "./queries";

describe("Public catalog snapshots", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://lace.invalid");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ message: "Unavailable" }, { status: 400 })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("rejects failed live reads instead of publishing a sample catalog or false 404", async () => {
    await expect(listProducts()).rejects.toThrow("store catalog");
    await expect(getProductBySlug(PRODUCTS[0].slug)).rejects.toThrow("requested veil");
  });

  it("accepts an empty live catalog and a genuinely missing product", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([])));
    expect(await listProducts()).toEqual([]);
    expect(await getProductBySlug(PRODUCTS[0].slug)).toBeNull();
  });
});
