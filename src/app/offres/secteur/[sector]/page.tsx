import type { Metadata } from "next";
import { JobsListing, listingMetadata } from "@/components/jobs-listing";
import type { ListingParams } from "@/lib/listing";

// Page d'atterrissage indexable (URL attendue par le backend : config/congo.php → seo.paths)
type Props = { params: Promise<{ sector: string }>; searchParams: Promise<ListingParams> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { sector } = await params;
  return listingMetadata({ ...(await searchParams), sector: decodeURIComponent(sector) });
}

export default async function Page({ params, searchParams }: Props) {
  const { sector } = await params;
  return <JobsListing fixed={{ sector: decodeURIComponent(sector) }} sp={await searchParams} />;
}
