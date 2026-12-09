import type { Metadata } from "next";
import ProfessionalPortfolio from "./professionalPortfolio";

export const metadata: Metadata = {
  title: "Michael Tahirovic — Professional Portfolio",
  description:
    "Honours BBA & Honours BSc Computer Science portfolio featuring software engineering, automation, infrastructure, operations, and B2B growth work.",
};

export default function ProfessionalPage() {
  return <ProfessionalPortfolio />;
}
