import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AtlasHeader } from "../../components/AtlasHeader";
import { AtlasNavigation, type NavigationView } from "../../components/AtlasNavigation";
import { defaultLocale, getLocale, isLocale, localeCodes } from "../../i18n/config";
import { getDictionary } from "../../i18n/dictionaries";
import { buildOrgans } from "../../i18n/merge";
import { organIds } from "../../lib/anatomy-data";

type PageProps = {
  params: Promise<{ locale: string; section: string }>;
  searchParams: Promise<{ organ?: string | string[] }>;
};

function isIndexSection(section: string): section is NavigationView {
  return section === "systems" || section === "lessons" || section === "library";
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, section } = await params;
  if (!isLocale(locale) || !isIndexSection(section)) return {};
  const { ui } = await getDictionary(locale);
  const descriptions = { systems: ui.nav.systemsIntro, lessons: ui.nav.lessonsIntro, library: ui.nav.libraryIntro };

  return {
    title: `${ui.nav[section]} | Anatomy4U`,
    description: descriptions[section],
    alternates: {
      canonical: `/${locale}/${section}`,
      languages: {
        ...Object.fromEntries(localeCodes.map((code) => [code, `/${code}/${section}`])),
        "x-default": `/${defaultLocale}/${section}`,
      },
    },
  };
}

export default async function NavigationPage({ params, searchParams }: PageProps) {
  const { locale, section } = await params;
  if (!isLocale(locale) || !isIndexSection(section)) notFound();
  const { organ } = await searchParams;
  const selectedId = organIds.find((id) => id === organ) ?? "heart";
  const dictionary = await getDictionary(locale);
  const config = getLocale(locale);

  return (
    <main className="app-shell">
      <AtlasHeader locale={config} t={dictionary.ui} view={section} organId={selectedId} />
      <section className="navigation-page" aria-labelledby="navigation-page-title">
        <h1 className="navigation-page-title" id="navigation-page-title">{dictionary.ui.nav[section]}</h1>
        <AtlasNavigation view={section} organs={buildOrgans(dictionary.organs)} locale={config} t={dictionary.ui} />
      </section>
    </main>
  );
}
