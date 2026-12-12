import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  // A named crawler uses its own group instead of inheriting the wildcard.
  // Keep restrictions identical. Public noindex pages must remain fetchable.
  const disallow = ["/admin", "/account", "/api/", "/order/", "/es/account", "/es/order/"];
  return {
    rules: ["*", "OAI-SearchBot", "ChatGPT-User"].map(userAgent => ({ userAgent, allow: "/", disallow })),
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
