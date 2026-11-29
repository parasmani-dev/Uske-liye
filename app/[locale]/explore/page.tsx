import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnatomyApp } from "../../components/AnatomyApp";
import { defaultLocale, getLocale, isLocale, localeCodes } from "../../i18n/config";
import { getDictionary } from "../../i18n/dictionaries";
import { organIds, structureById } from "../../lib/anatomy-data";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ organ?: string | string[] }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    alternates: {
      canonical: `/${locale}/explore`,
      languages: {
        ...Object.fromEntries(localeCodes.map((code) => [code, `/${code}/explore`])),
        "x-default": `/${defaultLocale}/explore`,
      },
    },
  };
}

export default async function ExplorePage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { organ } = await searchParams;
  const initialOrgan = organIds.find((id) => id === organ) ?? "heart";
  const dictionary = await getDictionary(locale);
  return (
    <>
      <link rel="preload" href={structureById[initialOrgan].model} as="fetch" crossOrigin="anonymous" fetchPriority="low" />
      <AnatomyApp key={initialOrgan} locale={getLocale(locale)} dictionary={dictionary} initialOrgan={initialOrgan} />
    </>
  );
}
