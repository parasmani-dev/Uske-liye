import type { Organ } from "../i18n/merge";
import type { LessonContent, SystemContent, UiDictionary } from "../i18n/types";

export function OrganLearningContent({ type, organ, t, lesson, system }: {
  type: "system" | "lesson";
  organ: Organ;
  t: UiDictionary;
  lesson?: LessonContent;
  system?: SystemContent;
}) {
  if (type === "lesson") {
    return <>
      <p className="resource-summary">{organ.description}</p>
      <h2 className="resource-heading">{t.viewer.structures}</h2>
      <dl className="resource-list resource-grid">{organ.hotspots.map((item) => <div key={item.id}>
        <dt>{item.label}</dt><dd>{lesson?.structures[item.id] ?? item.detail}</dd>
      </div>)}</dl>
      {lesson && (
        <>
          <h2 className="resource-heading">{t.lesson.process}</h2>
          <p className="resource-summary">{lesson.process}</p>
          <h2 className="resource-heading">{t.lesson.tissue}</h2>
          <div className="resource-split lesson-tissue">
            <figure className="modal-figure">
              <img src={`/anatomy/${organ.id}/microscopic.webp`} alt="" width={720} height={720} loading="lazy" decoding="async" />
            </figure>
            <div>
              <h3>{organ.tissue}</h3>
              <p className="resource-summary">{organ.tissueDetails.summary}</p>
              <ul className="lesson-tissue-features">
                {organ.tissueDetails.features.map(({ name, detail }) => (
                  <li key={name}><strong>{name}</strong><p>{detail}</p></li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </>;
  }
  return (
    <>
      <div className="resource-split">
        <figure className={system ? "system-location-figure" : "modal-figure"}>
          <img src={`/anatomy/${organ.id}/location.webp`} alt={organ.location} width={500} height={500} decoding="async" />
          {system && <figcaption>{system.position}</figcaption>}
        </figure>
        <div>
          <p className="resource-summary">{organ.systemDetails.summary}</p>
          <dl className={system ? "resource-list resource-grid" : "resource-list"}>
            <div><dt>{t.info.location}</dt><dd>{organ.location}</dd></div>
            <div><dt>{t.modal.system}</dt><dd>{organ.system}</dd></div>
            <div><dt>{t.modal.primaryRole}</dt><dd>{organ.function}</dd></div>
            <div><dt>{t.modal.bloodSupply}</dt><dd>{organ.bloodSupply}</dd></div>
          </dl>
          <h2 className="resource-heading">{t.modal.connections}</h2>
          <p className="resource-summary">{organ.systemDetails.connections}</p>
        </div>
      </div>
      {system && (
        <ul className="system-connections" role="list">
          {system.connections.map(({ title, detail }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
