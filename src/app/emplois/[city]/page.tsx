import type { Metadata } from "next";
import { JobsListing, listingMetadata } from "@/components/jobs-listing";
import type { ListingParams } from "@/lib/listing";

// Page d'atterrissage indexable (URL attendue par le backend : config/congo.php → seo.paths)
type Props = { params: Promise<{ city: string }>; searchParams: Promise<ListingParams> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { city } = await params;
  return listingMetadata({ ...(await searchParams), city: decodeURIComponent(city) });
}

export default async function Page({ params, searchParams }: Props) {
  const { city } = await params;
  return <JobsListing fixed={{ city: decodeURIComponent(city) }} sp={await searchParams} />;
}
