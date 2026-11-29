import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { JobsListing, listingMetadata } from "@/components/jobs-listing";
import { listingHref, type ListingParams } from "@/lib/listing";

type Props = { searchParams: Promise<ListingParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return listingMetadata(await searchParams);
}

export default async function JobsPage({ searchParams }: Props) {
  const sp = await searchParams;
  // /offres?city=brazzaville → /emplois/brazzaville (URL canonique de la page d'atterrissage)
  const target = listingHref(sp);
  if (!target.startsWith("/offres?") && target !== "/offres") permanentRedirect(target);
  return <JobsListing sp={sp} />;
}
