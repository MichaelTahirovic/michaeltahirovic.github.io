import type { Metadata } from "next";
import { Libre_Baskerville, Neuton } from "next/font/google";
import ProfessionalPortfolio from "./professionalPortfolio";

const neuton = Neuton({
  variable: "--font-neuton",
  weight: ["300", "400", "700"],
  subsets: ["latin"],
});

const libreBaskerville = Libre_Baskerville({
  variable: "--font-libre-baskerville",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Michael Tahirovic — Professional Portfolio",
  description:
    "Honours BBA & Honours BSc Computer Science portfolio featuring software engineering, automation, infrastructure, operations, and B2B growth work.",
};

export default function ProfessionalPage() {
  return (
    <div className={`${neuton.variable} ${libreBaskerville.variable} prof-page`}>
      <ProfessionalPortfolio />
    </div>
  );
}
