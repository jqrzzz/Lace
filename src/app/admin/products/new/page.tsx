import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { isLaceDbConfigured } from "@/lib/db";
import ProductForm from "../ProductForm";

export const dynamic = "force-dynamic";

export default function NewProductPage() {
  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <Link href="/admin/products" className="inline-flex items-center gap-2 text-sm text-warm-gray hover:text-burgundy mb-4">
          <ArrowLeft size={15} /> All products
        </Link>
        <h1 className="text-4xl text-ink mb-2">New product</h1>
        <p className="text-sm text-warm-gray">
          Save a private draft, then add colors and stock before publishing it in the shop.
        </p>
      </div>
      <ProductForm mode="new" demo={!isLaceDbConfigured()} />
    </div>
  );
}
