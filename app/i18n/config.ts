/** Script group decides which font pair loads. Keeping this separate from the
 *  locale list means adding a Latin-script locale costs no extra font weight. */
export type ScriptGroup = "latin" | "devanagari";

export type LocaleConfig = {
  code: string;
  /** Endonym — what speakers call the language, shown in the switcher. */
  nativeName: string;
  englishName: string;
  country: string;
  dir: "ltr" | "rtl";
  script: ScriptGroup;
  /** BCP-47 tag for Intl formatting and og:locale. */
  intl: string;
};

export const locales: LocaleConfig[] = [
  { code: "en", nativeName: "English",  englishName: "English",    country: "United States", dir: "ltr", script: "latin",      intl: "en_US" },
  { code: "hi", nativeName: "हिन्दी",     englishName: "Hindi",      country: "India",         dir: "ltr", script: "devanagari", intl: "hi_IN" },
];

export const defaultLocale = "en";
export const localeCodes = locales.map((locale) => locale.code);

export function getLocale(code: string): LocaleConfig {
  return locales.find((locale) => locale.code === code) ?? locales[0];
}

export function isLocale(code: string): boolean {
  return localeCodes.includes(code);
}
