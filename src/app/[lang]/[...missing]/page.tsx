import { notFound } from "next/navigation";

// Keep missing links inside the appropriate storefront layout.
export default function MissingPage() {
  notFound();
}
