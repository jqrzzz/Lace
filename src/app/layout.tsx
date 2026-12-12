import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "./globals.css";
import "./studio.css";
import "./atelier.css";
import ShellWrapper from "@/components/layout/ShellWrapper";
import CursorGlow from "@/components/ui/CursorGlow";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";
import { ToastProvider } from "@/components/ui/Toast";
import Analytics from "@/components/layout/Analytics";

// Runs synchronously in <head> before paint — prevents a flash of the wrong
// theme. Reads the saved preference from localStorage, falling back to the
// system color scheme.
const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var m=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(!t&&m)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

// Decide before first paint. When scripts or storage are unavailable the
// storefront stays visible. CSS also ends the intro without hydration.
const introScript = `(function () {
  try {
    if (location.pathname !== "/" || location.hash ||
        !matchMedia("(prefers-reduced-motion: no-preference)").matches ||
        sessionStorage.getItem("lace-intro")) return;
    sessionStorage.setItem("lace-intro", "1");
    document.documentElement.dataset.intro = "opening";
  } catch {}
})();`;

export const metadata: Metadata = {
  title: {
    default: "Lace by La Luz | Elegant Veils, Shared with Purpose",
    template: "%s | Lace by La Luz",
  },
  description:
    "Handcrafted lace veils rooted in beauty, reverence, and sisterhood. Buy one, give one — every purchase gifts a veil to a sister in need.",
  keywords: [
    "lace veils",
    "church veils",
    "mantilla",
    "chapel veil",
    "buy one give one",
    "La Luz del Mundo",
    "Bali lace",
  ],
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://lacebylaluz.com"
  ),
  openGraph: {
    title: "Lace by La Luz | Elegant Veils, Shared with Purpose",
    description:
      "Handcrafted lace veils rooted in beauty, reverence, and sisterhood. Buy one, give one.",
    siteName: "Lace by La Luz",
    type: "website",
    locale: "en_US",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lace by La Luz | Elegant Veils, Shared with Purpose",
    description:
      "Handcrafted lace veils rooted in beauty, reverence, and sisterhood. Buy one, give one.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="min-h-screen flex flex-col bg-ivory text-charcoal antialiased">
        {/* Skip-to-content link for keyboard / screen-reader users */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-full focus:bg-burgundy focus:text-white focus:text-sm focus:shadow-lg"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <ToastProvider>
            <CursorGlow />
            <AuthProvider>
              <ShellWrapper>{children}</ShellWrapper>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>

        {/* Analytics — skips /admin/* so mom's daily console use stays out. */}
        {process.env.NEXT_PUBLIC_GA_ID && (
          <Analytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        )}
      </body>
    </html>
  );
}
