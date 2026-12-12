import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { isLaceDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import ContributionForm from "./ContributionForm";

export const metadata: Metadata = {
  title: "Contribute to the Traveler Collection",
  description: "Suggest a church detail for a lace veil or share a story from your travels with Lace by La Luz.",
};

// Check the studio's delivery options at request time, including in builds
// promoted between preview and production without a rebuild.
export const dynamic = "force-dynamic";

export default function ContributePage() {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-7 pb-20 sm:px-10 sm:pt-10 lg:pb-28">
      <Link href="/traveler" className="inline-flex items-center gap-2 text-xs text-warm-gray hover:text-burgundy">
        <ArrowLeft size={15} aria-hidden="true" />
        Traveler Collection
      </Link>
      <div className="mt-8 grid gap-10 lg:mt-14 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div>
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.24em] text-burgundy">
            Traveling contributors
          </p>
          <h1 className="text-balance text-4xl text-ink sm:text-5xl lg:text-[3.55rem]">
            A note from <em className="whitespace-nowrap text-burgundy">your journey</em>
          </h1>
          <p className="mt-5 max-w-xl leading-7 text-warm-gray">
            What do you remember about a church you visited? A flower by the
            door or the curve of a window might inspire the next veil.
          </p>
          <figure className="mt-9 hidden lg:block">
            <Image
              src="/images/traveler/guadalajara.webp"
              alt="A golden sun embroidered on ivory lace"
              width={758}
              height={502}
              loading="eager"
              sizes="(min-width: 1024px) 412px, 1px"
              className="w-full object-cover"
            />
            <figcaption className="mt-3 text-xs italic text-warm-gray">
              Sun motif study · Guadalajara, México
            </figcaption>
          </figure>
        </div>
        <ContributionForm canSend={isLaceDbConfigured() || isEmailConfigured()} />
      </div>
    </section>
  );
}
