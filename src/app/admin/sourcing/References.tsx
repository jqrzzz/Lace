import { ArrowUpRight } from "lucide-react";

const sources = [
  ["Raschel lace", "https://fabricwholesaledirect.com/products/raschel-lace-fabric",
    "Fabric Wholesale Direct · $3.99/yd, 58–60 in, polyester, 45 GSM. Essentials uses that rate. Verify color availability."],
  ["Bouquet Chantilly", "https://fabricwholesaledirect.com/products/bouquet-chantilly-lace-fabric",
    "Fabric Wholesale Direct · $14.99 per 3 m pack, 59–60 in, nylon, 100 GSM. Signature and Traveler use this rate. Check scallops and pattern repeat. Limited allows $21 per pack for metallic detail as a working estimate."],
  ["Motif embroidery", "https://threadlogic.com/pages/frequently-asked-questions",
    "Thread Logic · $50 setup and $6 per additional logo placement on apparel. Traveler assumes one motif per veil. Ask for a lace-specific quote, digitizing, backing and any small-order fees."],
  ["Card processing", "https://stripe.com/pricing",
    "Stripe · 2.9% + $0.30 per successful domestic card payment at standard US rates."],
  ["US postage", "https://www.usps.com/ship/ground-advantage.htm",
    "USPS Ground Advantage · $8.40 starting retail rate. Check zone, weight and commercial discounts."],
] as const;

export default function References() {
  return (
    <section className="border-t border-border pt-6">
      <h2 className="text-3xl">What to verify before buying</h2>
      <p className="mt-2 mb-4 leading-relaxed text-sm max-w-3xl text-warm-gray">
        US public benchmarks reviewed December 12, 2026. These products are comparisons only. Request swatches,
        confirm fiber content and origin, and test both scalloped edges, drape, snagging and washing on a finished sample.
      </p>
      <dl className="grid sm:grid-cols-2 gap-x-8">
        {sources.map(([name, url, note]) => (
          <div key={name} className="py-3 border-t border-border">
            <dt><a href={url} target="_blank" rel="noopener noreferrer"
              className="text-sm text-burgundy font-medium inline-flex gap-1 items-center underline underline-offset-4">
              {name}<ArrowUpRight size={14} aria-hidden /><span className="sr-only"> (opens a new tab)</span>
            </a></dt>
            <dd className="mt-1 text-[13px] text-warm-gray leading-relaxed">{note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[13px] leading-relaxed text-warm-gray">
        For the 19 mm pendant, request a sample and a written quote for each finish. Ask for the base metal, plating, skin-contact documentation, weight, edge polish, tooling, engraving and minimum lot. Check both eyelets for sharp edges. Test that the reinforced hem hangs straight and stays smooth after washing. Reject any sample that snags, stains the lace or pulls loose.
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-warm-gray">
        Other inputs are estimates. Verify the cut, loss, labor, freight, duty, packaging and full cost of the delivered gift before approving a run.
      </p>
    </section>
  );
}
