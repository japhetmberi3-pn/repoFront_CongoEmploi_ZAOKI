import type { Metadata } from "next";
import { PricingGate } from "./pricing-gate";

// Tarifs réservés aux recruteurs : jamais indexés, et chargés seulement après vérification du compte
export const metadata: Metadata = {
  title: "Formules recruteurs",
  robots: { index: false, follow: false },
};

export default function PricingPage() {
  return <PricingGate />;
}
