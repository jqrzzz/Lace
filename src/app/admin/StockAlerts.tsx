"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Box } from "lucide-react";
import { useReceivedUnits } from "./useDemoReceipts";
import styles from "./Overview.module.css";

type Props = {
  stock: { id: string; name: string; slug: string; color: string; stock: number; sku: string; threshold: number }[];
  demo: boolean;
};

function useAlerts({ stock, demo }: Props) {
  const received = useReceivedUnits(demo);
  return stock.map(v => ({ ...v, stock: v.stock + received(v.sku) }))
    .filter(v => v.stock <= v.threshold).sort((a,b) => a.stock - b.stock);
}

export function StockTile({ stock, demo }: { stock?: Props["stock"]; demo: boolean }) {
  const alerts = useAlerts({ stock: stock ?? [], demo });
  return (
    <Link className={styles.tile} href="/admin/inventory">
      <span><Box size={18}/>Stock alerts</span>
      <strong data-unavailable={!stock}>{stock ? alerts.length : "Unavailable"}</strong>
      <ArrowUpRight size={17}/>
    </Link>
  );
}

export function StockAlerts(props: Props) {
  const alerts = useAlerts(props);
  return (
    <section className={styles.surface}>
      <div className={styles.head}>
        <h2>Stock alerts</h2>
        <Link href="/admin/inventory" className={styles.link}>Inventory <ArrowRight size={15}/></Link>
      </div>
      <p className={styles.note}>Active colors at or below their stock threshold</p>
      <div className={styles.rows}>
        {alerts.slice(0, 5).map(item => (
          <Link className={styles.row} key={item.id} href={"/admin/products/" + encodeURIComponent(item.slug) + "/edit"}>
            <span>{item.name}<small>{item.color}</small></span>
            <span className={item.stock ? "text-amber-900" : "text-red-700"}>
              {item.stock ? item.stock + " left" : "Out of stock"}
            </span>
            <ArrowUpRight size={16}/>
          </Link>
        ))}
        {!alerts.length && <p className={styles.note}>No stock alerts.</p>}
      </div>
    </section>
  );
}
