import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Créez gratuitement votre compte candidat ou recruteur sur ZAOKI.",
  alternates: { canonical: "/inscription" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
