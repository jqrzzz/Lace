import { privateMetadata } from "@/lib/seo";
import AccountShell from "./AccountShell";

export const metadata = privateMetadata("Your account");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
