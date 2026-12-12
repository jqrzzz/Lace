import { privateMetadata } from "@/lib/seo";
import { ContributeBand } from "@/components/traveler/Collection";
import SavedDesigns from "./SavedDesigns";

export const metadata = privateMetadata("My Traveler Passport");

export default function PassportPage() {
  return (
    <>
      <SavedDesigns />
      <ContributeBand />
    </>
  );
}
