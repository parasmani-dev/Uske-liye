
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { ui } from "../app/i18n/ui/en.ts";
import { organs } from "../app/i18n/organs/en.ts";
import * as merge from "../app/i18n/merge.ts";
import { locales } from "../app/i18n/config.ts";
import { getDictionary } from "../app/i18n/dictionaries.ts";
import * as uiTypes from "../app/i18n/types.ts";
import { organStructures, structureById } from "../app/lib/anatomy-data.ts";
import { replaceSelectedOrgan } from "../app/lib/anatomy-routing.ts";
import { motionStepMs } from "../app/lib/three/flow-types.ts";

const heart = merge.buildOrgans(organs)[0];
function compileComponent(name, transform = (source) => source) {
  const source = readFileSync(new URL(`../app/components/${name}.tsx`, import.meta.url), "utf8");
  return ts.transpileModule(transform(source), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

const mockViewerImport = (source) => source.replace('import("../lib/three/viewer")', "loadViewer()");
const js = compileComponent("OrganViewer", (source) => mockViewerImport(source).replace("function LabelQuiz", "export function LabelQuiz"));
const atlasJs = compileComponent("AnatomyApp", (source) => source.replace("function LearningModal", "export function LearningModal"));
const motionJs = compileComponent("OrganAnimation", mockViewerImport);
const comparisonJs = compileComponent("OrganComparison");
const learningContentJs = compileComponent("OrganLearningContent");
const headerJs = compileComponent("AtlasHeader");
const atlasCompareJs = compileComponent("AtlasCompare", (source) => source.replace("function ComparisonColumn", "export function ComparisonColumn"));

function harness(reducedMotion = false, href = "https://anatomy4u.test/en/explore") {
  const state = [], timers = new Map(), frames = new Map(), scrolls = [];
  let cursor = 0, nextTimer = 0, now = 0, effects = [], resolveImport;
  const window = {
    location: {
      get href() { return href; },
      get search() { return new URL(href).search; },
      assign(url) { href = new URL(url, href).href; },
    },
    history: {
      state: {},
      replaceState(state, _title, url) { this.state = state; window.location.assign(url); },
    },
    matchMedia() { return { matches: reducedMotion, addEventListener() {}, removeEventListener() {} }; },
    setTimeout(callback, delay) { const id = ++nextTimer; timers.set(id, { callback, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(callback) { const id = ++nextTimer; frames.set(id, callback); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    scrollTo(x, y) { scrolls.push([x, y]); },
  };
  const react = {
    useRef(value) { const i = cursor++; return state[i] ?? (state[i] = { current: value }); },
    useState(value) {
      const i = cursor++;
      if (!(i in state)) state[i] = typeof value === "function" ? value() : value;
      return [state[i], (next) => { state[i] = typeof next === "function" ? next(state[i]) : next; }];
    },
    useEffect(callback, deps) {
      const i = cursor++, previous = state[i];
      if (deps && previous?.deps && deps.length === previous.deps.length &&
        deps.every((value, j) => Object.is(value, previous.deps[j]))) return;
      const slot = { deps };
      state[i] = slot;
      effects.push(() => { previous?.cleanup?.(); slot.cleanup = callback(); });
    },
    useCallback(callback) { cursor++; return callback; },
    useSyncExternalStore(_subscribe, snapshot) { cursor++; return snapshot(); },
    useMemo(callback, deps) {
      const i = cursor++, previous = state[i];
      if (previous && deps.length === previous.deps.length &&
        deps.every((value, j) => Object.is(value, previous.deps[j]))) return previous.value;
      const value = callback();
      state[i] = { deps, value };
      return value;
    },
  };
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react,
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: Symbol("Fragment") },
    "lucide-react": new Proxy({}, { get: (_, key) => key }),
    "next/link": { default: "a" },
    "next/image": { default: "img" },
    "../i18n/types": uiTypes,
    "../i18n/config": { locales },
    "../i18n/merge": merge,
    "../lib/anatomy-routing": { replaceSelectedOrgan },
    "./AtlasHeader": {},
    "./OrganViewer": { OrganViewer: "OrganViewer" },
    "./OrganAnimation": { OrganAnimation: "OrganAnimation" },
    "./OrganComparison": {},
    "./OrganLearningContent": {},
    "../lib/three/flow-types": { motionStepMs },
    gsap: { gsap: {} },
  };
  const exports = {};
  const loadViewer = () => new Promise((resolve) => { resolveImport = resolve; });
  Function("require", "exports", "loadViewer", "window", js)(
    (name) => modules[name], exports, loadViewer, window,
  );
  function render(quizActive = false) {
    cursor = 0;
    effects = [];
    const tree = exports.OrganViewer({
      organ: heart, t: ui, autoRotate: true, onAutoRotate() {}, quizActive, onQuizExit() {},
    });
    state[0].current ??= { nodeName: "DIV" };
    for (const effect of effects) effect();
    return tree;
  }
  function advance(ms) {
    for (const [id, entry] of timers) {
      if (entry.delay > ms) continue;
      timers.delete(id);
      entry.callback();
    }
  }
  function renderComponent(Component, props, bindRefs) {
    cursor = 0;
    effects = [];
    const tree = Component(props);
    bindRefs?.(tree);
    for (const effect of effects) effect();
    return tree;
  }
  const atlas = {};
  Function("require", "exports", comparisonJs)((name) => modules[name], modules["./OrganComparison"]);
  Function("require", "exports", learningContentJs)((name) => modules[name], modules["./OrganLearningContent"]);
  Function("require", "exports", "window", headerJs)((name) => modules[name], modules["./AtlasHeader"], window);
  Function("require", "exports", "window", "Image", atlasJs)((name) => modules[name], atlas, window, class {});
  const atlasCompare = {};
  Function("require", "exports", "window", atlasCompareJs)((name) => modules[name], atlasCompare, window);
  const player = {};
  Function("require", "exports", "window", "loadViewer", motionJs)((name) => modules[name], player, window, loadViewer);
  return {
    render, renderComponent, Atlas: atlas.AnatomyApp, LabelQuiz: exports.LabelQuiz, LearningModal: atlas.LearningModal,
    AtlasCompare: atlasCompare.AtlasCompare,
    ComparisonColumn: atlasCompare.ComparisonColumn,
    location: window.location,
    OrganViewer: exports.OrganViewer,
    advance, resolveImport: (value) => resolveImport(value),
    OrganAnimation: player.OrganAnimation,
    frames, scrolls,
    unmount() { state.forEach((slot) => slot?.cleanup?.()); },
    frame() {
      now += 16;
      const queued = [...frames.values()];
      frames.clear();
      queued.forEach((callback) => callback(now));
    },
  };
}

function find(node, predicate) {
  if (Array.isArray(node)) return node.map((child) => find(child, predicate)).find(Boolean);
  if (!node?.props) return undefined;
  return predicate(node) ? node : find(node.props.children, predicate);
}

function assertDefinitionList(dialog, expected) {
  const list = find(dialog, (node) => node.type === "dl");
  assert.ok(list, "definition list");
  assert.deepEqual(list.props.children.map((row) =>
    row.props.children.map((cell) => cell.props.children)), expected);
}

function renderAnimation(screen, organ = heart, t = ui) {
  return screen.renderComponent(screen.OrganAnimation, { organ, t }, (tree) => {
    find(tree, (node) => node.props.className === "motion-model").props.ref.current = { nodeName: "DIV" };
  });
}

test("animation loads the selected GLB and advances, pauses, seeks, and replays", async () => {
  const screen = harness();
  const { Viewer, instances } = fakeRenderer();
  const render = () => renderAnimation(screen);
  const caption = () => find(render(), (node) => node.props.className === "motion-caption").props.children[1];
  const play = () => find(render(), (node) => node.props.className === "motion-play");
  const advance = (milliseconds) => {
    for (let elapsed = 0; elapsed <= milliseconds; elapsed += 16) screen.frame();
  };
  assert.equal(play().props.disabled, true);
  assert.equal(screen.frames.size, 0);
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  assert.equal(instances[0].model, heart.model);
  assert.equal(instances[0].motion, "heart");
  assert.deepEqual(instances[0].hotspots, []);
  instances[0].callbacks.onLoading(false, 1);
  assert.equal(caption(), heart.motion.steps[0].detail);
  assert.equal(play().props.children[1], ui.motion.pause);
  assert.equal(screen.frames.size, 1);
  advance(motionStepMs + 64);
  assert.equal(caption(), heart.motion.steps[1].detail);
  assert.equal(instances[0].pose[0], 1);
  const slow = () => find(render(), (node) => node.type === "button" && node.props.children === ui.motion.slow);
  const internal = () => find(render(), (node) => node.type === "button" && Array.isArray(node.props.children) && node.props.children.includes(ui.motion.internal));
  assert.equal(internal().props["aria-pressed"], true);
  internal().props.onClick();
  assert.equal(internal().props["aria-pressed"], false);
  assert.equal(instances[0].internalPaths, false);
  slow().props.onClick();
  assert.equal(slow().props["aria-pressed"], true);
  const previous = instances[0].pose[1];
  advance(128);
  assert.ok(Math.abs(instances[0].pose[1] - previous - 0.064) < 0.001);
  slow().props.onClick();
  render();
  play().props.onClick();
  assert.equal(play().props.children[1], ui.cards.playAnimation);
  assert.equal(screen.frames.size, 0);
  const lastStep = heart.motion.steps[2];
  find(render(), (node) => node.type === "button" && node.props.children === lastStep.title).props.onClick();
  assert.equal(caption(), lastStep.detail);
  assert.deepEqual(instances[0].pose, [2, 0]);
  assert.equal(screen.frames.size, 0);
  play().props.onClick();
  assert.equal(caption(), lastStep.detail);
  assert.equal(screen.frames.size, 1);
  const replay = find(render(), (node) => node.type === "button" && [].concat(node.props.children).includes(ui.motion.replay));
  replay.props.onClick();
  assert.equal(caption(), heart.motion.steps[0].detail);
  assert.equal(play().props.children[1], ui.motion.pause);
  advance(motionStepMs * 3 + 64);
  assert.equal(play().props.children[1], ui.cards.playAnimation);
  assert.equal(screen.frames.size, 0);
  assert.equal(caption(), lastStep.detail);
  replay.props.onClick();
  render();
  screen.unmount();
  assert.equal(instances[0].disposed, true);
  assert.equal(screen.frames.size, 0);
});

test("Explore starts still in reduced motion and lets the learner turn rotation on", async () => {
  const locale = locales[0];
  const dictionary = await getDictionary(locale.code);
  const screen = harness(true);
  const render = () => screen.renderComponent(screen.Atlas, { locale, dictionary });
  const viewer = () => find(render(), (node) => node.type === "OrganViewer").props;
  render();
  assert.equal(viewer().autoRotate, false);
  viewer().onAutoRotate(true);
  assert.equal(viewer().autoRotate, true);
});

test("the language picker preserves the equivalent route and its organ context", async () => {
  const locale = locales.find(({ code }) => code === "en");
  const dictionary = await getDictionary(locale.code);
  const origin = "https://anatomy4u.test";
  const cases = [
    { view: "home", id: "heart", from: "/en?source=class", to: "/hi?source=class" },
    { view: "explore", id: "brain", from: "/en/explore?organ=brain", to: "/hi/explore?organ=brain" },
    { view: "body", id: "liver", from: "/en/body?organ=liver", to: "/hi/body?organ=liver" },
    { view: "library", id: "brain", from: "/en/library?organ=brain", to: "/hi/library?organ=brain" },
    { view: "systems", id: "eyeball", detail: "eyeball", from: "/en/systems/eyeball", to: "/hi/systems/eyeball" },
    { view: "lessons", id: "lungs", detail: "lungs", from: "/en/lessons/lungs?organ=lungs&tag=class", to: "/hi/lessons/lungs?tag=class" },
  ];
  for (const { view, id, detail, from, to } of cases) {
    const screen = harness(false, origin + from);
    const atlas = screen.renderComponent(screen.Atlas, { locale, dictionary, initialOrgan: id });
    const header = find(atlas, (node) => node.type.name === "AtlasHeader");
    const picker = find(header.type({ ...header.props, view, detail }), (node) => node.type === "select");
    picker.props.onChange({ currentTarget: { value: "hi" } });
    assert.equal(screen.location.href, origin + to);
  }
});

test("Explore keeps the selected organ in the URL without dropping other route context", async () => {
  const locale = locales[0];
  const dictionary = await getDictionary(locale.code);
  const origin = "https://anatomy4u.test";
  const path = "/en/explore";
  const screen = harness(false, origin + path + "?organ=liver&tag=a%2Bb#explore");
  const render = () => screen.renderComponent(screen.Atlas, { locale, dictionary, initialOrgan: "liver" });
  const selectOrgan = (id) => {
    const index = organStructures.findIndex((organ) => organ.id === id);
    const list = find(render(), (node) => node.props.className === "organ-list");
    list.props.children[index].props.onClick();
    assert.equal(find(render(), (node) => node.type === "OrganViewer").props.organ.id, id);
  };
  selectOrgan("brain");
  assert.equal(screen.location.href, origin + path + "?organ=brain&tag=a%2Bb#explore");
  selectOrgan("heart");
  assert.equal(screen.location.href, origin + path + "?tag=a%2Bb#explore");
});

test("reduced motion starts paused and still allows stage navigation", async () => {
  const dictionary = await getDictionary("hi");
  const organ = merge.buildOrgans(dictionary.organs)[2];
  const t = dictionary.ui;
  const screen = harness(true);
  const { Viewer, instances } = fakeRenderer();
  const render = () => renderAnimation(screen, organ, t);
  render();
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  instances[0].callbacks.onLoading(false, 1);
  assert.equal(find(render(), (node) => node.props.className === "motion-play").props.children[1], t.cards.playAnimation);
  assert.equal(screen.frames.size, 0);
  find(render(), (node) => node.type === "button" && node.props.children === organ.motion.steps[1].title).props.onClick();
  assert.equal(find(render(), (node) => node.props.className === "motion-caption").props.children[1], organ.motion.steps[1].detail);
  assert.deepEqual(instances[0].pose, [1, 0]);
  assert.equal(instances[0].model, organ.model);
  assert.equal(screen.frames.size, 0);
});

test("the animation waits for a 3D model and can retry a failed load", async () => {
  const screen = harness();
  const { Viewer, instances } = fakeRenderer();
  const render = () => renderAnimation(screen);
  render();
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  instances[0].callbacks.onError();
  const retry = find(render(), (node) => node.type === "button" && node.props.children === ui.quiz.retry);
  assert.ok(retry);
  assert.equal(screen.frames.size, 0);
  retry.props.onClick();
  render();
  assert.equal(instances[0].disposed, true);
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  instances[1].callbacks.onLoading(false, 1);
  assert.equal(find(render(), (node) => node.props.className === "motion-play").props.disabled, false);
  assert.equal(screen.frames.size, 1);
});

function fakeRenderer() {
  const instances = [];
  class Viewer {
    constructor(_mount, callbacks, motion) { this.callbacks = callbacks; this.motion = motion; instances.push(this); }
    setCanvasLabel() {}
    setAuthoring() {}
    setQuizMode(value) { this.quizMode = value; }
    setAutoRotate(value) { this.autoRotate = value; }
    setSuspended(value) { this.suspended = value; }
    setOrgan(model, hotspots) { this.model = model; this.hotspots = hotspots; this.callbacks.onLoading(true, 0); }
    seekMotion(stage, time) { this.pose = [stage, time]; }
    showInternalMotion(visible) { this.internalPaths = visible; }
    dispose() { this.disposed = true; }
  }
  return { Viewer, instances };
}

test("startup applies the latest quiz state after loading the renderer", async () => {
  const { Viewer, instances } = fakeRenderer();
  const screen = harness();
  screen.render();
  screen.render(true);
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  screen.render(true);
  assert.equal(instances[0].autoRotate, false);
  assert.equal(instances[0].quizMode, true);
  instances[0].callbacks.onLoading(false, 1);
  const tree = screen.render(true);
  assert.ok(find(tree, (node) => node.type.name === "LabelQuiz"));
  assert.equal(find(tree, (node) => node.props.className === "hotspot-index"), undefined);
});

test("slow load progress stays visible until the model finishes", async () => {
  const { Viewer, instances } = fakeRenderer();
  const screen = harness();
  screen.render();
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  screen.render();
  screen.advance(900);
  assert.ok(find(screen.render(), (node) => node.props.className === "model-loader"));
  instances[0].callbacks.onLoading(true, 0.35);
  const progress = find(screen.render(), (node) => node.type === "span" && [].concat(node.props.children).join("") === "35%");
  assert.ok(progress);
  instances[0].callbacks.onLoading(false, 1);
  assert.equal(find(screen.render(), (node) => node.props.className === "model-loader"), undefined);
});

test("renderer initialization failure shows artwork and a retry action", async () => {
  const screen = harness();
  screen.render();
  screen.resolveImport({ AnatomyViewer: class {
    constructor() { throw new Error("WebGL unavailable"); }
  } });
  await Promise.resolve();
  await Promise.resolve();
  const tree = screen.render();
  assert.ok(find(tree, (node) => node.props.src === "/anatomy/heart/organ.webp"));
  const retry = find(tree, (node) => node.type === "button" && node.props.children === ui.quiz.retry);
  assert.ok(retry);
  const quiz = find(screen.render(true), (node) => node.type.name === "LabelQuiz");
  assert.equal(quiz.props.textOnly, true);
  const fallback = harness();
  const options = find(fallback.renderComponent(fallback.LabelQuiz, quiz.props), (node) => node.type === "details");
  assert.equal(options.props.open, true);
  assert.equal(find(screen.render(), (node) => node.type.name === "LabelQuiz"), undefined);
  retry.props.onClick();
  screen.render();
  const { Viewer, instances } = fakeRenderer();
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  screen.render();
  instances[0].callbacks.onLoading(false, 1);
  assert.equal(find(screen.render(), (node) => node.props.className === "model-loader"), undefined);
});



test("text quiz choices score once and advance to the next structure", async () => {
  const { Viewer, instances } = fakeRenderer();
  const screen = harness();
  screen.render(true);
  screen.resolveImport({ AnatomyViewer: Viewer });
  await Promise.resolve();
  screen.render(true);
  instances[0].callbacks.onLoading(false, 1);
  const quiz = find(screen.render(true), (node) => node.type.name === "LabelQuiz");

  const round = harness();
  const props = { ...quiz.props, pickRef: { current() {} }, flash() {}, screenY: () => null };
  const render = () => round.renderComponent(round.LabelQuiz, props);
  const prompt = find(render(), (node) => node.props.className === "quiz-prompt");
  const label = find(prompt, (node) => node.type === "strong").props.children;
  const hotspot = heart.hotspots.find((item) => item.label === label);
  const pick = find(render(), (node) => node.type === "button" && node.props.children === hotspot.detail);
  assert.ok(pick);
  pick.props.onClick();
  pick.props.onClick();
  assert.ok(find(render(), (node) => node.props.children === ui.quiz.correct));
  round.advance(1200);
  const step = find(render(), (node) => node.props.className === "quiz-progress");
  assert.equal(step.props.children, "2 of 6");
});

test("Hindi kidney facts render their numerical ranges intact", async () => {
  const screen = harness();
  const locale = locales.find((entry) => entry.code === "hi");
  const dictionary = await getDictionary(locale.code);
  const render = () => screen.renderComponent(screen.Atlas, { locale, dictionary });
  const list = find(render(), (node) => node.props.className === "organ-list").props.children;
  list[4].props.onClick();
  const measure = find(render(), (node) => node.type.name === "Measure" && node.props.children === dictionary.organs.kidneys.weight);
  assert.ok(measure);
  const range = find(measure.type(measure.props), (node) => node.type === "bdi");
  assert.equal(range.props.dir, "ltr");
  assert.equal(range.props.children, "115\u2013175");
});

test("the organ details and library omit bookmark controls", async () => {
  const screen = harness();
  const locale = locales[0];
  const dictionary = await getDictionary(locale.code);
  const atlas = screen.renderComponent(screen.Atlas, { locale, dictionary });
  assert.equal(find(atlas, (node) => node.type === "Bookmark"), undefined);
  const library = find(atlas, (node) => node.props.className === "organ-list");
  assert.equal(library.props.children.length, organStructures.length);
});

test("all organ information panels use the selected locale's facts", async () => {
  for (const locale of locales) {
    const screen = harness();
    const dictionary = await getDictionary(locale.code);
    const render = () => screen.renderComponent(screen.Atlas, { locale, dictionary });
    for (const [index, entry] of organStructures.entries()) {
      const organ = dictionary.organs[entry.id];
      const list = find(render(), (node) => node.props.className === "organ-list");
      list.props.children[index].props.onClick();
      const panel = find(render(), (node) => node.props.className === "info-panel");
      const subject = `${locale.code}/${entry.id}`;
      assert.equal(find(panel, (node) => node.type === "h1").props.children, organ.name, subject);
      assert.equal(find(panel, (node) => node.props.className === "description").props.children, organ.description, subject);
      for (const field of ["size", "weight", "dailyFact", "location", "bloodSupply", "function"]) {
        assert.ok(find(panel, (node) => node.type.name === "Measure" && node.props.children === organ[field]), `${subject}/${field}`);
      }
      for (const [className, value] of [["medical-note", organ.medical], ["fun-note", organ.funFact]]) {
        const note = find(panel, (node) => node.props.className === className);
        assert.ok(find(note, (node) => node.type === "p" && node.props.children.includes(value)), subject);
      }
    }
  }
});

for (const locale of locales) {
  test(`all six resource cards open the selected organ's content in ${locale.code}`, async () => {
    const screen = harness();
    const dictionary = await getDictionary(locale.code);
    const t = dictionary.ui;
    const render = () => screen.renderComponent(screen.Atlas, { locale, dictionary });
    const infoPanel = find(render(), (node) => node.props.className === "info-panel");
    const actions = find(infoPanel, (node) => node.props.className === "action-grid");
    assert.deepEqual(actions.props.children.map((button) => button.props.children.at(-1)), [
      t.info.animate,
      t.info.quiz,
    ]);
    assert.equal(find(infoPanel, (node) => node.props.className === "lesson-button"), undefined);

    const cases = [
      [t.info.viewLesson, "lesson"],
      [t.cards.exploreTissue, "tissue"],
      [t.cards.openComparison, "comparison"],
      [t.info.animate, "animation"],
      [t.cards.seeAll, "conditions"],
      [t.cards.seeSystem, "system"],
    ];
    for (const [index, entry] of organStructures.entries()) {
      find(render(), (node) => node.props.className === "organ-list").props.children[index].props.onClick();
      const current = dictionary.organs[entry.id];
      const reference = dictionary.organs[entry.comparisonId];
      const section = find(render(), (node) => node.props.className === "learning-cards");
      assert.equal(section.props["aria-label"], uiTypes.format(t.cards.resources, { organ: current.name }));
      const cards = section.props.children;
      assert.equal(cards.length, cases.length, entry.id);
      assert.ok(cards.every((card) => card.type === "article"));

      const titles = {
        lesson: uiTypes.format(t.modal.insideTitle, { organ: current.name }),
        tissue: current.tissue,
        comparison: current.comparison,
        animation: uiTypes.format(t.modal.motionTitle, { organ: current.name }),
        conditions: t.cards.commonConditions,
        system: uiTypes.format(t.modal.bodyTitle, { organ: current.name }),
      };
      for (const [cardIndex, [label, expected]] of cases.entries()) {
        const button = find(cards[cardIndex], (node) => node.type === "button");
        assert.ok(button?.props.children.includes(label), `${entry.id} ${label}`);
        assert.equal(button.props["aria-haspopup"], "dialog");
        button.props.onClick();
        const modal = find(render(), (node) => node.type.name === "LearningModal");
        assert.equal(modal.props.type, expected);
        assert.equal(modal.props.organ.id, entry.id);
        const popup = harness();
        const dialog = popup.renderComponent(popup.LearningModal, modal.props);
        assert.equal(dialog.type, "dialog");
        const heading = find(dialog, (node) => node.type === "h2");
        assert.equal(heading.props.children, titles[expected]);
        assert.equal(dialog.props["aria-labelledby"], heading.props.id);

        let content = dialog;
        if (expected === "lesson" || expected === "system") {
          const learningContent = find(dialog, (node) => node.type.name === "OrganLearningContent");
          assert.ok(learningContent, `${locale.code}/${entry.id}/${expected}`);
          assert.equal(learningContent.props.type, expected);
          assert.equal(learningContent.props.organ.id, entry.id);
          content = learningContent.type(learningContent.props);
        }
        const hasSummary = (summary) => assert.ok(find(content,
          (node) => node.type === "p" && node.props.children === summary));
        const hasArtwork = (asset) => {
          const artwork = find(content, (node) => node.type === "img" || node.type.name === "OrganArt");
          assert.ok(artwork);
          const image = artwork.type === "img" ? artwork : artwork.type(artwork.props);
          assert.equal(image.props.src, `/anatomy/${entry.id}/${asset}.webp`);
        };
        if (expected === "animation") {
          assert.equal(find(dialog, (node) => node.type === "OrganAnimation").props.organ.id, entry.id);
        }
        if (expected === "lesson") {
          hasSummary(current.description);
          assertDefinitionList(content, modal.props.organ.hotspots.map(({ label, detail }) => [label, detail]));
        }
        if (expected === "tissue") {
          hasArtwork("microscopic");
          hasSummary(current.tissueDetails.summary);
          assertDefinitionList(dialog, current.tissueDetails.features.map(({ name, detail }) => [name, detail]));
        }
        if (expected === "conditions") {
          assertDefinitionList(dialog, current.conditions.map(({ name, detail }) => [name, detail]));
        }
        if (expected === "system") {
          hasArtwork("location");
          hasSummary(current.systemDetails.summary);
          hasSummary(current.systemDetails.connections);
          assertDefinitionList(content, [
            [t.info.location, current.location],
            [t.modal.system, current.system],
            [t.modal.primaryRole, current.function],
            [t.modal.bloodSupply, current.bloodSupply],
          ]);
        }
        if (expected === "comparison") {
          const comparison = find(dialog, (node) => node.type.name === "OrganComparison");
          const table = find(comparison.type(comparison.props), (node) => node.type === "table");
          assert.equal(table.props["aria-label"], t.compare.title);
          for (const [specimen, name] of [[entry.id, current.name], [entry.comparisonId, reference.name]]) {
            const column = find(table, (node) => node.type === "th" && node.props.scope === "col" &&
              find(node, (child) => child.type === "span" && child.props.children === name));
            assert.equal(find(column, (node) => node.type === "img").props.src, `/anatomy/${specimen}/organ.webp`);
          }
          const body = find(table, (node) => node.type === "tbody");
          assert.deepEqual(body.props.children.map((row) => {
            const [label, values] = row.props.children;
            assert.equal(label.props.scope, "row");
            return [label.props.children, ...values.map((cell) => cell.props.children)];
          }), [
            [t.modal.system, current.system, reference.system],
            [t.info.size, current.size, reference.size],
            [t.info.weight, current.weight, reference.weight],
            [t.info.function, current.function, reference.function],
          ]);
        }
        find(dialog, (node) => node.type === "button" && node.props["aria-label"] === t.modal.close).props.onClick();
        assert.equal(find(render(), (node) => node.type.name === "LearningModal"), undefined);
      }
    }
  });

  test(`comparison stays in the resource cards and supports backdrop dismissal in ${locale.code}`, async () => {
    const screen = harness();
    const dictionary = await getDictionary(locale.code);
    const t = dictionary.ui;
    const render = () => screen.renderComponent(screen.Atlas, { locale, dictionary });
    const popup = harness();
    const viewerScreen = harness();
    find(render(), (node) => node.props.className === "organ-list").props.children[4].props.onClick();
    const viewer = find(render(), (node) => node.type === "OrganViewer");
    const viewerTree = viewerScreen.renderComponent(viewerScreen.OrganViewer, viewer.props);
    const toolbar = find(viewerTree, (node) => node.props.className === "viewer-tools");
    assert.deepEqual(toolbar.props.children.map((button) => button.props["aria-label"]), [
      t.tools.rotate, t.tools.zoom, t.tools.layers, t.tools.reset,
    ]);
    const cards = find(render(), (node) => node.props.className === "learning-cards");
    const compareButton = find(cards, (node) => node.type === "button" && node.props.children.includes(t.cards.openComparison));
    const getModal = () => find(render(), (node) => node.type.name === "LearningModal");
    assert.equal(getModal(), undefined);
    compareButton.props.onClick();
    const modal = getModal();
    assert.equal(modal.props.type, "comparison");
    assert.equal(modal.props.organ.id, "kidneys");
    const dialog = popup.renderComponent(popup.LearningModal, modal.props);
    const backdrop = {};
    const outside = { target: backdrop, currentTarget: backdrop };
    dialog.props.onPointerDown({ ...outside, target: {} });
    dialog.props.onClick(outside);
    assert.ok(getModal(), "a drag starting inside the content does not close the dialog");
    dialog.props.onPointerDown(outside);
    dialog.props.onClick(outside);
    assert.equal(getModal(), undefined);
    compareButton.props.onClick();
    let defaultPrevented = false;
    popup.renderComponent(popup.LearningModal, getModal().props).props.onCancel({
      preventDefault() { defaultPrevented = true; },
    });
    assert.equal(defaultPrevented, true);
    assert.equal(getModal(), undefined);
  });

  test(`the compare page updates both specimens and preserves each viewer's controls in ${locale.code}`, async () => {
    const dictionary = await getDictionary(locale.code);
    const t = dictionary.ui;
    const origin = "https://anatomy4u.test";
    const path = `/${locale.code}/compare`;
    const page = harness(false, `${origin}${path}?entry=atlas#specimens`);
    const left = harness();
    const right = harness();
    const props = { locale, t, organs: merge.buildOrgans(dictionary.organs), firstId: "heart", secondId: "brain" };
    const render = () => page.renderComponent(page.AtlasCompare, props);
    const column = (screen, index) => {
      const grid = find(render(), (node) => node.props.className === "comparison-page-grid");
      return screen.renderComponent(screen.ComparisonColumn, grid.props.children[index].props);
    };
    const first = () => column(left, 0);
    const second = () => column(right, 1);
    const select = (tree) => find(tree, (node) => node.type === "select");
    const choices = (tree) => find(tree, (node) => node.props.className === "comparison-picker-options").props.children;
    const choose = (tree, value) => choices(tree).find((button) => button.props.value === value).props.onClick();
    const viewer = (tree) => find(tree, (node) => node.type === "OrganViewer").props;
    const assertColumn = (tree, name, id, otherId) => {
      const picker = find(tree, (node) => node.props.className === "comparison-picker-trigger");
      assert.equal(picker.props.popoverTarget, `comparison-${name}-options`);
      const buttons = choices(tree);
      assert.equal(buttons.length, organStructures.length);
      assert.deepEqual(buttons.filter((option) => option.props["aria-pressed"]).map((option) => option.props.value), [id]);
      assert.deepEqual(buttons.filter((option) => option.props.disabled).map((option) => option.props.value), [otherId]);
      assert.equal(viewer(tree).organ.id, id);
      assert.equal(viewer(tree).organ.model, structureById[id].model);
      assert.equal(viewer(tree).quizActive, false);
      assert.equal(viewer(tree).compact, true);
      assert.equal(find(tree, (node) => node.type === "h2").props.children, dictionary.organs[id].name);
    };
    const header = () => {
      const node = find(render(), (item) => item.type.name === "AtlasHeader");
      return node.type(node.props);
    };
    const assertPair = (firstId, secondId) => {
      assertColumn(first(), "organ", firstId, secondId);
      assertColumn(second(), "with", secondId, firstId);
    };

    assertPair("heart", "brain");
    choose(first(), "brain");
    choose(second(), "heart");
    assertPair("heart", "brain");
    assert.equal(page.location.href, `${origin}${path}?entry=atlas#specimens`);

    choose(second(), "lungs");
    assertPair("heart", "lungs");
    assert.equal(page.location.href, `${origin}${path}?entry=atlas&organ=heart&with=lungs#specimens`);
    const activeLink = find(header(), (node) => node.props["aria-current"] === "page");
    assert.equal(activeLink.props.href, `${path}?organ=heart&with=lungs`);

    choose(first(), "liver");
    assertPair("liver", "lungs");
    assert.equal(page.location.href, `${origin}${path}?entry=atlas&organ=liver&with=lungs#specimens`);

    assert.equal(viewer(first()).autoRotate, false);
    assert.equal(viewer(second()).autoRotate, false);
    viewer(first()).onAutoRotate(true);
    assert.equal(viewer(first()).autoRotate, true);
    assert.equal(viewer(second()).autoRotate, false);
    viewer(second()).onAutoRotate(true);
    viewer(first()).onAutoRotate(false);
    assert.equal(viewer(first()).autoRotate, false);
    assert.equal(viewer(second()).autoRotate, true);

    const details = find(render(), (node) => node.type.name === "ComparisonDetails");
    assert.deepEqual(details.props.organs.map(({ id }) => id), ["liver", "lungs"]);

    choose(first(), "heart");
    const nextLocale = locales.find((entry) => entry.code !== locale.code);
    const languages = select(header());
    assert.deepEqual(languages.props.children.map((option) => option.props.value), locales.map((entry) => entry.code));
    languages.props.onChange({ currentTarget: { value: nextLocale.code } });
    assert.equal(page.location.href, `${origin}/${nextLocale.code}/compare?entry=atlas&organ=heart&with=lungs#specimens`);
  });

  test(`every organ's quiz scores a full round, offers retry, and exits in ${locale.code}`, async () => {
    const screen = harness();
    const dictionary = await getDictionary(locale.code);
    const t = dictionary.ui;
    const atlas = () => screen.renderComponent(screen.Atlas, { locale, dictionary });
    for (const [index, entry] of organStructures.entries()) {
      find(atlas(), (node) => node.props.className === "organ-list").props.children[index].props.onClick();
      const button = find(atlas(), (node) => node.type === "button" && [].concat(node.props.children).includes(t.info.quiz));
      button.props.onClick();
      assert.deepEqual(screen.scrolls[index], [0, 0], entry.id);
      assert.equal(screen.scrolls.length, index + 1, entry.id);
      const viewer = find(atlas(), (node) => node.type === "OrganViewer");
      assert.equal(viewer.props.quizActive, true, entry.id);
      const { hotspots } = viewer.props.organ;
      const quiz = harness();
      const quizProps = { hotspots, t, pickRef: { current() {} }, flash() {}, screenY: () => null, onExit: viewer.props.onQuizExit };
      const focusCalls = [];
      const render = () => quiz.renderComponent(quiz.LabelQuiz, quizProps, (tree) => {
        for (const className of ["quiz-bar", "quiz-summary"]) {
          const section = find(tree, (node) => node.props.className === className);
          if (section) section.props.ref.current = { focus: (options) => focusCalls.push([className, options]) };
        }
      });
      for (let step = 0; step < hotspots.length; step += 1) {
        const tree = render();
        const prompt = find(tree, (node) => node.props.className === "quiz-prompt");
        const label = find(prompt, (node) => node.type === "strong").props.children;
        const choice = hotspots.find((point) => step === 0 ? point.label !== label : point.label === label);
        const answer = find(tree, (node) => node.type === "button" && node.props.children === choice.detail);
        answer.props.onClick();
        const feedback = step === 0 ? t.quiz.wrong : t.quiz.correct;
        assert.ok(find(render(), (node) => node.props.children === feedback), entry.id);
        quiz.advance(step === 0 ? 2400 : 1200);
      }
      const summary = find(render(), (node) => node.props.className === "quiz-summary");
      const score = uiTypes.format(t.quiz.score, { score: String(hotspots.length - 1), total: String(hotspots.length) });
      assert.ok(find(summary, (node) => node.type === "p" && node.props.children === score), entry.id);
      find(summary, (node) => node.type === "button" && node.props.children === t.quiz.retry).props.onClick();
      const first = find(render(), (node) => node.props.className === "quiz-progress");
      assert.equal(first.props.children, uiTypes.format(t.quiz.progress, { current: "1", total: String(hotspots.length) }));
      assert.deepEqual(focusCalls, [
        ["quiz-bar", { preventScroll: true }],
        ["quiz-summary", { preventScroll: true }],
        ["quiz-bar", { preventScroll: true }],
      ], entry.id);
      find(render(), (node) => node.props["aria-label"] === t.quiz.exit).props.onClick();
      assert.equal(find(atlas(), (node) => node.type === "OrganViewer").props.quizActive, false);
    }
  });
}
