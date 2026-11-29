"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Layers3, Pause, Play, RotateCcw } from "lucide-react";
import type { Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import type { AnatomyViewer } from "../lib/three/viewer";
import { motionStepMs } from "../lib/three/flow-types";

export function OrganAnimation({ organ, t }: { organ: Organ; t: UiDictionary }) {
  const modelRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewer | null>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const shownStep = useRef(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(() =>
    typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [modelState, setModelState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const [slow, setSlow] = useState(false);
  const [internal, setInternal] = useState(true);
  const { steps } = organ.motion;
  const duration = steps.length * motionStepMs;
  const animating = playing && modelState === "ready";

  const paint = useCallback(() => {
    const index = Math.min(Math.floor(elapsed.current / motionStepMs), steps.length - 1);
    if (shownStep.current !== index) {
      shownStep.current = index;
      setStep(index);
    }
    if (progressRef.current) progressRef.current.style.transform = `scaleX(${elapsed.current / duration})`;

    viewerRef.current?.seekMotion(index, (elapsed.current - index * motionStepMs) / 1000);
  }, [duration, steps.length]);

  useEffect(() => {
    let cancelled = false;
    let instance: AnatomyViewer | undefined;
    const fail = () => { if (!cancelled) setModelState("failed"); };
    void import("../lib/three/viewer").then(async ({ AnatomyViewer: Viewer }) => {
      if (cancelled || !modelRef.current) return;
      instance = new Viewer(modelRef.current, {
        onSelect() {},
        onLoading(loading) { if (!cancelled && !loading) setModelState("ready"); },
        onError: fail,
      }, organ.id);
      viewerRef.current = instance;
      instance.setCanvasLabel(t.motion.canvas);
      await instance.setOrgan(organ.model, [], organ.accent);
    }).catch(fail);
    return () => {
      cancelled = true;
      viewerRef.current = null;
      instance?.dispose();
    };
  }, [attempt, organ.id, organ.model, organ.accent, t.motion.canvas]);

  useEffect(() => {
    if (modelState === "ready") viewerRef.current?.showInternalMotion(internal);
  }, [internal, modelState]);

  useEffect(() => {
    paint();
    if (!animating) return;
    let request: number;
    let last: number | undefined;
    const tick = (now: number) => {
      // A background tab should resume at the same place rather than skipping stages.
      elapsed.current = Math.min(duration, elapsed.current + Math.min(64, now - (last ?? now)) * (slow ? 0.5 : 1));
      last = now;
      paint();
      if (elapsed.current === duration) setPlaying(false);
      else request = window.requestAnimationFrame(tick);
    };
    request = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(request);
  }, [animating, duration, paint, slow]);

  const seek = (index: number) => {
    elapsed.current = index * motionStepMs;
    paint();
  };

  const exchangingGas = organ.id === "lungs" && step === 1;

  const toggle = () => {
    if (elapsed.current === duration) seek(0);
    setPlaying(!playing);
  };

  return (
    <div className="organ-animation">
      <div className="motion-stage" aria-busy={modelState === "loading"}>
        <div className="motion-model" ref={modelRef} />
        {modelState !== "ready" && (
          <div className="motion-model-status" role="status">
            {modelState === "loading" ? format(t.viewer.loading, { organ: organ.name }) : t.viewer.unavailable}
            {modelState === "failed" && <button type="button" onClick={() => {
              setModelState("loading");
              setAttempt((value) => value + 1);
            }}>{t.quiz.retry}</button>}
          </div>
        )}
      </div>
      {modelState === "ready" && (internal || organ.id === "heart" || exchangingGas) && <div className="motion-guide">
        {internal && <span>{t.motion.guide} {organ.id === "heart" && t.motion.chamberGuide}</span>}
        {(organ.id === "heart" || exchangingGas) && <ul className="motion-blood-key">
          <li data-particle="blue">{t.motion.oxygenPoor}</li>
          <li data-particle="red">{t.motion.oxygenRich}</li>
          {exchangingGas && <>
            <li data-particle="mint">{t.motion.oxygen}</li>
            <li data-particle="violet">{t.motion.carbonDioxide}</li>
          </>}
        </ul>}
      </div>}
      <p className="motion-caption" aria-live="polite" aria-atomic="true">
        <strong>{steps[step].title}</strong>
        {steps[step].detail}
      </p>
      <div className="motion-steps" role="group" aria-label={t.motion.stages}>
        {steps.map(({ title }, index) => (
          <button key={title} type="button" aria-pressed={step === index} onClick={() => seek(index)}>
            {title}
          </button>
        ))}
      </div>
      <div className="motion-progress" aria-hidden="true"><span ref={progressRef} /></div>
      <div className="motion-controls">
        <button type="button" className="motion-play" onClick={toggle} disabled={modelState !== "ready"}>
          {animating ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
          {animating ? t.motion.pause : t.cards.playAnimation}
        </button>
        <button type="button" onClick={() => { seek(0); setPlaying(true); }} disabled={modelState !== "ready"}>
          <RotateCcw size={16} aria-hidden /> {t.motion.replay}
        </button>
        <button type="button" aria-pressed={slow} disabled={modelState !== "ready"} onClick={() => setSlow(!slow)}>
          {t.motion.slow}
        </button>
        <button type="button" aria-pressed={internal} disabled={modelState !== "ready"} onClick={() => setInternal(!internal)}>
          <Layers3 size={16} aria-hidden /> {t.motion.internal}
        </button>
      </div>
    </div>
  );
}
