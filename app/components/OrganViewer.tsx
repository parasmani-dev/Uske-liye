"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Layers3,
  Maximize2,
  RotateCcw,
  Search,
  Check,
  Crosshair,
  Sparkles,
  X,
} from "lucide-react";
import type { Hotspot, Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import type { AnatomyViewer } from "../lib/three/viewer";

type Props = {
  organ: Organ;
  t: UiDictionary;
  autoRotate: boolean;
  onAutoRotate: (enabled: boolean) => void;
  quizActive: boolean;
  onQuizExit: () => void;
  compact?: boolean;
  suspended?: boolean;
};

/** Fisher–Yates. The quiz asks for every structure once, in a fresh order. */
function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

type PickRef = { current: (hotspot: Hotspot) => void };

/**
 * The labelling quiz. Owns its own round state and is mounted with a `key` per
 * organ, so switching specimens restarts it without a resetting effect.
 */
function LabelQuiz({
  hotspots, t, pickRef, flash, screenY, onExit, textOnly = false,
}: {
  hotspots: Hotspot[];
  t: UiDictionary;
  pickRef: PickRef;
  flash: (id: string, correct: boolean) => void;
  screenY: (id: string) => number | null;
  onExit: () => void;
  textOnly?: boolean;
}) {
  const answerTimer = useRef<number | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const [seed, setSeed] = useState(0);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState<{ correct: boolean; picked: string; target: string; atTop: boolean } | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- seed starts a fresh round on retry.
  const order = useMemo(() => shuffle(hotspots), [hotspots, seed]);
  const target = order[step];
  const finished = step >= order.length;

  useEffect(() => {
    if (finished) summaryRef.current?.focus({ preventScroll: true });
  }, [finished]);

  useEffect(() => { promptRef.current?.focus({ preventScroll: true }); }, [seed]);

  // Refreshed after every render so the viewer's long-lived callback always
  // sees the current question. Writing a ref in an effect is safe; writing one
  // during render is not.
  useEffect(() => {
    pickRef.current = (hotspot) => {
      if (!target || answerTimer.current !== null) return;
      const correct = hotspot.id === target.id;
      flash(hotspot.id, correct);
      // A miss also marks where the answer actually was — otherwise the learner
      // is told they were wrong but never shown the right structure.
      if (!correct) flash(target.id, true);
      // Sit the card on the opposite half from the structure being revealed —
      // otherwise the panel hides the dot it is telling the learner to look at.
      const revealed = screenY(correct ? hotspot.id : target.id);
      setAnswer({ correct, picked: hotspot.label, target: target.label, atTop: (revealed ?? 0) > 0.55 });
      setResults((list) => [...list, correct]);
      if (correct) setScore((value) => value + 1);
      answerTimer.current = window.setTimeout(() => {
        answerTimer.current = null;
        setAnswer(null);
        setStep((value) => value + 1);
      }, correct ? 1200 : 2400);   // a miss carries more to read
    };
  });

  useEffect(() => () => {
    if (answerTimer.current !== null) window.clearTimeout(answerTimer.current);
    pickRef.current = () => {};
  }, [pickRef]);

  const retry = () => {
    setStep(0);
    setScore(0);
    setAnswer(null);
    setResults([]);
    setSeed((value) => value + 1);
  };

  return (
    <>
      {target && (
        <div ref={promptRef} className="quiz-bar" role="status" aria-live="polite" tabIndex={-1}>
          <div className="quiz-prompt">
            <em>{t.quiz.find}</em>
            <strong key={target.id}>{target.label}</strong>
          </div>
          <div className="quiz-meta">
            <span className="quiz-progress">{format(t.quiz.progress, { current: String(step + 1), total: String(order.length) })}</span>
            <ol className="quiz-pips" aria-hidden>
              {order.map((hotspot, index) => (
                <li
                  key={hotspot.id}
                  className={index < results.length ? (results[index] ? "ok" : "no") : index === step ? "now" : ""}
                />
              ))}
            </ol>
            {!textOnly && <small>{t.quiz.hint}</small>}
          </div>
          <button type="button" onClick={onExit} aria-label={t.quiz.exit}><X size={16} /></button>
        </div>
      )}

      {target && (
        <details className="quiz-text-options" open={textOnly || undefined}>
          <summary>{t.quiz.textOptions}</summary>
          {hotspots.map((hotspot) => (
            <button key={hotspot.id} type="button" aria-disabled={Boolean(answer)} onClick={() => pickRef.current(hotspot)}>
              {hotspot.detail}
            </button>
          ))}
        </details>
      )}

      {answer && (
        <div className={`quiz-answer ${answer.correct ? "ok" : "no"} ${answer.atTop ? "at-top" : ""}`} role="status" aria-live="assertive">
          <span className="quiz-answer-icon">{answer.correct ? <Check size={22} /> : <X size={22} />}</span>
          <div>
            <strong>{answer.correct ? t.quiz.correct : t.quiz.wrong}</strong>
            {answer.correct ? (
              <span>{answer.target}</span>
            ) : (
              <>
                <span>{format(t.quiz.reveal, { label: answer.picked })}</span>
                <span className="quiz-answer-hint">{format(t.quiz.answer, { label: answer.target })}</span>
              </>
            )}
          </div>
        </div>
      )}

      {finished && (
        <div ref={summaryRef} className="quiz-summary" tabIndex={-1} role="region" aria-label={t.quiz.done}>
          <span className="modal-icon">{score === order.length ? "★" : "✓"}</span>
          <h2>{t.quiz.done}</h2>
          <p>{format(t.quiz.score, { score: String(score), total: String(order.length) })}</p>
          <div className="quiz-summary-actions">
            <button type="button" className="lesson-button" onClick={retry}>{t.quiz.retry}</button>
            <button type="button" onClick={onExit}>{t.quiz.exit}</button>
          </div>
        </div>
      )}
    </>
  );
}

/** `?authoring=1` is read from the URL without a hydration mismatch. */
function useAuthoringFlag() {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("authoring") === "1",
    () => false,
  );
}

export function OrganViewer({ organ, t, autoRotate, onAutoRotate, quizActive, onQuizExit, compact = false, suspended = false }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewer | null>(null);
  const [viewer, setViewer] = useState<AnatomyViewer | null>(null);
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [slowLoad, setSlowLoad] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [layers, setLayers] = useState(false);

  const authoring = useAuthoringFlag() && !compact;
  const [authorPoint, setAuthorPoint] = useState<{ x: number; y: number; z: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const pickRef = useRef<(hotspot: Hotspot) => void>(() => {});

  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setSlowLoad(true), 900);
    return () => window.clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    let cancelled = false;
    let instance: AnatomyViewer | null = null;
    const mount = mountRef.current;
    if (!mount) return;
    const fail = () => {
      if (cancelled) return;
      setFailed(true);
      setLoading(false);
      setSlowLoad(false);
    };
    const start = () => {
      void import("../lib/three/viewer").then(({ AnatomyViewer: Viewer }) => {
        if (cancelled) return;
        instance = new Viewer(mount, {
          onSelect: setSelected,
          onLoading: (isLoading, value) => {
            setLoading(isLoading);
            setProgress(value);
            setFailed(false);
            if (!isLoading) setSlowLoad(false);
          },
          onError: fail,
          onPick: (hotspot) => pickRef.current(hotspot),
          onAuthorPoint: setAuthorPoint,
        });
        viewerRef.current = instance;
        setViewer(instance);
      }).catch(fail);
    };

    // A comparison column may start below the mobile viewport.
    let observer: IntersectionObserver | undefined;
    if (compact && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(([entry]) => {
        if (cancelled || !entry.isIntersecting || !observer) return;
        observer.disconnect();
        observer = undefined;
        start();
      }, { rootMargin: "120px" });
      observer.observe(mount);
    } else {
      start();
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      viewerRef.current = null;
      instance?.dispose();
    };
  }, [attempt, compact]);

  useEffect(() => viewer?.setCanvasLabel(t.viewer.canvas), [viewer, t.viewer.canvas]);
  useEffect(() => viewer?.setAuthoring(authoring), [viewer, authoring]);
  useEffect(() => viewer?.setQuizMode(quizActive), [viewer, quizActive]);
  useEffect(() => viewer?.setAutoRotate(autoRotate && !quizActive), [viewer, autoRotate, quizActive]);
  useEffect(() => viewer?.setSuspended(suspended), [viewer, suspended]);
  useEffect(() => {
    if (viewer) void viewer.setOrgan(organ.model, compact ? [] : organ.hotspots, organ.accent);
  }, [viewer, organ, compact]);

  const retry = () => {
    setFailed(false);
    setLoading(true);
    setProgress(0);
    setLayers(false);
    setViewer(null);
    setAttempt((value) => value + 1);
  };

  // The viewer drives the callout's position directly, so a spinning model
  // never costs a React render.
  const calloutRef = useCallback((node: HTMLDivElement | null) => {
    viewerRef.current?.attachCallout(node);
  }, []);

  const handleTool = (tool: string) => {
    const viewer = viewerRef.current;
    if (tool === "rotate") onAutoRotate(!autoRotate);
    if (!viewer) return;
    if (tool === "zoom") viewer.zoom(-1);
    if (tool === "layers") setLayers(viewer.toggleLayers());
    if (tool === "reset") {
      viewer.reset();
      setLayers(false);
    }
  };

  const tools = [
    { id: "rotate", label: t.tools.rotate, icon: RotateCcw },
    { id: "zoom", label: t.tools.zoom, icon: Search },
    { id: "layers", label: t.tools.layers, icon: Layers3 },
    { id: "reset", label: t.tools.reset, icon: RotateCcw },
  ];

  const pressed = (id: string) => id === "rotate" ? autoRotate && !quizActive : id === "layers" && layers;

  return (
    <section className="viewer-shell" aria-label={format(t.viewer.title, { organ: organ.name })}>
      <div className="viewer-glow" style={{ "--organ-accent": organ.accent } as React.CSSProperties} />
      <div ref={mountRef} className="three-mount" />

      <div className="viewer-tools" aria-label={t.tools.label}>
        {tools.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`tool-button ${pressed(id) ? "active" : ""}`}
            onClick={() => handleTool(id)}
            aria-pressed={id === "zoom" || id === "reset" ? undefined : Boolean(pressed(id))}
            disabled={!viewer || (id === "rotate" && quizActive)}
            title={label}
            aria-label={label}
          >
            <Icon size={19} strokeWidth={1.65} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {!quizActive && !compact && (
      <aside className="tip-note" aria-label={t.viewer.tip}>
        <span><Sparkles size={15} /> {t.viewer.tip}</span>
        <p>{t.viewer.tipDrag}<br />{t.viewer.tipScroll}<br />{t.viewer.tipClick}</p>
      </aside>
      )}

      {selected && !quizActive && (
        <div className="hotspot-callout" ref={calloutRef} data-side="right">
          <div className="callout-body" style={{ "--hotspot-color": selected.color } as React.CSSProperties}>
            <button className="callout-close" type="button" onClick={() => viewerRef.current?.clearSelection()} aria-label={t.modal.close}>
              <X size={13} />
            </button>
            <b>{selected.label}</b>
            <small>{selected.detail}</small>
          </div>
        </div>
      )}

      {/* Screen-reader equivalent of the dots, which live in the canvas. */}
      {!quizActive && !compact && <ul className="hotspot-index" aria-label={t.viewer.structures}>
        {organ.hotspots.map((hotspot) => (
          <li key={hotspot.id}>{hotspot.label}: {hotspot.detail}</li>
        ))}
      </ul>}

      {quizActive && !loading && (
        <LabelQuiz
          key={organ.id}
          hotspots={organ.hotspots}
          t={t}
          pickRef={pickRef}
          flash={(id, correct) => viewerRef.current?.flash(id, correct)}
          screenY={(id) => viewerRef.current?.hotspotScreenY(id) ?? null}
          onExit={onQuizExit}
          textOnly={failed}
        />
      )}

      {authoring && (
        <div className="authoring-panel">
          <span><Crosshair size={13} /> authoring</span>
          {authorPoint ? (
            <>
              <code>{`{ id: "", ta: "", position: [${authorPoint.x}, ${authorPoint.y}, ${authorPoint.z}], color: "#ee7c6a" },`}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(`{ id: "", ta: "", position: [${authorPoint.x}, ${authorPoint.y}, ${authorPoint.z}], color: "#ee7c6a" },`)
                    .then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1200); });
                }}
              >
                {copied ? "copied" : "copy"}
              </button>
            </>
          ) : (
            <code>click the model to sample a point</code>
          )}
        </div>
      )}

      {failed && (
        <div className="model-loader" role="status">
          <img src={`/anatomy/${organ.id}/organ.webp`} alt="" width={112} height={112} />
          <strong>{t.viewer.unavailable}</strong>
          {!quizActive && <button className="lesson-button" type="button" onClick={retry}>{t.quiz.retry}</button>}
        </div>
      )}

      {loading && slowLoad && (
        <div className="model-loader" role="status" aria-live="polite">
          <div className="loader-orbit"><Maximize2 size={20} /></div>
          <strong>{format(t.viewer.loading, { organ: organ.name })}</strong>
          <span>{Math.max(8, Math.round(progress * 100))}%</span>
        </div>
      )}

      {!quizActive && !compact && (
      <button className="auto-rotate" type="button" onClick={() => onAutoRotate(!autoRotate)} aria-pressed={autoRotate}>
        <RotateCcw size={14} /> {t.viewer.autoRotate}
        <span className={`switch ${autoRotate ? "on" : ""}`}><i /></span>
      </button>
      )}
    </section>
  );
}
