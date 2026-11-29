import type { OrganId } from "../lib/anatomy-data";
import type { Dictionary, LessonContentDictionary, OrganContentDictionary, SystemContentDictionary, UiDictionary } from "./types";
import { defaultLocale } from "./config";

/** Explicit maps keep each locale in its own chunk while staying statically
 *  analysable by both build pipelines (next build and vinext/Vite). */
const uiLoaders: Record<string, () => Promise<UiDictionary>> = {
  en: () => import("./ui/en").then((m) => m.ui),
  hi: () => import("./ui/hi").then((m) => m.ui),
};

const organLoaders: Record<string, () => Promise<OrganContentDictionary>> = {
  en: () => import("./organs/en").then((m) => m.organs),
  hi: () => import("./organs/hi").then((m) => m.organs),
};

const lessonLoaders: Record<string, () => Promise<LessonContentDictionary>> = {
  en: () => import("./lessons/en").then((m) => m.lessons),
  hi: () => import("./lessons/hi").then((m) => m.lessons),
};

const systemLoaders: Record<string, () => Promise<SystemContentDictionary>> = {
  en: () => import("./systems/en").then((m) => m.systems),
  hi: () => import("./systems/hi").then((m) => m.systems),
};

export async function getSystem(locale: string, organ: OrganId) {
  const systems = await (systemLoaders[locale] ?? systemLoaders[defaultLocale])();
  return systems[organ];
}

export async function getLesson(locale: string, organ: OrganId) {
  const lessons = await (lessonLoaders[locale] ?? lessonLoaders[defaultLocale])();
  return lessons[organ];
}

export async function getDictionary(locale: string): Promise<Dictionary> {
  const ui = await (uiLoaders[locale] ?? uiLoaders[defaultLocale])();
  const organs = await (organLoaders[locale] ?? organLoaders[defaultLocale])();
  return { ui, organs };
}
