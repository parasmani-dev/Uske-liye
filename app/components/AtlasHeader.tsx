"use client";

import Link from "next/link";
import { BookOpen, BrainCircuit, ChevronDown, Compass, Globe, LibraryBig, PersonStanding, Share2 } from "lucide-react";
import { locales, type LocaleConfig } from "../i18n/config";
import type { UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";

const navigation = [
  { view: "explore", icon: Compass },
  { view: "body", icon: PersonStanding },
  { view: "systems", icon: BrainCircuit },
  { view: "lessons", icon: BookOpen },
  { view: "library", icon: LibraryBig },
  { view: "compare", icon: Share2 },
] as const;

export function AtlasHeader({
  locale, t, view, organId, detail, compareWith,
}: {
  locale: LocaleConfig;
  t: UiDictionary;
  view: "home" | (typeof navigation)[number]["view"];
  organId: OrganId;
  detail?: OrganId;
  compareWith?: OrganId;
}) {
  const home = `/${locale.code}`;
  const query = organId === "heart" ? "" : `?organ=${organId}`;

  return (
    <header className="topbar">
      <Link className="brand" href={home} prefetch={false} aria-label={t.brand.home} aria-current={view === "home" ? "page" : undefined}>
        <img className="brand-mark" src="/favicon.svg" width={40} height={40} alt="" decoding="async" />
        <strong>Anatomy<span>4U</span></strong>
        <em>{t.brand.tagline}</em>
      </Link>
      <nav className="main-nav" aria-label={t.nav.primary}>
        {navigation.map(({ view: destination, icon: Icon }) => {
          const current = view === destination;
          const label = destination === "body" ? t.body.title : t.nav[destination];
          const path = `${home}/${destination}`;
          const selection = destination === "compare" && compareWith
            ? `?organ=${organId}&with=${compareWith}`
            : query;
          return (
            <Link
              key={destination}
              className={current ? "active" : undefined}
              href={path + selection}
              prefetch={false}
              aria-current={current ? "page" : undefined}
              aria-label={label}
            >
              <Icon size={17} aria-hidden />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="language-switcher" title={t.language.label}>
        <Globe className="language-globe" size={16} aria-hidden />
        <ChevronDown className="language-chevron" size={14} aria-hidden />
        <select
          className="atlas-select"
          name="language"
          aria-label={t.language.choose}
          value={locale.code}
          onChange={(event) => {
            const next = locales.find((entry) => entry.code === event.currentTarget.value);
            if (!next || next.code === locale.code) return;
            const url = new URL(window.location.href);
            const suffix = view === "home" ? "" : `/${view}${detail ? `/${detail}` : ""}`;
            url.pathname = `/${next.code}${suffix}`;
            if (detail || (organId === "heart" && !compareWith)) url.searchParams.delete("organ");
            else url.searchParams.set("organ", organId);
            if (compareWith) url.searchParams.set("with", compareWith);
            window.location.assign(url);
          }}
        >
          {locales.map((entry) => (
            <option key={entry.code} value={entry.code} lang={entry.code}>
              {entry.nativeName}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}
