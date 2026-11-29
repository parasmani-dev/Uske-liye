import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BodyAtlas } from "../../components/BodyAtlas";
import { defaultLocale, getLocale, isLocale, localeCodes } from "../../i18n/config";
import { getDictionary } from "../../i18n/dictionaries";
import { organIds, structureById } from "../../lib/anatomy-data";
import { initialBodyLayers } from "../../lib/body-anatomy";
import { bodyLayerUrl } from "../../lib/body-atlas-model";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ organ?: string | string[] }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { ui } = await getDictionary(locale);

  return {
    title: `${ui.body.title} | Anatomy4U`,
    description: ui.body.description,
    alternates: {
      canonical: `/${locale}/body`,
      languages: {
        ...Object.fromEntries(localeCodes.map((code) => [code, `/${code}/body`])),
        "x-default": `/${defaultLocale}/body`,
      },
    },
  };
}

export default async function BodyPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { organ } = await searchParams;
  const initialOrgan = organIds.find((id) => id === organ);
  const dictionary = await getDictionary(locale);
  return (
    <>
      {initialBodyLayers.map((layer) => (
        <link key={layer} rel="preload" href={bodyLayerUrl(layer)} as="fetch" crossOrigin="anonymous" fetchPriority="low" />
      ))}
      <link rel="preload" href={structureById.lungs.model} as="fetch" crossOrigin="anonymous" fetchPriority="low" />
      <BodyAtlas key={initialOrgan ?? "heart"} locale={getLocale(locale)} dictionary={dictionary} initialOrgan={initialOrgan} />
    </>
  );
}
