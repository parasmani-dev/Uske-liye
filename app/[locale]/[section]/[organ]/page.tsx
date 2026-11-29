import { ArrowLeft, ArrowRight, PersonStanding } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AtlasHeader } from "../../../components/AtlasHeader";
import { OrganLearningContent } from "../../../components/OrganLearningContent";
import { defaultLocale, getLocale, isLocale, localeCodes } from "../../../i18n/config";
import { getDictionary, getLesson, getSystem } from "../../../i18n/dictionaries";
import { buildOrgans } from "../../../i18n/merge";
import { format } from "../../../i18n/types";
import { organIds } from "../../../lib/anatomy-data";

type PageProps = { params: Promise<{ locale: string; section: string; organ: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, section, organ } = await params;
  const id = organIds.find((known) => known === organ);
  if (!isLocale(locale) || !id || (section !== "systems" && section !== "lessons")) return {};
  const { ui, organs } = await getDictionary(locale);
  const { name, description } = organs[id];
  const title = format(section === "systems" ? ui.modal.bodyTitle : ui.modal.insideTitle, { organ: name });

  return {
    title: `${title} | Anatomy4U`,
    description,
    alternates: {
      canonical: `/${locale}/${section}/${id}`,
      languages: {
        ...Object.fromEntries(localeCodes.map((code) => [code, `/${code}/${section}/${id}`])),
        "x-default": `/${defaultLocale}/${section}/${id}`,
      },
    },
  };
}

export default async function OrganNavigationPage({ params }: PageProps) {
  const { locale, section, organ: slug } = await params;
  const id = organIds.find((known) => known === slug);
  if (!isLocale(locale) || !id || (section !== "systems" && section !== "lessons")) notFound();
  const [dictionary, lesson, system] = await Promise.all([
    getDictionary(locale),
    section === "lessons" ? getLesson(locale, id) : undefined,
    section === "systems" ? getSystem(locale, id) : undefined,
  ]);
  const organ = buildOrgans(dictionary.organs).find((entry) => entry.id === id);
  if (!organ) notFound();
  const type = section === "systems" ? "system" : "lesson";
  const t = dictionary.ui;
  const title = format(type === "system" ? t.modal.bodyTitle : t.modal.insideTitle, { organ: organ.name });
  const explore = `/${locale}/explore${id === "heart" ? "" : `?organ=${id}`}`;

  return (
    <main className="app-shell">
      <AtlasHeader locale={getLocale(locale)} t={t} view={section} organId={id} detail={id} />
      <article className={`navigation-page navigation-page-detail ${type === "lesson" ? "organ-lesson" : "organ-system"}`} aria-labelledby="navigation-page-title">
        <Link className="navigation-page-back" href={`/${locale}/${section}?organ=${id}`}>
          <ArrowLeft size={16} aria-hidden />
          {t.nav[section]}
        </Link>
        <h1 className="navigation-page-title" id="navigation-page-title">{title}</h1>
        <OrganLearningContent type={type} organ={organ} t={t} lesson={lesson} system={system} />
        {lesson && (
          <Link className="lesson-model-link" href={explore} prefetch={false}>
            {t.body.openOrgan} <ArrowRight size={17} aria-hidden />
          </Link>
        )}
        {system && (
          <div className="system-detail-actions">
            <Link className="system-atlas-link" href={`/${locale}/body?organ=${id}`} prefetch={false}>
              <PersonStanding size={17} aria-hidden /> {t.landing.bodyAction}
            </Link>
            <Link className="system-lesson-link" href={`/${locale}/lessons/${id}`} prefetch={false}>
              {t.info.viewLesson} <ArrowRight size={17} aria-hidden />
            </Link>
          </div>
        )}
      </article>
    </main>
  );
}
