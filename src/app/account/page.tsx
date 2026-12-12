import Link from "next/link";

export default function AccountPage() {
  return (
    <>
      <div className="mb-8 grid gap-8 border-b border-border pb-10 sm:grid-cols-2 sm:gap-14">
        <section>
          <h2 className="font-heading text-3xl">Orders</h2>
          <p className="mt-3 mb-2 leading-relaxed text-warm-gray">
            Review your purchases, order status and totals, including the
            number of veils set aside for giving.
          </p>
          <Link href="/account/orders" className="studio-link underline underline-offset-4">
            View your orders
          </Link>
        </section>
        <section>
          <h2 className="font-heading text-3xl">Veils Gifted</h2>
          <p className="mt-3 mb-2 leading-relaxed text-warm-gray">
            For every veil you buy, we set aside one for another woman.
            Local church leaders help us reach her.
          </p>
          <Link href="/mission#giving" className="studio-link underline underline-offset-4">
            How giving works
          </Link>
        </section>
      </div>
      <Link href="/shop" className="studio-button">Shop Veils</Link>
    </>
  );
}
