import Image from "next/image";
import type { OrderFull } from "@/lib/lace/types";
import { formatAddress } from "@/lib/lace/order-fulfillment";
import "./packing.css";

export default function PackingSlip({ order, demo }: { order: OrderFull; demo: boolean }) {
  return (
    <article data-packing-slip="">
      <header className="flex justify-between gap-6 items-center border-b pb-5">
        <Image src="/brand/lace-by-la-luz.svg" loading="eager" width={170} height={53} alt="Lace by La Luz" />
        <div className="text-right">
          <h1 className="font-heading text-3xl">Packing slip</h1>
          <p>{order.order_number} · {order.created_at.slice(0, 10)}</p>
        </div>
      </header>
      {demo && <p className="my-6 border py-2 font-bold text-center">SAMPLE ORDER · DO NOT SHIP</p>}
      <h2 className="mt-7 mb-1 text-xs uppercase tracking-wider">Ship to</h2>
      <p className="whitespace-pre-line">{formatAddress(order.shipping_address)}</p>
      <table className="w-full my-8 text-left">
        <thead className="border-b text-xs uppercase tracking-wider">
          <tr><th>Item</th><th>Color</th><th>SKU</th><th className="text-right">Qty</th></tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className="border-b break-inside-avoid">
              <td>{item.name}</td>
              <td>{item.variant_name || "—"}</td>
              <td>{item.sku || "—"}</td>
              <td className="text-right">{item.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {order.is_gift && (
        <section className="break-inside-avoid mb-8">
          <h2 className="text-xs uppercase tracking-wider">{order.gift_note ? "A note for you" : "A gift for you"}</h2>
          {order.gift_note && <p className="font-heading italic text-2xl mt-2">{order.gift_note}</p>}
        </section>
      )}
      <p className="border-t pt-4 text-sm">For every veil purchased, we give one to a sister in need.</p>
    </article>
  );
}
