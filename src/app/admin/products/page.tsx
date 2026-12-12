import { readCatalog } from "@/lib/lace/catalog-data";
import CatalogList from "./CatalogList";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const catalog = await readCatalog();
  return <CatalogList {...catalog} />;
}
