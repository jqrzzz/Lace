import { formatAddress } from "@/lib/lace/order-fulfillment";
import { pickList, type Shipment } from "@/lib/lace/shipping-batch";

export type DocumentKind = "pick" | "slips" | "addresses";

function PaperHeader({ title, demo }: { title: string; demo: boolean }) {
  return (
    <header>
      <div className="flex items-center justify-between gap-4 border-b pb-4">
        <span className="font-heading text-2xl">Lace <em>by La Luz</em></span>
        <h1 className="text-3xl">{title}</h1>
      </div>
      {demo && <p className="my-3 border py-2 text-center font-bold">SAMPLE · DO NOT SHIP</p>}
    </header>
  );
}

export default function PrintBatch({ orders, demo, kind }: {
  orders: Shipment[];
  demo: boolean;
  kind: DocumentKind;
}) {
  return (
    <div data-shipping-print="">
      {!orders.length ? (
        <p>Select ready orders in Shipping to print a batch.</p>
      ) : kind === "pick" ? (
        <>
          <PaperHeader title="Pick list" demo={demo} />
          <p className="my-5">{orders.length} order{orders.length !== 1 && "s"} · Private working copy</p>
          <table>
            <thead><tr><th>SKU</th><th>Item and color</th><th>Order breakdown</th><th>Pick</th></tr></thead>
            <tbody>
              {pickList(orders).map(row => (
                <tr key={row.sku}>
                  <td>{row.sku}</td>
                  <td>{[...row.descriptions].join(" / ")}</td>
                  <td>{[...row.destinations].map(([number, qty]) => <p key={number}>{number} × {qty}</p>)}</td>
                  <td><span className="mr-2 inline-block size-3 border" />{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : kind === "slips" ? orders.map(order => (
        <article key={order.id}>
          <PaperHeader title="Packing slip" demo={demo} />
          <p className="my-5">{order.number} · {order.placed.slice(0, 10)}</p>
          <h2 className="text-xl">Ship to</h2>
          <p className="mt-1 mb-8 whitespace-pre-line">{formatAddress(order.address)}</p>
          <table>
            <thead><tr><th>Item</th><th>Color</th><th>SKU</th><th>Qty</th></tr></thead>
            <tbody>
              {order.items.map((item, i) => (
                <tr key={i}><td>{item.name}</td><td>{item.variant_name}</td><td>{item.sku}</td><td>{item.quantity}</td></tr>
              ))}
            </tbody>
          </table>
          {order.gift && (
            <div className="mt-7 break-inside-avoid">
              <h2 className="text-xl">{order.note ? "A note for you" : "A gift for you"}</h2>
              <p className="mt-2 whitespace-pre-line">{order.note}</p>
            </div>
          )}
          <p className="mt-8 border-t pt-4">For every veil purchased, we give one to a sister in need.</p>
        </article>
      )) : (
        <div className="grid grid-cols-2 gap-3">
          {orders.map(order => (
            <section key={order.id} className="break-inside-avoid border border-dashed p-5">
              <small>{order.number} · {demo ? "SAMPLE · DO NOT SHIP" : "Postage required"}</small>
              <p className="mt-3 whitespace-pre-line text-base">{formatAddress(order.address)}</p>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
