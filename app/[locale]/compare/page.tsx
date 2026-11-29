import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AtlasCompare } from "../../components/AtlasCompare";
import { defaultLocale, getLocale, isLocale, localeCodes } from "../../i18n/config";
import { getDictionary } from "../../i18n/dictionaries";
import { buildOrgans } from "../../i18n/merge";
import { organStructures, structureById } from "../../lib/anatomy-data";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ organ?: string | string[]; with?: string | string[] }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { ui } = await getDictionary(locale);

  return {
    title: `${ui.nav.compare} | Anatomy4U`,
    description: ui.compare.intro,
    alternates: {
      canonical: `/${locale}/compare`,
      languages: {
        ...Object.fromEntries(localeCodes.map((code) => [code, `/${code}/compare`])),
        "x-default": `/${defaultLocale}/compare`,
      },
    },
  };
}

export default async function ComparePage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { organ, with: reference } = await searchParams;
  const first = organStructures.find(({ id }) => id === organ) ?? structureById.heart;
  const second = organStructures.find(({ id }) => id === reference && id !== first.id);
  const firstId = first.id;
  const secondId = second?.id ?? first.comparisonId;
  const dictionary = await getDictionary(locale);

  return (
    <AtlasCompare
      key={`${firstId}:${secondId}`}
      locale={getLocale(locale)}
      t={dictionary.ui}
      organs={buildOrgans(dictionary.organs)}
      firstId={firstId}
      secondId={secondId}
    />
  );
}
