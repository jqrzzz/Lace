import type { Metadata } from "next";
import { ContributeBand } from "@/components/traveler/Collection";
import SavedDesigns from "./SavedDesigns";

export const metadata: Metadata = {
  title: "My Traveler Passport",
  robots: { index: false },
};

export default function PassportPage() {
  return (
    <>
      <SavedDesigns />
      <ContributeBand />
    </>
  );
}
