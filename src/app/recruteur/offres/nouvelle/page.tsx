"use client";

import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { JobForm } from "@/components/job-form";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";

export default function NewJobPage() {
  const { user } = useAuth();
  const router = useRouter();
  const companies = user?.companies ?? [];

  return (
    <>
      <PageHeader title="Nouvelle offre" subtitle="L'offre est enregistrée en brouillon ; vous la soumettrez ensuite à la modération." />
      {companies.length === 0 ? (
        <EmptyState icon={<Building2 className="size-6" />} title="Aucune entreprise" action={<ButtonLink href="/recruteur/entreprise">Créer mon entreprise</ButtonLink>}>
          Enregistrez d&apos;abord votre entreprise pour publier des offres.
        </EmptyState>
      ) : (
        <JobForm companies={companies} onSaved={(job) => router.push(`/recruteur/offres/${job.id}?cree=1`)} />
      )}
    </>
  );
}
