import Image from "next/image";
import { cn } from "@/lib/utils";

// These studies illustrate the silhouette. They are not color-specific samples.
const studies = new Map([
  ["grace-veil", "Scalloped lace framing the face"],
  ["rosa-veil", "Rose motifs on a sheer veil"],
  ["serena-veil", "A long lace veil draped down the back"],
  ["luz-veil", "A fine lace edge on sheer white tulle"],
  ["esperanza-veil", "Gold thread tracing an ornate lace border"],
  ["hermosa-veil", "Large embroidered flowers on a mantilla"],
]);

export function productPortraitPath(slug: string): string | undefined {
  return studies.has(slug) ? `/images/shop/${slug}.webp` : undefined;
}

interface ProductPortraitProps {
  slug: string;
  gradient: string;
  className?: string;
  size?: "thumbnail" | "card" | "detail";
}

export default function ProductPortrait({
  slug,
  gradient,
  className,
  size = "card",
}: ProductPortraitProps) {
  const src = productPortraitPath(slug);
  return (
    <div className={cn("relative overflow-hidden bg-cream", className)}>
      {src ? (
        <Image
          src={src}
          alt={size === "thumbnail" ? "" : `Concept illustration. ${studies.get(slug)}.`}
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
