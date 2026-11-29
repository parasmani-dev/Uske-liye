import { ArrowRight, BrainCircuit, Droplets, Eye, FlaskConical, HeartPulse, Shield, Utensils, Wind } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { LocaleConfig } from "../i18n/config";
import { indexOrgans, type Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";

export type NavigationView = "systems" | "lessons" | "library";

type NavigationProps = {
  view: NavigationView;
  organs: Organ[];
  locale: LocaleConfig;
  t: UiDictionary;
};

const systemGroups = [
  { id: "cardiovascular", members: ["heart"], Icon: HeartPulse },
  { id: "nervous", members: ["brain"], Icon: BrainCircuit },
  { id: "respiratory", members: ["lungs"], Icon: Wind },
  { id: "digestive", members: ["liver", "intestine", "pancreas"], Icon: Utensils },
  { id: "urinary", members: ["kidneys"], Icon: Droplets },
  { id: "sensory", members: ["eyeball"], Icon: Eye },
  { id: "endocrine", members: ["pancreas"], Icon: FlaskConical },
  { id: "integumentary", members: ["skin"], Icon: Shield },
] as const;

function OrgansList({ view, organs, locale, describe }: Omit<NavigationProps, "view" | "t"> & {
  view: "systems" | "library";
  describe: (organ: Organ) => string;
}) {
  return (
    <ul className="navigation-list">
      {organs.map((organ) => {
        const href = view === "library"
          ? `/${locale.code}/explore?organ=${organ.id}`
          : `/${locale.code}/${view}/${organ.id}`;
        return (
          <li key={organ.id}>
            <Link
              href={href}
              className="navigation-entry"
              style={{ "--entry-accent": organ.accent } as CSSProperties}
            >
              {view === "library" ? (
                <img className="library-organ-art" src={`/anatomy/${organ.id}/organ.webp`} alt="" width={112} height={112} decoding="async" />
              ) : (
                <img className="navigation-entry-art" src={`/anatomy/${organ.id}/thumb.webp`} alt="" width={56} height={56} decoding="async" />
              )}
              <span className="navigation-entry-copy">
                <strong>{organ.name}</strong>
                <span>{describe(organ)}</span>
              </span>
              {view !== "library" && <ArrowRight size={16} aria-hidden />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SystemsOverview({ organs, locale, t }: Omit<NavigationProps, "view">) {
  const catalog = indexOrgans(organs);
  const { summaries, pancreas } = t.systemOverview;

  return (
    <div className="systems-grid">
      {systemGroups.map(({ id, members, Icon }) => {
        const headingId = `system-title-${id}`;
        const title = id === "endocrine" ? t.nav.endocrineSystem : catalog[members[0]].system;
        const describe = (organ: Organ) =>
          organ.id === "pancreas" && (id === "digestive" || id === "endocrine") ? pancreas[id] : organ.function;

        return (
          <section className="navigation-section" key={id} data-system={id} aria-labelledby={headingId}>
            <header className="system-group-header">
              <span className="system-group-icon"><Icon size={20} aria-hidden /></span>
              <h2 id={headingId}>{title}</h2>
            </header>
            <p className="system-group-summary">{summaries[id]}</p>
            <OrgansList view="systems" locale={locale} organs={members.map((member) => catalog[member])} describe={describe} />
          </section>
        );
      })}
    </div>
  );
}

function LessonsList({ organs, locale, t }: Omit<NavigationProps, "view">) {
  return (
    <ul className="navigation-list lesson-grid" role="list">
      {organs.map((organ) => {
        const artwork = `/anatomy/${organ.id}`;
        const headingId = `lesson-title-${organ.id}`;
        return (
          <li key={organ.id}>
            <Link
              className="lesson-card"
              href={`/${locale.code}/lessons/${organ.id}`}
              aria-labelledby={headingId}
              style={{ "--entry-accent": organ.accent } as CSSProperties}
            >
              <div className="lesson-card-art">
                <img
                  src={`${artwork}/thumb.webp`}
                  srcSet={`${artwork}/thumb.webp 180w, ${artwork}/organ.webp 720w`}
                  sizes="(min-width: 1310px) 144px, (min-width: 1020px) 11vw, 112px"
                  alt=""
                  width={180}
                  height={180}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="lesson-card-copy">
                <h2 id={headingId}>{format(t.modal.insideTitle, { organ: organ.name })}</h2>
                <span className="lesson-card-arrow"><ArrowRight size={18} aria-hidden /></span>
                <p>{organ.description}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AtlasNavigation({ view, organs, locale, t }: NavigationProps) {
  const intro = { systems: t.nav.systemsIntro, lessons: t.nav.lessonsIntro, library: t.nav.libraryIntro }[view];

  return (
    <div className={view === "library" ? "navigation-index library-index" : "navigation-index"} data-view={view}>
      <p className="navigation-summary">{intro}</p>
      {view === "systems" ? (
        <SystemsOverview organs={organs} locale={locale} t={t} />
      ) : view === "lessons" ? (
        <LessonsList organs={organs} locale={locale} t={t} />
      ) : (
        <OrgansList view={view} locale={locale} organs={organs} describe={(organ) => organ.system} />
      )}
    </div>
  );
}
