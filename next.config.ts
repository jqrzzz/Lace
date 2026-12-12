import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async headers() {
    const sources = process.env.VERCEL_ENV === "preview" ? ["/:path*"] : [
      "/admin/:path*", "/account/:path*", "/api/:path*", "/order/:path*",
      "/login", "/cart", "/traveler/passport",
    ];
    return sources.map(source => ({
      source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
};

export default nextConfig;
