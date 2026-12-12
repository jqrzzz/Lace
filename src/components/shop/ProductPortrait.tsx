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
  const description = studies.get(slug);
  return (
    <div className={cn("relative overflow-hidden bg-cream", className)}>
      {description ? (
        <>
          <Image
            src={`/images/shop/${slug}.webp`}
            alt={size === "thumbnail" ? "" : `Concept illustration. ${description}.`}
            fill
            sizes={
              size === "thumbnail"
                ? "112px"
                : size === "detail"
                  ? "(min-width: 1024px) 560px, 100vw"
                  : "(min-width: 1024px) 390px, (min-width: 640px) 50vw, 100vw"
            }
            preload={size === "detail"}
            className="object-cover object-top transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
          />
          {size !== "thumbnail" && (
            <span className="absolute bottom-3 left-3 bg-[#fffcf7]/95 px-2.5 py-1 text-[10px] tracking-[0.12em] uppercase text-[#54222c]">
              Concept art
            </span>
          )}
        </>
      ) : (
        <div className={cn("absolute inset-0 grid place-items-center bg-gradient-to-br", gradient)}>
          <div className="absolute inset-0 product-lace opacity-50" />
          <Image src="/brand/rosette.svg" width={90} height={90} alt="" className="w-1/4 opacity-60" />
        </div>
      )}
    </div>
  );
}
