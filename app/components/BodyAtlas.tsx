"use client";

import Link from "next/link";
import {
  ArrowDownRight, ArrowLeft, ArrowRight, BicepsFlexed, Bone, BrainCircuit, ChevronDown,
  CircleAlert, Focus, HeartPulse, ListTree, LoaderCircle, Minus, Network, PersonStanding, Plus, RotateCcw, ZoomIn,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { LocaleConfig } from "../i18n/config";
import type { Dictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { replaceSelectedOrgan } from "../lib/anatomy-routing";
import { bodyLayers, bodyStructures, getBodyLabel, type BodyLayer } from "../lib/body-anatomy";
import { getBodyPart, getBodyParts } from "../lib/body-atlas-model";
import type { BodyViewer } from "../lib/three/body-viewer";
import { AtlasHeader } from "./AtlasHeader";
import styles from "./BodyAtlas.module.css";

const adjustableLayers = bodyLayers.filter((layer) => layer !== "skin");
type AdjustableLayer = (typeof adjustableLayers)[number];

const layerIcons = {
  organs: HeartPulse,
  skeleton: Bone,
  muscles: BicepsFlexed,
  vessels: Network,
  nerves: BrainCircuit,
} as const;

function linkedOrgan(id: string) {
  return bodyStructures.find(({ id: group, lesson, nodes }) => lesson && (id === group || nodes.includes(id)))?.lesson;
}

export function BodyAtlas({ locale, dictionary, initialOrgan = "heart" }: {
  locale: LocaleConfig;
  dictionary: Dictionary;
  initialOrgan?: OrganId;
}) {
  const t = dictionary.ui.body;
  const referenceId = useId();
  const mount = useRef<HTMLDivElement>(null);
  const viewer = useRef<BodyViewer | null>(null);
  const [layers, setLayers] = useState<AdjustableLayer[]>(["organs"]);
  const [selection, setSelection] = useState<{ id: string; organ: OrganId }>({ id: initialOrgan, organ: initialOrgan });
  const selectedId = selection.id;
  const [isolated, setIsolated] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const [viewStatus, setViewStatus] = useState<"loading" | "ready" | "failed">("ready");
  const [viewAttempt, setViewAttempt] = useState(0);
  const [showParts, setShowParts] = useState(false);
  const [partLayer, setPartLayer] = useState<BodyLayer | null>(null);
  const selected = bodyStructures.find(({ id }) => id === selectedId);
  const selectedPart = getBodyPart(selectedId);
  const lesson = linkedOrgan(selectedId);
  const explorePath = `/${locale.code}/explore`;
  const returnToExplore = selection.organ === "heart" ? explorePath : `${explorePath}?organ=${selection.organ}`;
  const selectedLayer = selectedPart?.layer ?? selected?.layer;
  const selectedLabel = selectedPart?.name ?? (selected ? getBodyLabel(selected, locale.code, dictionary.organs) : "");
  const displayedPartLayer = partLayer ?? selectedLayer ?? "organs";
  const displayedParts = showParts ? getBodyParts(displayedPartLayer) : [];
  const partNameCounts = new Map<string, number>();
  for (const { name } of displayedParts) partNameCounts.set(name, (partNameCounts.get(name) ?? 0) + 1);

  const updateSelection = useCallback((id: string) => {
    const organ = linkedOrgan(id);
    setSelection((current) => ({ id, organ: organ ?? current.organ }));
    setPartLayer(null);
    if (organ) replaceSelectedOrgan(window, organ);
  }, []);

  useEffect(() => {
    let disposed = false;
    let instance: BodyViewer | null = null;
    void (async () => {
      try {
        const { BodyViewer } = await import("../lib/three/body-viewer");
        if (disposed || !mount.current) return;
        instance = new BodyViewer(mount.current, t.model, updateSelection);
        await instance.load();
        if (disposed) return;
        viewer.current = instance;
        setStatus("ready");
      } catch {
        if (disposed) return;
        instance?.dispose();
        instance = null;
        setStatus("failed");
      }
    })();
    return () => {
      disposed = true;
      viewer.current = null;
      instance?.dispose();
    };
  }, [attempt, t.model, updateSelection]);

  useEffect(() => {
    const instance = status === "ready" ? viewer.current : null;
    if (!instance) return;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setViewStatus("loading");
      try {
        await instance.setView(layers, selectedId, isolated);
        if (!cancelled) setViewStatus("ready");
      } catch {
        if (!cancelled) setViewStatus("failed");
      }
    })();
    return () => { cancelled = true; };
  }, [isolated, layers, selectedId, status, viewAttempt]);

  function toggleLayer(layer: AdjustableLayer) {
    setIsolated(false);
    setLayers((previous) => previous.includes(layer) ? previous.filter((item) => item !== layer) : [...previous, layer]);
  }

  function selectStructure(id: string) {
    const layer = getBodyPart(id)?.layer ?? bodyStructures.find((entry) => entry.id === id)?.layer;
    if (!layer) return;
    updateSelection(id);
    if (layer !== "skin") setLayers((previous) => previous.includes(layer) ? previous : [...previous, layer]);
  }

  return (
    <div className={"app-shell " + styles.page}>
      <AtlasHeader locale={locale} t={dictionary.ui} view="body" organId={selection.organ} />

      <main className={styles.content}>
        <header className={styles.heading}>
          <Link className={styles.back} href={returnToExplore}><ArrowLeft size={15} aria-hidden /> {t.back}</Link>
          <h1>{t.title}</h1>
          <p>{t.description}</p>
        </header>

        <div className={styles.workspace}>
          <figure className={styles.stage} aria-describedby={referenceId}>
            <div className={styles.viewport}>
              <div ref={mount} className={styles.mount} data-ready={status === "ready"}
                aria-busy={status === "loading" || viewStatus === "loading"} />
              {status === "ready" && viewStatus !== "ready" && (
                <div className={styles.viewNotice}>
                  <span role="status">{viewStatus === "loading" ? t.layerLoading : t.layerUnavailable}</span>
                  {viewStatus === "failed" && (
                    <button className={styles.layerRetry} type="button" onClick={() => setViewAttempt((previous) => previous + 1)}>
                      {t.retry}
                    </button>
                  )}
                </div>
              )}
              {status !== "ready" && (
                <div className={styles.status}>
                  <div className={styles.statusMessage} role="status">
                    <span className={styles.statusIcon}>
                      {status === "loading" ? <LoaderCircle className={styles.spinner} size={22} aria-hidden /> : <CircleAlert size={22} aria-hidden />}
                    </span>
                    <span>{status === "loading" ? t.loading : t.unavailable}</span>
                  </div>
                  {status === "failed" && (
                    <button className={styles.action} type="button" onClick={() => {
                      setStatus("loading");
                      setAttempt((previous) => previous + 1);
                    }}>{t.retry}</button>
                  )}
                </div>
              )}
            </div>
          </figure>

          <aside className={styles.sideCards} aria-label={t.structures}>
            <section className={styles.panel} aria-label={t.layers}>
              <div className={styles.viewerControls}>
                <fieldset className={styles.layers} disabled={status !== "ready"}>
                  <legend>{t.layers}</legend>
                  <div className={styles.layerOptions}>
                    {adjustableLayers.map((layer) => {
                      const Icon = layerIcons[layer];
                      return (
                        <label className={styles.layer} key={layer}>
                          <Icon size={17} strokeWidth={1.7} aria-hidden />
                          <span>{t[layer]}</span>
                          <input type="checkbox" checked={layers.includes(layer)} onChange={() => toggleLayer(layer)} />
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <div className={styles.cameraControls}>
                  <span id={referenceId} className={styles.reference}>
                    <PersonStanding size={17} strokeWidth={1.7} aria-hidden /> {t.reference}
                  </span>
                  <button className={styles.reset} type="button" disabled={status !== "ready"} onClick={() => {
                    viewer.current?.reset();
                    mount.current?.scrollIntoView({ block: "nearest" });
                  }}>
                    <RotateCcw size={15} aria-hidden /> {t.reset}
                  </button>
                </div>
              </div>

              <footer className={styles.credits}>
                <span>{t.credits}</span>
                <p>
                  <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/">BodyParts3D</a> © The Database Center for Life Science ·{" "}
                  <a href="https://github.com/ImliStack/Body-Atlas-3D/blob/b0e04f6e058c767d51c1529369b7545315c5c6bd/public/ATTRIBUTION.md">ImliStack Body Atlas 3D</a> ·{" "}
                  <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
                </p>
              </footer>
            </section>

            <section className={styles.panel} aria-label={t.select}>
              <label className={styles.select}>
                <span>{t.select}</span>
                <span className={styles.selectControl}>
                  <select value={selected?.id ?? ""} onChange={(event) => selectStructure(event.currentTarget.value)}>
                    <option value="" disabled hidden>{t.select}</option>
                    {bodyLayers.map((layer) => (
                      <optgroup key={layer} label={t[layer]}>
                        {bodyStructures.filter((structure) => structure.layer === layer).map((structure) => (
                          <option key={structure.id} value={structure.id}>{getBodyLabel(structure, locale.code, dictionary.organs)}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <ChevronDown size={16} aria-hidden />
                </span>
              </label>

              <details className={styles.partPicker} onToggle={(event) => setShowParts(event.currentTarget.open)}>
                <summary>
                  <ListTree size={17} strokeWidth={1.7} aria-hidden />
                  <span>{t.individualStructures}</span>
                  <span className={styles.disclosureToggle} aria-hidden="true">
                    <Plus className={styles.expandIcon} size={16} />
                    <Minus className={styles.collapseIcon} size={16} />
                  </span>
                </summary>
                {showParts && (
                  <div className={styles.partControls}>
                    {locale.code === "hi" && <p>{t.sourceNames}</p>}
                    <label className={styles.select}>
                      <span>{t.partLayer}</span>
                      <span className={styles.selectControl}>
                        <select value={displayedPartLayer} onChange={(event) => {
                          const layer = bodyLayers.find((id) => id === event.currentTarget.value);
                          if (layer) setPartLayer(layer);
                        }}>
                          {bodyLayers.map((layer) => <option key={layer} value={layer}>{t[layer]}</option>)}
                        </select>
                        <ChevronDown size={16} aria-hidden />
                      </span>
                    </label>
                    <label className={styles.select}>
                      <span>{t.structures}</span>
                      <span className={styles.selectControl}>
                        <select
                          value={selectedPart?.layer === displayedPartLayer ? selectedPart.id : ""}
                          onChange={(event) => selectStructure(event.currentTarget.value)}
                        >
                          <option value="" disabled hidden>{t.select}</option>
                          {displayedParts.map(({ id, name }) => (
                            <option key={id} value={id} lang="en">{(partNameCounts.get(name) ?? 0) > 1 ? `${name} (${id})` : name}</option>
                          ))}
                        </select>
                        <ChevronDown size={16} aria-hidden />
                      </span>
                    </label>
                  </div>
                )}
              </details>

              {selectedLayer && (
                <div className={styles.selection}>
                  <div className={styles.selectionHeader} aria-live="polite">
                    <div>
                      <small>{lesson ? dictionary.organs[lesson].system : t[selectedLayer]}</small>
                      <h2 lang={selectedPart ? "en" : undefined}>{selectedLabel}</h2>
                    </div>
                    {lesson && <img src={`/anatomy/${lesson}/thumb.webp`} height={64} width={64} alt="" decoding="async" />}
                  </div>
                  {lesson && <p>{dictionary.organs[lesson].description}</p>}
                  <div className={styles.actions}>
                    {lesson && (
                      <Link className={styles.lesson} href={`${explorePath}?organ=${lesson}`}>
                        {t.openOrgan}<ArrowRight size={17} aria-hidden />
                      </Link>
                    )}
                    <button className={styles.action} type="button"
                      disabled={status !== "ready" || viewStatus !== "ready" ||
                        (!isolated && selectedLayer !== "skin" && !layers.includes(selectedLayer))}
                      onClick={() => {
                        viewer.current?.focusSelected();
                        mount.current?.scrollIntoView({ block: "nearest" });
                      }}>
                      <ZoomIn size={17} aria-hidden />
                      {t.focusStructure}
                    </button>
                    <button className={styles.action} type="button" disabled={status !== "ready"}
                      data-isolated={isolated}
                      onClick={() => setIsolated((previous) => !previous)}>
                      {isolated ? <ArrowDownRight size={17} aria-hidden /> : <Focus size={17} aria-hidden />}
                      {isolated ? t.showBody : t.isolate}
                    </button>
                  </div>
                </div>
              )}

            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
