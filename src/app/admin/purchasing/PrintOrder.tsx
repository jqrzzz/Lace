import { purchaseDate, statusLabel, usd, type PurchaseOrder, type PurchaseVariant, type Supplier } from "@/lib/lace/purchasing";
import "./print.css";

export default function PrintOrder({ order, supplier, variants, demo }: {
  order?: PurchaseOrder;
  supplier?: Supplier;
  variants: Map<string, PurchaseVariant>;
  demo: boolean;
}) {
  // Print only the selected PO. Supplier contacts and internal notes stay private.
  if (!order || !supplier) return <p data-purchase-print="">Use Print PO to select one purchase order.</p>;
  return (
    <article data-purchase-print="">
      <header className="flex justify-between items-baseline gap-4 border-b pb-3">
        <span className="font-heading text-2xl">Lace <em>by La Luz</em></span>
        <h1 className="text-3xl">Purchase order</h1>
      </header>
      {demo && <p className="my-4 border p-2 text-center font-bold">SAMPLE · DO NOT FULFILL</p>}
      <div className="my-6">
        <h2 className="text-2xl">{supplier.name}</h2>
        <p>{order.po_number} · {statusLabel[order.status]} · Created {purchaseDate(order.created_at)}</p>
        {order.expected_on && <p>Expected {purchaseDate(order.expected_on)}</p>}
      </div>
      <table className="w-full text-left">
        <thead><tr><th>SKU</th><th>Product and color</th><th>Qty</th><th>Unit cost</th><th>Amount</th></tr></thead>
        <tbody>
          {order.purchase_order_items.map((item) => {
            const v = variants.get(item.variant_id);
            return (
              <tr key={item.variant_id}>
                <td>{item.sku}</td><td>{v && `${v.name} · ${v.color}`}</td>
                <td>{item.quantity}</td><td>{usd(item.unit_cost_cents)}</td><td>{usd(item.quantity * item.unit_cost_cents)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-right font-bold mt-4">Order total (USD) · {usd(order.total_cents)}</p>
    </article>
  );
}
