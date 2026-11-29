/** Checks translated string paths, placeholders, and catalog hotspot IDs. */
import { organStructures } from "../app/lib/anatomy-data.ts";
import { locales } from "../app/i18n/config.ts";

const RESET = "[0m";
const red = (s) => `[31m${s}${RESET}`;
const yellow = (s) => `[33m${s}${RESET}`;
const green = (s) => `[32m${s}${RESET}`;
const dim = (s) => `[2m${s}${RESET}`;

const placeholders = (value) => (String(value).match(/\{(\w+)\}/g) ?? []).sort().join(",");

/** Depth-first walk yielding [dottedPath, string] for every leaf string. */
function* strings(node, path = []) {
  for (const [key, value] of Object.entries(node)) {
    const next = [...path, key];
    if (typeof value === "string") yield [next.join("."), value];
    else if (value && typeof value === "object") yield* strings(value, next);
  }
}

const load = async (locale) => ({
  ui: (await import(`../app/i18n/ui/${locale}.ts`)).ui,
  organs: (await import(`../app/i18n/organs/${locale}.ts`)).organs,
  lessons: (await import(`../app/i18n/lessons/${locale}.ts`)).lessons,
  systems: (await import(`../app/i18n/systems/${locale}.ts`)).systems,
});

const base = await load("en");
const expectedHotspots = Object.fromEntries(
  organStructures.map((organ) => [organ.id, organ.hotspots.map((hotspot) => hotspot.id).sort()]),
);
const taByKey = Object.fromEntries(
  organStructures.flatMap((organ) => organ.hotspots.map((h) => [`${organ.id}.${h.id}`, h.ta])),
);

const sourceStrings = new Map(strings(base));
let errors = 0;
let warnings = 0;
const rows = [];

for (const { code } of locales) {
  const dict = await load(code);
  const actual = new Map(strings(dict));
  const issues = [];
  let identical = 0;

  for (const organ of organStructures) {
    const hotspotCopy = dict.organs[organ.id]?.hotspots ?? {};
    const lessonStructures = dict.lessons[organ.id]?.structures ?? {};
    const actualIds = Object.keys(hotspotCopy);
    const expectedIds = expectedHotspots[organ.id];
    for (const id of expectedIds) {
      if (!actualIds.includes(id)) issues.push(`missing hotspot ${organ.id}.${id} (${taByKey[`${organ.id}.${id}`]})`);
      if (!lessonStructures[id]?.trim()) issues.push(`missing lesson structure ${organ.id}.${id}`);
    }
    for (const id of actualIds) {
      if (!expectedIds.includes(id)) issues.push(`unknown hotspot ${organ.id}.${id}`);
    }
    for (const id of Object.keys(lessonStructures)) {
      if (!expectedIds.includes(id)) issues.push(`unknown lesson structure ${organ.id}.${id}`);
    }
    for (const field of ["label", "detail"]) {
      const values = Object.values(hotspotCopy).map((point) => point[field]?.trim().normalize().toLocaleLowerCase(code));
      if (new Set(values).size < values.length) issues.push(`repeated quiz ${field} in ${organ.id}`);
    }
  }

  for (const [path, english] of sourceStrings) {
    const translated = actual.get(path);
    if (!translated?.trim()) {
      issues.push(`missing or empty string ${path}`);
    } else if (placeholders(english) !== placeholders(translated)) {
      issues.push(`placeholder drift ${path}`);
    } else if (code !== "en" && translated === english && !path.includes(".hotspots.")) {
      identical += 1;
    }
  }
  for (const path of actual.keys()) {
    if (!sourceStrings.has(path)) issues.push(`unexpected string ${path}`);
  }

  errors += issues.length;
  warnings += identical;
  rows.push({ code, total: actual.size, identical, issues });
}

console.log(`\n  locale   strings   same-as-en   status`);
console.log(`  ${"-".repeat(46)}`);
for (const row of rows) {
  const status = row.issues.length ? red(`${row.issues.length} error(s)`) : green("ok");
  const same = row.code === "en" ? dim("—") : row.identical ? yellow(String(row.identical)) : green("0");
  console.log(`  ${row.code.padEnd(8)} ${String(row.total).padEnd(9)} ${same.padEnd(21)} ${status}`);
  for (const issue of row.issues) console.log(`      ${issue}`);
}

console.log(
  `\n  ${errors ? red(`${errors} error(s)`) : green("no errors")}` +
  `  ${warnings ? yellow(`${warnings} string(s) identical to English — review`) : ""}\n`,
);
process.exit(errors ? 1 : 0);
