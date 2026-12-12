import { describe, expect, it } from "vitest";
import { returnPath } from "./return-path";

describe("Sign-in return paths", () => {
  it("keeps customers in the chosen storefront and preserves the admin path", () => {
    expect(returnPath(null, "en")).toBe("/account");
    expect(returnPath(null, "es")).toBe("/es/account");
    expect(returnPath("/account/orders", "es")).toBe("/es/account/orders");
    expect(returnPath("/es/account/orders", "es")).toBe("/es/account/orders");
    expect(returnPath("/admin/chat", "es")).toBe("/admin/chat");
    expect(returnPath("/product/grace-veil?color=Ivory", "es")).toBe("/es/product/grace-veil?color=Ivory");
  });

  it.each(["https://example.com", "//example.com", "/\\example.com", "/..//example.com"])(
    "uses the local account page for an invalid return path %s",
    (next) => {
      expect(returnPath(next, "en")).toBe("/account");
      expect(returnPath(next, "es")).toBe("/es/account");
    },
  );
});
