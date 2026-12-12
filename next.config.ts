import type { NextConfig } from "next";

// Serve both languages from [lang] while preserving existing English URLs.
// Explicit storefront routes leave /api, /admin, metadata and assets untouched.
const routes = [
  "/craft/:path*", "/lookbook/:path*", "/gift/:path*", "/design/:path*", "/impact/:path*", "/shop", "/product/:path*", "/traveler/:path*", "/journal/:path*",
  "/story", "/founder", "/mission", "/journey", "/centennial", "/faq",
  "/contact", "/press", "/returns", "/wholesale", "/privacy", "/terms",
  "/login", "/cart", "/order/:path*", "/account/:path*",
];

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [{ source: "/en/:path*", destination: "/:path*", permanent: true }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/en" },
        ...routes.map(source => ({ source, destination: "/en" + source })),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    const privatePages = ["/account/:path*", "/order/:path*", "/login", "/cart", "/traveler/passport"];
    const sources = process.env.VERCEL_ENV === "preview" ? ["/:path*"] : [
      "/admin/:path*", "/api/:path*", ...privatePages, ...privatePages.map(path => "/es" + path),
    ];
    return sources.map(source => ({
      source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
};

export default nextConfig;
