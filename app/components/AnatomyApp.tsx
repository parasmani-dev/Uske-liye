"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CircleHelp,
  FileText,
  Heart,
  Microscope,
  Play,
  Share2,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import { OrganViewer } from "./OrganViewer";
import { OrganAnimation } from "./OrganAnimation";
import { OrganComparison } from "./OrganComparison";
import { AtlasHeader } from "./AtlasHeader";
import { OrganLearningContent } from "./OrganLearningContent";
import type { OrganId } from "../lib/anatomy-data";
import { replaceSelectedOrgan } from "../lib/anatomy-routing";
import type { LocaleConfig } from "../i18n/config";
import { buildOrgans, indexOrgans, type Organ } from "../i18n/merge";
import { format, type Dictionary, type UiDictionary } from "../i18n/types";

type Modal = "lesson" | "animation" | "system" | "tissue" | "conditions" | "comparison";

function OrganArt({
  organ,
  asset,
  alt,
  size,
}: {
  organ: Organ;
  asset: "thumb" | "organ" | "microscopic" | "compare" | "location";
  alt: string;
  size?: number;
}) {
  return (
    <img
      key={`${organ.id}-${asset}`}
      src={`/anatomy/${organ.id}/${asset}.webp`}
      alt={alt}
      width={size}
      height={size}
      loading={asset === "thumb" ? "eager" : "lazy"}
      decoding="async"
    />
  );
}


function Measure({ children }: { children: string }) {
  return children.split(/(\d+(?:[.,]\d+)?\s*[–−-]\s*\d+(?:[.,]\d+)?)/g).map((part, index) =>
    index % 2 ? <bdi key={index} dir="ltr">{part}</bdi> : part
  );
}

export function AnatomyApp({ locale, dictionary, initialOrgan = "heart" }: {
  locale: LocaleConfig;
  dictionary: Dictionary;
  initialOrgan?: OrganId;
}) {
  const t = dictionary.ui;
  const organs = useMemo(() => buildOrgans(dictionary.organs), [dictionary.organs]);
  const organById = useMemo(() => indexOrgans(organs), [organs]);

  const [organId, setOrganId] = useState<OrganId>(initialOrgan);
  const [autoRotate, setAutoRotate] = useState(true);
  const [modal, setModal] = useState<Modal | null>(null);
  const [quizActive, setQuizActive] = useState(false);
  const quizTriggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const organ = organById[organId];
  const reference = organById[organ.comparisonId];

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectPreference = () => {
      if (preference.matches) setAutoRotate(false);
    };
    respectPreference();
    preference.addEventListener("change", respectPreference);
    return () => preference.removeEventListener("change", respectPreference);
  }, []);

  useEffect(() => {
    if (!contentRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = gsap.fromTo(contentRef.current.querySelectorAll("[data-reveal]"),
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.48, stagger: 0.035, ease: "power2.out", overwrite: true },
    );
    return () => { animation.revert(); };
  }, [organId]);

  const selectOrgan = (id: OrganId) => {
    if (id !== organId) {
      replaceSelectedOrgan(window, id);
      if (contentRef.current) contentRef.current.scrollTop = 0;
    }
    setOrganId(id);
    setModal(null);
    setQuizActive(false);
  };

  const startQuiz = () => {
    setModal(null);
    setQuizActive(true);
    window.scrollTo(0, 0);
  };

  return (
    <main id="explore" className="app-shell">
      <AtlasHeader locale={locale} t={t} view="explore" organId={organId} />

      <div className="workspace" tabIndex={-1} role="group" aria-label={format(t.viewer.title, { organ: organ.name })}>
        <aside id="organ-library" aria-label={t.library.title} className="organ-library">
          <div className="panel-heading">
            <span>{t.library.title} ({new Intl.NumberFormat(locale.code).format(organs.length)})</span>
          </div>
          <div className="organ-list">
            {organs.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`organ-item ${organId === item.id ? "active" : ""}`}
                aria-current={organId === item.id ? "true" : undefined}
                onClick={() => selectOrgan(item.id)}
                style={{ "--item-accent": item.accent } as React.CSSProperties}
              >
                <span className="organ-glyph">
                  <OrganArt organ={item} asset="thumb" alt="" size={47} />
                </span>
                <span><b>{item.name}</b><small>{item.system}</small></span>
              </button>
            ))}
          </div>
          <blockquote>
            <Sparkles size={18} />
            <p>{t.library.quoteLine1}<br />{t.library.quoteLine2}</p>
            <em>{t.library.quoteSign}</em>
          </blockquote>
        </aside>

        <OrganViewer
          organ={organ}
          t={t}
          autoRotate={autoRotate && modal !== "animation"}
          suspended={modal !== null}
          onAutoRotate={setAutoRotate}
          quizActive={quizActive}
          onQuizExit={() => { setQuizActive(false); quizTriggerRef.current?.focus(); }}
        />

        <aside className="info-panel" ref={contentRef} style={{ "--specimen-accent": organ.accent } as React.CSSProperties}>
          <div className="info-kicker" data-reveal><Heart size={13} fill="currentColor" /> {format(t.info.kicker, { organ: organ.name })}</div>
          <div className="info-title-row" data-reveal>
            <div><h1>{organ.name}</h1><em>{organ.poetic}</em></div>
            <span className="specimen-stamp">
              <OrganArt organ={organ} asset="organ" alt="" size={92} />
            </span>
          </div>
          <p className="description" data-reveal>{organ.description}</p>
          <div className="rule" />
          <h2 data-reveal>{t.info.keyFacts}</h2>
          <dl className="key-facts">
            <div data-reveal><dt><span>◇</span> {t.info.size}</dt><dd><Measure>{organ.size}</Measure></dd></div>
            <div data-reveal><dt><span>♙</span> {t.info.weight}</dt><dd><Measure>{organ.weight}</Measure></dd></div>
            <div data-reveal><dt><span>⌁</span> {t.info.daily}</dt><dd><Measure>{organ.dailyFact}</Measure></dd></div>
            <div data-reveal><dt><span>⌖</span> {t.info.location}</dt><dd><Measure>{organ.location}</Measure></dd></div>
            <div data-reveal><dt><span>❋</span> {t.info.bloodSupply}</dt><dd><Measure>{organ.bloodSupply}</Measure></dd></div>
            <div data-reveal><dt><span>◈</span> {t.info.function}</dt><dd><Measure>{organ.function}</Measure></dd></div>
          </dl>
          <div className="medical-note" data-reveal><Stethoscope size={16} /><p><b>{t.info.medical}</b>{organ.medical}</p></div>
          <div className="fun-note" data-reveal><Sparkles size={15} /><p><b>{t.info.didYouKnow}</b>{organ.funFact}</p></div>
          <div className="action-grid" data-reveal>
            <button type="button" aria-haspopup="dialog" onClick={() => setModal("animation")}><Play size={15} aria-hidden /> {t.info.animate}</button>
            <button type="button" ref={quizTriggerRef} onClick={startQuiz}><CircleHelp size={15} aria-hidden /> {t.info.quiz}</button>
          </div>
        </aside>
      </div>

      <section className="learning-cards" aria-label={format(t.cards.resources, { organ: organ.name })}>
        <article className="guided-card" data-resource="lesson">
          <header><div><em>{t.modal.guided}</em><h3>{format(t.modal.insideTitle, { organ: organ.name })}</h3></div><BookOpen size={17} aria-hidden /></header>
          <div className="guided-preview">
            <p>{organ.description}</p>
            <ul>{organ.hotspots.slice(0, 3).map((item) => <li key={item.id}>{item.label}</li>)}</ul>
          </div>
          <button type="button" aria-haspopup="dialog" onClick={() => setModal("lesson")}>{t.info.viewLesson} <ArrowRight size={14} aria-hidden /></button>
        </article>
        <article data-resource="tissue">
          <header><div><em>{t.cards.microscopic}</em><h3>{organ.tissue}</h3></div><Microscope size={17} aria-hidden /></header>
          <div className="microscope-visual organ-card-image"><OrganArt organ={organ} asset="microscopic" alt="" /></div>
          <button type="button" aria-haspopup="dialog" onClick={() => setModal("tissue")}>{t.cards.exploreTissue} <ArrowRight size={14} aria-hidden /></button>
        </article>
        <article data-resource="comparison">
          <header><div><em>{t.cards.compareOrgans}</em><h3>{organ.comparison}</h3></div><Share2 size={17} aria-hidden /></header>
          <div className="comparison-visual organ-card-image"><OrganArt organ={organ} asset="compare" alt="" /></div>
          <button type="button" aria-haspopup="dialog" onClick={() => setModal("comparison")}>{t.cards.openComparison} <ArrowRight size={14} aria-hidden /></button>
        </article>
        <article data-resource="animation">
          <header><div><em>{t.cards.functionAnimation}</em><h3>{organ.function}</h3></div><Play size={17} aria-hidden /></header>
          <div className="function-visual organ-card-image"><OrganArt organ={organ} asset="organ" alt="" /></div>
          <button type="button" aria-haspopup="dialog" onClick={() => setModal("animation")}>{t.info.animate} <ArrowRight size={14} aria-hidden /></button>
        </article>
        <article data-resource="conditions">
          <header><div><em>{t.cards.clinicalNotes}</em><h3>{t.cards.commonConditions}</h3></div><FileText size={17} aria-hidden /></header>
          <ul className="condition-preview">{organ.conditions.slice(0, 5).map((condition) => <li key={condition.name}>{condition.name}</li>)}</ul>
          <button type="button" aria-haspopup="dialog" onClick={() => setModal("conditions")}>{t.cards.seeAll} <ArrowRight size={14} aria-hidden /></button>
        </article>
        <article data-resource="system">
          <header><div><em>{t.cards.whereItWorks}</em><h3>{organ.system}</h3></div><BrainCircuit size={17} aria-hidden /></header>
          <div className="system-visual organ-card-image"><OrganArt organ={organ} asset="location" alt="" /></div>
          <button type="button" aria-haspopup="dialog" onClick={() => setModal("system")}>{t.cards.seeSystem} <ArrowRight size={14} aria-hidden /></button>
        </article>
      </section>

      {modal && <LearningModal type={modal} organ={organ} reference={reference} t={t} onClose={() => setModal(null)} />}
    </main>
  );
}

function LearningModal({
  type,
  organ,
  reference,
  t,
  onClose,
}: {
  type: Modal;
  organ: Organ;
  reference: Organ;
  t: UiDictionary;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pointerStartedOutside = useRef(false);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opener = element.ownerDocument.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  const vars = { organ: organ.name };
  const title = {
    lesson: format(t.modal.insideTitle, vars),
    animation: format(t.modal.motionTitle, vars),
    system: format(t.modal.bodyTitle, vars),
    tissue: organ.tissue,
    conditions: t.cards.commonConditions,
    comparison: organ.comparison,
  }[type];
  const category = {
    lesson: t.modal.guided,
    animation: t.cards.functionAnimation,
    system: t.cards.whereItWorks,
    tissue: t.cards.microscopic,
    conditions: t.cards.clinicalNotes,
    comparison: t.cards.compareOrgans,
  }[type];

  return (
    <dialog
      ref={dialog}
      className="atlas-dialog"
      data-resource={type}
      style={{ "--specimen-accent": organ.accent } as React.CSSProperties}
      aria-labelledby="modal-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onPointerDown={(event) => { pointerStartedOutside.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (pointerStartedOutside.current && event.target === event.currentTarget) onClose();
        pointerStartedOutside.current = false;
      }}
    >
      <section className="learning-modal">
        <header className="learning-modal-header">
          <div><p>{category} · {organ.name}</p><h2 id="modal-title">{title}</h2></div>
          <button type="button" className="modal-close" autoFocus onClick={onClose} aria-label={t.modal.close}><X size={18} aria-hidden /></button>
        </header>
        <div className="learning-modal-content">
          {(type === "system" || type === "lesson") && <OrganLearningContent type={type} organ={organ} t={t} />}
          {type === "animation" && <OrganAnimation key={organ.id} organ={organ} t={t} />}
          {type === "comparison" && <OrganComparison organ={organ} reference={reference} t={t} />}
          {type === "tissue" && <div className="resource-split">
            <figure className="modal-figure tissue-figure"><OrganArt organ={organ} asset="microscopic" alt={organ.tissue} /></figure>
            <div>
              <p className="resource-summary">{organ.tissueDetails.summary}</p>
              <dl className="resource-list">{organ.tissueDetails.features.map((feature) => <div key={feature.name}>
                <dt>{feature.name}</dt><dd>{feature.detail}</dd>
              </div>)}</dl>
            </div>
          </div>}
          {type === "conditions" && <dl className="resource-list resource-grid">
            {organ.conditions.map((condition) => <div key={condition.name}>
              <dt>{condition.name}</dt><dd>{condition.detail}</dd>
            </div>)}
          </dl>}
        </div>
      </section>
    </dialog>
  );
}
