import Link from "next/link";
import { ArrowRight, BookOpen, Box, BrainCircuit, Layers3, PersonStanding, Share2 } from "lucide-react";
import type { LocaleConfig } from "../i18n/config";
import { format, type Dictionary } from "../i18n/types";
import { organIds } from "../lib/anatomy-data";
import { bodyLayers } from "../lib/body-anatomy";
import { AtlasHeader } from "./AtlasHeader";
import styles from "./LandingPage.module.css";

const featuredOrgans = ["heart", "brain", "lungs"] as const;

export function LandingPage({ locale, dictionary }: { locale: LocaleConfig; dictionary: Dictionary }) {
  const { ui: t, organs } = dictionary;
  const home = `/${locale.code}`;
  const explore = `${home}/explore`;
  const heartModel = `${explore}?organ=heart`;
  const number = new Intl.NumberFormat(locale.code);
  const tools = [
    { route: "body", title: t.body.title, detail: t.landing.bodyDetail, Icon: PersonStanding },
    { route: "systems", title: t.nav.systems, detail: t.landing.systemsDetail, Icon: BrainCircuit },
    { route: "lessons", title: t.nav.lessons, detail: t.landing.lessonsDetail, Icon: BookOpen },
    { route: "compare", title: t.nav.compare, detail: t.landing.compareDetail, Icon: Share2 },
  ];

  return (
    <div className="app-shell">
      <AtlasHeader locale={locale} t={t} view="home" organId="heart" />
      <main className={styles.landing}>
        <section className={styles.hero} aria-labelledby="landing-title">
          <div className={styles.heroCopy}>
            <h1 id="landing-title">{t.landing.headline}</h1>
            <p>{t.landing.intro}</p>
            <div className={styles.heroActions}>
              <Link className={styles.primaryAction} href={explore} prefetch={false}>
                {t.landing.exploreAction} <ArrowRight size={17} aria-hidden />
              </Link>
              <Link className={styles.secondaryAction} href={`${home}/body`} prefetch={false}>
                <PersonStanding size={17} aria-hidden /> {t.landing.bodyAction}
              </Link>
            </div>
            <ul className={styles.heroFacts} role="list">
              <li><Box size={16} aria-hidden /> {format(t.landing.organCount, { count: number.format(organIds.length) })}</li>
              <li><Layers3 size={16} aria-hidden /> {format(t.landing.layerCount, { count: number.format(bodyLayers.length) })}</li>
            </ul>
          </div>
          <figure className={styles.exhibit}>
            <div className={styles.exhibitArt}>
              <img
                src="/anatomy/heart/organ.webp"
                width={720}
                height={720}
                alt=""
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            </div>
            <figcaption className={styles.exhibitCaption}>
              <strong>{organs.heart.name}</strong>
              <span>{organs.heart.system}</span>
            </figcaption>
          </figure>
        </section>

        <section className={styles.featured} aria-labelledby="landing-featured-title">
          <div className={styles.sectionHeading}>
            <h2 id="landing-featured-title">{t.landing.featuredTitle}</h2>
            <Link className={styles.libraryLink} href={`${home}/library`} prefetch={false}>
              {t.landing.libraryAction} <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          <p className={styles.sectionIntro}>{t.landing.featuredIntro}</p>
          <ul className={styles.featuredList} role="list">
            {featuredOrgans.map((id) => (
              <li key={id}>
                <Link className={styles.organCard} href={`${explore}?organ=${id}`} prefetch={false}>
                  <div className={styles.organArt}>
                    <img src={`/anatomy/${id}/organ.webp`} width={720} height={720} alt="" loading="lazy" decoding="async" />
                  </div>
                  <span className={styles.organCopy}>
                    <strong>{organs[id].name}</strong>
                    <span className={styles.organSystem}>{organs[id].system}</span>
                    <span className={styles.organFunction}>{organs[id].function}</span>
                  </span>
                  <ArrowRight className={styles.cardArrow} size={17} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.study} aria-labelledby="landing-study-title">
          <div className={styles.studyCopy}>
            <h2 id="landing-study-title">{t.landing.studyTitle}</h2>
            <p className={styles.sectionIntro}>{t.landing.studyIntro}</p>
            <ol className={styles.studySteps}>
              {t.landing.studySteps.map(({ title, detail }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{format(detail, { animation: t.info.animate, quiz: t.info.quiz })}</p>
                </li>
              ))}
            </ol>
            <Link className={`${styles.primaryAction} ${styles.studyAction}`} href={heartModel} prefetch={false}>
              {t.landing.studyAction} <ArrowRight size={17} aria-hidden />
            </Link>
          </div>
          <figure className={styles.studyFigure}>
            <img
              className={styles.studyArt}
              src="/anatomy/heart/microscopic.webp"
              width={720}
              height={720}
              alt=""
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              <span>{t.cards.microscopic}</span>
              <strong>{organs.heart.tissue}</strong>
            </figcaption>
          </figure>
        </section>

        <section className={styles.tools} aria-labelledby="landing-tools-title">
          <div className={styles.sectionHeading}>
            <h2 id="landing-tools-title">{t.landing.toolsTitle}</h2>
          </div>
          <ul className={styles.toolList} role="list">
            {tools.map(({ route, title, detail, Icon }) => (
              <li key={route}>
                <Link className={styles.toolCard} href={`${home}/${route}`} prefetch={false}>
                  <span className={styles.toolIcon}><Icon size={21} aria-hidden /></span>
                  <span className={styles.toolCopy}>
                    <strong>{title}</strong>
                    <span>{detail}</span>
                  </span>
                  <ArrowRight className={styles.cardArrow} size={17} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
