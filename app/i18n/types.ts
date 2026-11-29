import type { OrganId } from "../lib/anatomy-data";

export type OrganMotion = {
  steps: [{ title: string; detail: string }, { title: string; detail: string }, { title: string; detail: string }];
};

/** Prose for one organ. Structure (positions, colours, model) lives in
 *  `anatomy-data.ts`; only translatable text belongs here. */
export type OrganContent = {
  name: string;
  system: string;
  description: string;
  poetic: string;
  size: string;
  weight: string;
  location: string;
  function: string;
  dailyFact: string;
  medical: string;
  bloodSupply: string;
  funFact: string;
  motion: OrganMotion;
  tissue: string;
  tissueDetails: { summary: string; features: { name: string; detail: string }[] };
  systemDetails: { summary: string; connections: string };
  comparison: string;
  conditions: { name: string; detail: string }[];
  /** Keyed by hotspot id — the Terminologia Anatomica term is the anchor. */
  hotspots: Record<string, { label: string; detail: string }>;
};

export type OrganContentDictionary = Record<OrganId, OrganContent>;

export type LessonContent = {
  process: string;
  structures: Record<string, string>;
};

export type LessonContentDictionary = Record<OrganId, LessonContent>;

export type SystemContent = {
  position: string;
  connections: { title: string; detail: string }[];
};

export type SystemContentDictionary = Record<OrganId, SystemContent>;

export type UiDictionary = {
  meta: { title: string; description: string; ogTitle: string; ogDescription: string; imageAlt: string };
  brand: { tagline: string; home: string };
  landing: {
    headline: string; intro: string; exploreAction: string; bodyAction: string;
    organCount: string; layerCount: string;
    featuredTitle: string; featuredIntro: string; libraryAction: string;
    studyTitle: string; studyIntro: string; studyAction: string;
    studySteps: readonly [{ title: string; detail: string }, { title: string; detail: string }, { title: string; detail: string }];
    toolsTitle: string; bodyDetail: string; lessonsDetail: string; compareDetail: string; systemsDetail: string;
  };
  nav: {
    primary: string; explore: string; systems: string; lessons: string; library: string; compare: string; notes: string;
    systemsIntro: string; lessonsIntro: string; libraryIntro: string; endocrineSystem: string;
  };
  lesson: { process: string; tissue: string };
  systemOverview: {
    summaries: {
      cardiovascular: string; nervous: string; respiratory: string; digestive: string;
      urinary: string; sensory: string; endocrine: string; integumentary: string;
    };
    pancreas: { digestive: string; endocrine: string };
  };
  profile: { open: string };
  language: { label: string; choose: string };
  library: {
    title: string; open: string; close: string;
    quoteLine1: string; quoteLine2: string; quoteSign: string;
  };
  tools: { label: string; rotate: string; zoom: string; layers: string; reset: string };
  viewer: {
    unavailable: string;
    title: string; canvas: string; tip: string; tipDrag: string; tipScroll: string; tipClick: string;
    loading: string; autoRotate: string; structures: string;
  };
  body: {
    title: string; description: string; back: string; model: string; reference: string; loading: string; retry: string;
    unavailable: string; select: string; layers: string; organs: string; skeleton: string;
    muscles: string; vessels: string; nerves: string; skin: string; reset: string; focusStructure: string; isolate: string;
    showBody: string; openOrgan: string; structures: string; credits: string; source: string;
    individualStructures: string; sourceNames: string; partLayer: string; layerLoading: string; layerUnavailable: string;
  };
  motion: {
    pause: string; replay: string; stages: string; canvas: string; guide: string;
    oxygenPoor: string; oxygenRich: string; oxygen: string; carbonDioxide: string;
    slow: string; internal: string; chamberGuide: string;
  };
  info: {
    kicker: string; keyFacts: string; size: string; weight: string; daily: string;
    location: string; bloodSupply: string; function: string; medical: string;
    didYouKnow: string; viewLesson: string; animate: string; quiz: string;
  };
  compare: {
    title: string; comparing: string; reference: string; primaryRole: string; scale: string; vs: string; close: string;
    intro: string; chooseFirst: string; chooseSecond: string;
    scaleNote: string; details: string; tissue: string; change: string;
  };
  cards: {
    resources: string; microscopic: string; compareOrgans: string; functionAnimation: string;
    clinicalNotes: string; whereItWorks: string; commonConditions: string;
    exploreTissue: string; openComparison: string; playAnimation: string; seeAll: string; seeSystem: string;
    playAria: string; systemAria: string;
  };
  quiz: {
    textOptions: string;
    start: string; find: string; progress: string; correct: string; wrong: string;
    reveal: string; answer: string; done: string; score: string; retry: string; exit: string; hint: string;
  };
  modal: {
    guided: string; close: string; continueExploring: string;
    quizTitle: string; motionTitle: string; bodyTitle: string; insideTitle: string;
    quizPrompt: string; quizA: string; quizB: string; quizC: string;
    lessonBody: string; systemIntro: string; system: string; primaryRole: string; bloodSupply: string; connections: string;
  };
};

export type Dictionary = { ui: UiDictionary; organs: OrganContentDictionary };

/** Minimal `{name}` interpolation — the copy has no plurals or dates. */
export function format(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
}
