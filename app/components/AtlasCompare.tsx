"use client";

import { BookOpen, Ruler } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import type { LocaleConfig } from "../i18n/config";
import { indexOrgans, type Organ } from "../i18n/merge";
import type { UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { AtlasHeader } from "./AtlasHeader";
import { OrganViewer } from "./OrganViewer";

type ColumnProps = {
  organ: Organ;
  otherId: OrganId;
  organs: Organ[];
  name: "organ" | "with";
  locale: LocaleConfig;
  label: string;
  t: UiDictionary;
  onSelect: (id: OrganId) => void;
};

function ComparisonColumn({ organ, otherId, organs, name, locale, label, t, onSelect }: ColumnProps) {
  const [autoRotate, setAutoRotate] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const labelId = `comparison-${name}-label`;
  const currentId = `comparison-${name}-current`;
  const popoverId = `comparison-${name}-options`;

  return (
    <section className="comparison-page-column" data-organ={organ.id}>
      <div className="comparison-page-selector">
        <span id={labelId}>{label}</span>
        <button
          ref={trigger}
          className="comparison-picker-trigger"
          type="button"
          popoverTarget={popoverId}
          aria-labelledby={`${labelId} ${currentId}`}
        >
          <span id={currentId}>{organ.name}</span>
          <span className="comparison-picker-change" aria-hidden>{t.compare.change}</span>
        </button>
        <div id={popoverId} className="comparison-picker-options" popover="auto" ref={options} role="group" aria-labelledby={labelId}>
          {organs.map(({ id, name }) => (
            <button
              type="button"
              key={id}
              value={id}
              aria-pressed={id === organ.id}
              disabled={id === otherId}
              onClick={() => {
                if (id === otherId) return;
                if (id !== organ.id) onSelect(id);
                options.current?.hidePopover();
                trigger.current?.focus();
              }}
            >{name}</button>
          ))}
        </div>
      </div>
      <div className="comparison-specimen-heading" style={{ "--specimen-accent": organ.accent } as CSSProperties}>
        <img src={`/anatomy/${organ.id}/thumb.webp`} alt="" width={46} height={46} decoding="async" />
        <h2>{organ.name}</h2>
      </div>
      <div className="comparison-column-viewer">
        <OrganViewer
          compact
          organ={organ}
          t={t}
          autoRotate={autoRotate}
          onAutoRotate={setAutoRotate}
          quizActive={false}
          onQuizExit={() => {}}
        />
      </div>
      <Link className="comparison-lesson-link" href={`/${locale.code}/lessons/${organ.id}`} prefetch={false}>
        <BookOpen size={15} aria-hidden /> {t.info.viewLesson}
      </Link>
    </section>
  );
}

function ComparisonDetails({ organs, t }: { organs: readonly [Organ, Organ]; t: UiDictionary }) {
  const basicFacts = [
    [t.modal.system, "system"],
    [t.info.function, "description"],
    [t.info.location, "location"],
    [t.info.size, "size"],
    [t.info.weight, "weight"],
    [t.info.bloodSupply, "bloodSupply"],
  ] as const;
  const rows = [
    ...basicFacts.map(([label, field]) => ({ label, id: field, cells: organs.map((organ) => organ[field]) })),
    {
      label: t.compare.tissue,
      id: "tissue",
      cells: organs.map((organ) => <><strong>{organ.tissue}</strong><p>{organ.tissueDetails.summary}</p></>),
    },
    {
      label: t.modal.connections,
      id: "connections",
      cells: organs.map((organ) => organ.systemDetails.connections),
    },
    {
      label: t.viewer.structures,
      id: "structures",
      cells: organs.map((organ) => (
        <ul className="comparison-structures">
          {organ.hotspots.map((item) => <li key={item.id}><strong>{item.label}</strong><p>{item.detail}</p></li>)}
        </ul>
      )),
    },
  ];

  return (
    <section className="comparison-details" aria-labelledby="comparison-details-title">
      <h2 id="comparison-details-title">{t.compare.details}</h2>
      <table className="comparison-details-table" aria-labelledby="comparison-details-title">
        <thead>
          <tr>
            {organs.map((organ) => (
              <th key={organ.id} id={`comparison-organ-${organ.id}`} scope="col">{organ.name}</th>
            ))}
          </tr>
        </thead>
        {rows.map(({ label, id, cells }) => (
          <tbody key={id} data-comparison-fact={id}>
            <tr><th id={`comparison-fact-${id}`} scope="rowgroup" colSpan={2}>{label}</th></tr>
            <tr>
              {organs.map((organ, index) => (
                <td key={organ.id} headers={`comparison-organ-${organ.id} comparison-fact-${id}`}>{cells[index]}</td>
              ))}
            </tr>
          </tbody>
        ))}
      </table>
    </section>
  );
}

export function AtlasCompare({ locale, t, organs, firstId, secondId }: {
  locale: LocaleConfig;
  t: UiDictionary;
  organs: Organ[];
  firstId: OrganId;
  secondId: OrganId;
}) {
  const organById = indexOrgans(organs);
  const [pair, setPair] = useState({ first: firstId, second: secondId });
  const first = organById[pair.first];
  const second = organById[pair.second];

  const selectPair = (first: OrganId, second: OrganId) => {
    setPair({ first, second });
    const url = new URL(window.location.href);
    url.searchParams.set("organ", first);
    url.searchParams.set("with", second);
    window.history.replaceState(window.history.state, "", url);
  };

  return (
    <div className="app-shell">
      <AtlasHeader locale={locale} t={t} view="compare" organId={pair.first} compareWith={pair.second} />
      <main className="navigation-page comparison-page">
        <h1>{t.nav.compare}</h1>
        <p className="navigation-summary">{t.compare.intro}</p>
        <div className="comparison-page-grid">
          <ComparisonColumn
            organ={first}
            otherId={pair.second}
            organs={organs}
            name="organ"
            locale={locale}
            label={t.compare.chooseFirst}
            t={t}
            onSelect={(id) => selectPair(id, pair.second)}
          />
          <ComparisonColumn
            organ={second}
            otherId={pair.first}
            organs={organs}
            name="with"
            locale={locale}
            label={t.compare.chooseSecond}
            t={t}
            onSelect={(id) => selectPair(pair.first, id)}
          />
        </div>
        <p className="comparison-scale-note"><Ruler size={17} aria-hidden /> {t.compare.scaleNote}</p>
        <ComparisonDetails organs={[first, second]} t={t} />
      </main>
    </div>
  );
}
