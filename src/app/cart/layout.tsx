import { privateMetadata } from "@/lib/seo";

export const metadata = privateMetadata("Shopping cart");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
