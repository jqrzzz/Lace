"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { studyFor } from "@/lib/veil-images";
import { useLocale } from "@/components/LocaleProvider";

export interface ProductPortraitProps {
  slug: string;
  gradient: string;
  color?: string;
  className?: string;
  size?: "thumbnail" | "card" | "detail";
}

export default function ProductPortrait({
  slug, color,
  gradient,
  className,
  size = "card",
}: ProductPortraitProps) {
  const lang = useLocale();
  const study = studyFor(slug, color);
  return (
    <div className={cn("relative overflow-hidden bg-cream", className)}>
      {study ? (
        <Image
          src={study.src}
          alt={size === "thumbnail" ? "" : study.alt(lang)}
          fill
          sizes={
            size === "thumbnail"
              ? "112px"
              : size === "detail"
                ? "(min-width: 1024px) 560px, 100vw"
                : "(min-width: 1660px) 480px, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
          }
          preload={size === "detail"}
          className="object-cover object-top transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
        />
      ) : (
        <div className={cn("absolute inset-0 grid place-items-center bg-gradient-to-br", gradient)}>
          <div className="absolute inset-0 product-lace opacity-50" />
          <Image src="/brand/rosette.svg" width={90} height={90} alt="" className="w-1/4 opacity-60" />
        </div>
      )}
    </div>
  );
}
