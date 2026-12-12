"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { localize } from "@/lib/i18n";
import { useLocale } from "./LocaleProvider";

// Localize the route only. Keep anchors, query values and external
// destinations intact, particularly catalog color values and mailto links.
export default function StoreLink({ href, ...props }: ComponentProps<typeof Link>) {
  const lang = useLocale();
  const target = typeof href === "string" ? localize(href, lang)
    : href.pathname && !href.hostname && !href.host && !href.protocol
      ? { ...href, pathname: localize(href.pathname, lang) }
      : href;
  return <Link href={target} {...props} />;
}
