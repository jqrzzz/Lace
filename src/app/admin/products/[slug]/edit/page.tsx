import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { readCatalog } from "@/lib/lace/catalog-data";
import ProductForm from "../../ProductForm";
import VariantStock from "../../VariantStock";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { products, demo } = await readCatalog(slug);
  const product = products[0];
  if (!product) notFound();

  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <Link href="/admin/products" className="inline-flex items-center gap-2 text-sm text-warm-gray hover:text-burgundy mb-4">
          <ArrowLeft size={15} /> All products
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl text-ink break-words">{product.name}</h1>
          {product.active && (
            <Link className="inline-flex items-center gap-2 text-burgundy text-sm" href={`/product/${product.slug}`}>
              View in shop <ExternalLink size={15} />
            </Link>
          )}
        </div>
        <p className="text-sm text-warm-gray mt-2">
          {demo ? "Read-only demo. The quantities and SKUs below are examples." :
            product.active ? "Published in the shop." : "Hidden from the shop until you publish."}
        </p>
      </header>
      <VariantStock product={product} demo={demo} />
      <ProductForm mode="edit" initial={product} demo={demo} />
    </div>
  );
}
