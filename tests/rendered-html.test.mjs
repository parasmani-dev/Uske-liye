import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import worker from "../dist/server/index.js";
import { defaultLocale, locales } from "../app/i18n/config.ts";
import { getDictionary, getLesson, getSystem } from "../app/i18n/dictionaries.ts";
import { format } from "../app/i18n/types.ts";
import { organStructures, structureById } from "../app/lib/anatomy-data.ts";
import { bodyLayers } from "../app/lib/body-anatomy.ts";

const origin = "http://localhost";
const navigationViews = ["explore", "body", "systems", "lessons", "library", "compare"];

async function render(path, method = "GET") {
  return worker.fetch(new Request(origin + path, {
    method,
    headers: { accept: "text/html" },
  }), {
    ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
  }, {
    waitUntil() {},
    passThroughOnException() {},
  });
}

async function renderPage(path) {
  const response = await render(path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type"), /^text\/html\b/, path);
  return response.text();
}

function hrefs(markup) {
  return [...markup.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g)].map((link) => link[1]);
}

function labelledSection(markup, id) {
  const section = markup.match(new RegExp('<section\\b[^>]*aria-labelledby="' + id + '"[^>]*>[\\s\\S]*?</section>'))?.[0];
  assert.ok(section, id);
  return section;
}

function linkUrl(markup) {
  const href = markup.match(/\bhref="([^"]+)"/)?.[1];
  assert.ok(href, markup);
  return new URL(href.replaceAll("&amp;", "&"), origin);
}

function assertRouteMetadata(markup, locale, suffix = "") {
  const path = "/" + locale.code + suffix;
  assert.ok(markup.includes('<html lang="' + locale.code + '" dir="' + locale.dir + '">'), path);
  const links = [...markup.matchAll(/<link\b[^>]*>/g)].map(([link]) => link);
  const canonicals = links.filter((link) => /\brel="canonical"/.test(link)).map(linkUrl);
  assert.deepEqual(canonicals.map(({ pathname, search, hash }) => pathname + search + hash), [path]);
  const alternates = links.filter((link) => /\brel="alternate"/.test(link));
  const expectedLocales = [...locales.map(({ code }) => code), "x-default"].sort();
  assert.deepEqual(alternates.map((link) => link.match(/\bhreflang="([^"]+)"/i)?.[1]).sort(), expectedLocales, path);
  for (const alternate of alternates) {
    const code = alternate.match(/\bhreflang="([^"]+)"/i)[1];
    const { pathname, search, hash } = linkUrl(alternate);
    assert.equal(pathname + search + hash, "/" + (code === "x-default" ? defaultLocale : code) + suffix, path);
  }
}

function assertPrimaryNavigation(markup, locale, t, view) {
  const nav = markup.match(/<nav\b[^>]*class="main-nav"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav);
  assert.ok(nav.includes('aria-label="' + t.nav.primary + '"'));
  const links = [...nav.matchAll(/<a\b[^>]*>/g)].map(([link]) => link);
  const path = "/" + locale.code;
  const brand = markup.match(/<a\b[^>]*class="brand"[^>]*>/)?.[0];
  assert.ok(brand);
  assert.equal(linkUrl(brand).pathname, path);
  assert.deepEqual(links.map((link) => linkUrl(link).pathname), navigationViews.map((destination) => path + "/" + destination));
  assert.deepEqual(links.map((link) => link.match(/\baria-label="([^"]+)"/)?.[1]),
    navigationViews.map((destination) => destination === "body" ? t.body.title : t.nav[destination]));
  const current = links.filter((link) => /\baria-current="(?:page|location)"/.test(link));
  assert.deepEqual(current.map((link) => linkUrl(link).pathname), view ? [path + "/" + view] : []);
  assertLanguagePicker(markup, t.language.choose, locale.code);
}

function assertLanguagePicker(markup, label, locale) {
  const picker = [...markup.matchAll(/<select\b[^>]*>[\s\S]*?<\/select>/g)]
    .find(([select]) => select.includes('aria-label="' + label + '"'))?.[0];
  assert.ok(picker);
  const options = [...picker.matchAll(/<option\b[^>]*>/g)].map(([option]) => option);
  assert.deepEqual(options.map((option) => option.match(/\bvalue="([^"]+)"/)?.[1]), ["en", "hi"]);
  const selected = options.filter((option) => /\bselected\b/.test(option));
  assert.equal(selected.length, 1);
  assert.ok(selected[0].includes('value="' + locale + '"'));
}

test("root redirects to English and removed or unknown locales return 404", async () => {
  const response = await render("/");
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "/en");
  for (const code of ["ar", "de", "es", "fr", "id", "ja", "ko", "pt", "ru", "zh", "zz"]) {
    assert.equal((await render(`/${code}`)).status, 404, code);
  }
});

test("root preserves the query of an old specimen bookmark through both redirects", async () => {
  const query = "?organ=lungs&authoring=1&source=a%2Bb&tag=x%20y&tag=y";
  for (const method of ["GET", "HEAD"]) {
    const response = await render("/" + query, method);
    assert.equal(response.status, 307, method);
    assert.equal(response.headers.get("location"), "/en" + query, method);
  }
  const response = await render("/en" + query);
  assert.equal(response.status, 307);
  const explore = new URL(response.headers.get("location"), origin);
  assert.equal(explore.pathname, "/en/explore");
  assert.deepEqual([...explore.searchParams], [...new URLSearchParams(query)]);
  const { organs } = await getDictionary("en");
  assert.ok((await renderPage(explore.pathname + explore.search)).includes("<h1>" + organs.lungs.name + "</h1>"));
});

function assertBodyBackLink(html, expected) {
  const heading = html.match(/<main\b[^>]*>\s*(<header\b[^>]*>[\s\S]*?<\/header>)/)?.[1];
  assert.ok(heading);
  assert.deepEqual(hrefs(heading), [expected]);
}

for (const locale of locales) {
  const landingPath = "/" + locale.code;
  const explorePath = landingPath + "/explore";

  test("renders the " + locale.code + " landing and links to the atlas", async () => {
    const html = await renderPage(landingPath);
    const { organs, ui } = await getDictionary(locale.code);
    const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
    assert.ok(main);
    const heading = main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
    assert.equal(heading?.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim(), ui.landing.headline);
    assert.ok(html.includes("<title>Anatomy4U</title>"));
    assertRouteMetadata(html, locale);
    assertPrimaryNavigation(html, locale, ui);
    const hero = labelledSection(main, "landing-title");
    assert.ok(hrefs(hero).includes(explorePath));
    assert.ok(hrefs(hero).includes(landingPath + "/body"));
    const number = new Intl.NumberFormat(locale.code);
    const heroFacts = [...hero.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)]
      .map(([, fact]) => fact.replace(/<[^>]*>/g, "").trim());
    assert.deepEqual(heroFacts, [
      format(ui.landing.organCount, { count: number.format(organStructures.length) }),
      format(ui.landing.layerCount, { count: number.format(bodyLayers.length) }),
    ]);

    const study = labelledSection(main, "landing-study-title");
    const steps = study.match(/<ol\b[^>]*>[\s\S]*?<\/ol>/)?.[0];
    assert.ok(steps);
    assert.equal([...steps.matchAll(/<li\b/g)].length, 3);
    assert.ok(steps.includes(ui.info.animate));
    assert.ok(steps.includes(ui.info.quiz));
    assert.match(study, /<img\b[^>]*\bsrc="\/anatomy\/heart\/microscopic\.webp"/);
    assert.ok(hrefs(study).includes(explorePath + "?organ=heart"));

    const featured = labelledSection(main, "landing-featured-title");
    assert.ok(hrefs(featured).includes(landingPath + "/library"));
    const cards = [...featured.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map(([card]) => card);
    assert.equal(cards.length, 3);
    for (const id of ["heart", "brain", "lungs"]) {
      const card = cards.find((entry) => hrefs(entry).includes(explorePath + "?organ=" + id));
      assert.ok(card, id);
      assert.ok(card.includes(organs[id].function), id);
    }

    const tools = labelledSection(main, "landing-tools-title");
    assert.deepEqual(hrefs(tools).sort(), ["/body", "/compare", "/lessons", "/systems"].map((path) => landingPath + path));
    assert.doesNotMatch(html, /\bthree-mount\b/);
  });

  test("renders the " + locale.code + " Explore viewer with localized content and navigation", async () => {
    const html = await renderPage(explorePath);
    const { organs, ui } = await getDictionary(locale.code);
    assertRouteMetadata(html, locale, "/explore");
    assertPrimaryNavigation(html, locale, ui, "explore");
    assert.ok(html.includes("<h1>" + organs.heart.name + "</h1>"));
    assert.ok(html.includes(ui.info.animate + "</button>"));
    assert.ok(html.includes("<title>Anatomy4U</title>"));
    const brand = html.match(/<a\b[^>]*class="brand"[^>]*>[\s\S]*?<\/a>/)?.[0];
    assert.ok(brand);
    assert.ok(brand.includes(`aria-label="${ui.brand.home}"`));
    assert.match(brand, /<img\b(?=[^>]*\bclass="brand-mark")(?=[^>]*\bsrc="\/favicon\.svg")[^>]*>/);
    assert.ok(brand.includes("<strong>Anatomy<span>4U</span></strong>"));
    assert.match(html, /<link\b(?=[^>]*\brel="icon")(?=[^>]*\bhref="\/favicon\.svg")[^>]*>/);
    assert.ok(/property="og:site_name" content="Anatomy4U"/.test(html));
    assert.ok(/property="og:image" content="[^"]+\/anatomy4u-og\.png"/.test(html));
    assert.equal((html.match(/class="organ-item\b[^"]*"/g) ?? []).length, 9);
    assert.ok(html.includes('/anatomy/skin/thumb.webp'));
    assert.doesNotMatch(html, /class="library-page-button"/);
    assert.ok(!html.includes('type="search"'));
    assert.ok(html.includes('class="three-mount"'));
    const toolLabels = [...html.matchAll(/<button\b[^>]*class="tool-button\b[^"]*"[^>]*aria-label="([^"]+)"/g)]
      .map((button) => button[1]);
    assert.deepEqual(toolLabels, [ui.tools.rotate, ui.tools.zoom, ui.tools.layers, ui.tools.reset]);
    assert.doesNotMatch(html, /class="view-caption"/);
    assert.ok(!html.includes('class="profile"'));
  });

  test("redirects old " + locale.code + " organ and authoring URLs to Explore", async () => {
    for (const query of ["?organ=lungs&source=a%2Bb", "?authoring=1", "?authoring=1&authoring=0", "?organ=brain&authoring=1&tag=x&tag=y"]) {
      const response = await render(landingPath + query);
      assert.equal(response.status, 307, query);
      const location = response.headers.get("location");
      assert.ok(location, query);
      const redirected = new URL(location, origin);
      assert.equal(redirected.pathname, explorePath);
      assert.deepEqual([...redirected.searchParams], [...new URLSearchParams(query)]);
    }
    const landing = await renderPage(landingPath + "?authoring=0&authoring=1");
    assert.doesNotMatch(landing, /\bthree-mount\b/);
  });

  test(`renders the localized ${locale.code} Body Atlas route`, async () => {
    const response = await render(`/${locale.code}/body`);
    assert.equal(response.status, 200);
    const html = await response.text();
    const { ui } = await getDictionary(locale.code);
    assertRouteMetadata(html, locale, "/body");
    assertPrimaryNavigation(html, locale, ui, "body");
    assert.ok(html.includes(`<title>${ui.body.title} | Anatomy4U</title>`));
    assert.ok(html.includes(`<h1>${ui.body.title}</h1>`));
    assertBodyBackLink(html, explorePath);
    const sidebar = [...html.matchAll(/<aside\b[^>]*>[\s\S]*?<\/aside>/g)]
      .find(([aside]) => aside.includes(`aria-label="${ui.body.structures}"`))?.[0];
    assert.ok(sidebar);
    const cards = [...sidebar.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/g)];
    assert.equal(cards.length, 2);
    const layersCard = cards.find(([, attributes]) => attributes.includes(`aria-label="${ui.body.layers}"`))?.[2];
    const selectionCard = cards.find(([, attributes]) => attributes.includes(`aria-label="${ui.body.select}"`))?.[2];
    assert.ok(layersCard);
    assert.ok(selectionCard);

    const layerControls = [...layersCard.matchAll(/<fieldset\b[^>]*>[\s\S]*?<\/fieldset>/g)]
      .find(([fieldset]) => fieldset.includes(`<legend>${ui.body.layers}</legend>`))?.[0];
    assert.ok(layerControls);
    const toggles = [...layerControls.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/g)]
      .filter(([label]) => /<input\b[^>]*\btype="checkbox"/.test(label))
      .map(([label]) => label.match(/<span>([^<]*)<\/span>/)?.[1]);
    assert.deepEqual(toggles, [ui.body.organs, ui.body.skeleton, ui.body.muscles, ui.body.vessels, ui.body.nerves]);
    const layerText = layersCard.replace(/<[^>]*>/g, "");
    assert.ok(layerText.includes(ui.body.reference));
    assert.ok(layerText.includes(ui.body.credits));
    const buttons = [...layersCard.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)];
    assert.ok(buttons.some(([button]) => button.replace(/<[^>]*>/g, "").includes(ui.body.reset)));
    assert.match(selectionCard, /<select\b[^>]*>[\s\S]*?<option\b[^>]*\bvalue="skin"[\s\S]*?<\/select>/);
    assert.ok(selectionCard.includes(ui.body.individualStructures));
    assert.ok(selectionCard.includes(`href="${explorePath}?organ=heart"`));

    const stage = html.match(/<figure\b[^>]*>[\s\S]*?<\/figure>/)?.[0];
    assert.ok(stage);
    assert.doesNotMatch(stage, /<fieldset\b/);
    const stageText = stage.replace(/<[^>]*>/g, "");
    assert.ok(!stageText.includes(ui.body.reference));
    assert.ok(!stageText.includes(ui.body.reset));
  });

  test(`organ handoff opens the requested ${locale.code} specimen`, async () => {
    const { organs } = await getDictionary(locale.code);
    const lungs = await renderPage(explorePath + "?organ=lungs");
    assert.ok(lungs.includes(`<h1>${organs.lungs.name}</h1>`));
    assert.ok(hrefs(lungs).includes(explorePath + "?organ=lungs"));
    const unknown = await renderPage(explorePath + "?organ=missing");
    assert.ok(unknown.includes(`<h1>${organs.heart.name}</h1>`));
  });

  for (const section of ["systems", "lessons"]) {
    test(`renders the ${locale.code} ${section} index and all nine organ details`, async () => {
      const { organs, ui } = await getDictionary(locale.code);
      const path = `/${locale.code}/${section}`;
      const index = await renderPage(`${path}?organ=brain`);
      assertRouteMetadata(index, locale, "/" + section);
      assertPrimaryNavigation(index, locale, ui, section);
      assert.ok(index.includes(`<title>${ui.nav[section]} | Anatomy4U</title>`));
      assert.ok(index.includes(`id="navigation-page-title">${ui.nav[section]}</h1>`));
      assert.ok(index.includes(ui.nav[`${section}Intro`]));
      assert.doesNotMatch(index, /data-selected=|aria-current="true"/);
      assert.ok(hrefs(index).includes(explorePath + "?organ=brain"));
      const entries = hrefs(index).filter((href) => href.startsWith(`${path}/`));
      assert.deepEqual(new Set(entries), new Set(organStructures.map(({ id }) => `${path}/${id}`)));
      if (section === "systems") {
        const groups = new Map([...index.matchAll(/<section\b[^>]*data-system="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)]
          .map(([, key, content]) => [key, content]));
        assert.equal(groups.size, 8);
        for (const [key, summary] of Object.entries(ui.systemOverview.summaries)) {
          assert.ok(groups.get(key)?.includes(summary), key);
        }
        assert.ok(groups.get("digestive").includes(`id="system-title-digestive">${organs.liver.system}</h2>`));
        assert.ok(groups.get("endocrine").includes(`id="system-title-endocrine">${ui.nav.endocrineSystem}</h2>`));
        assert.deepEqual(hrefs(groups.get("digestive")), ["liver", "intestine", "pancreas"].map((organ) => `${path}/${organ}`));
        assert.deepEqual(hrefs(groups.get("endocrine")), [`${path}/pancreas`]);
        assert.ok(groups.get("digestive").includes(ui.systemOverview.pancreas.digestive));
        assert.ok(groups.get("endocrine").includes(ui.systemOverview.pancreas.endocrine));
      }

      for (const { id } of organStructures) {
        const detailPath = `${path}/${id}`;
        const detail = await renderPage(detailPath);
        const organ = organs[id];
        const title = format(section === "systems" ? ui.modal.bodyTitle : ui.modal.insideTitle, { organ: organ.name });
        assertRouteMetadata(detail, locale, `/${section}/${id}`);
        assertPrimaryNavigation(detail, locale, ui, section);
        assert.ok(detail.includes(`<title>${title} | Anatomy4U</title>`), detailPath);
        assert.ok(detail.includes(`id="navigation-page-title">${title}</h1>`), detailPath);
        const links = hrefs(detail);
        assert.ok(links.includes(`${path}?organ=${id}`), detailPath);
        assert.ok(links.includes(id === "heart" ? explorePath : explorePath + "?organ=" + id), detailPath);
        if (section === "systems") {
          const system = await getSystem(locale.code, id);
          assert.ok(detail.includes(`src="/anatomy/${id}/location.webp"`), detailPath);
          assert.ok(detail.includes(`<figcaption>${system.position}</figcaption>`), detailPath);
          assert.ok(detail.includes(`>${ui.modal.connections}</h2>`), detailPath);
          assert.ok(detail.includes(organ.systemDetails.connections), detailPath);
          assert.equal(system.connections.length, 3, detailPath);
          for (const { title: connectionTitle, detail: connectionDetail } of system.connections) {
            assert.ok(detail.includes(`<h3>${connectionTitle}</h3><p>${connectionDetail}</p>`), detailPath);
          }
          assert.ok(links.includes(`/${locale.code}/body?organ=${id}`), detailPath);
          assert.ok(links.includes(`/${locale.code}/lessons/${id}`), detailPath);
        } else {
          const lesson = await getLesson(locale.code, id);
          const rows = [...detail.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)];
          assert.equal(rows.length, Object.keys(organ.hotspots).length, detailPath);
          for (const [hotspot, { label }] of Object.entries(organ.hotspots)) {
            assert.ok(rows.some(([, term, definition]) => term === label && definition.includes(lesson.structures[hotspot])), detailPath);
          }
          assert.ok(detail.includes(`>${ui.lesson.process}</h2>`), detailPath);
          assert.ok(detail.includes(lesson.process), detailPath);
          assert.ok(detail.includes(`>${ui.lesson.tissue}</h2>`), detailPath);
          assert.ok(detail.includes(`src="/anatomy/${id}/microscopic.webp"`), detailPath);
          if (id === "lungs") {
            assert.ok(detail.includes(organ.description));
          }
        }
      }
    });
  }

  test(`renders nine full artwork cards in the ${locale.code} Library and opens the selected viewer`, async () => {
    const { organs, ui } = await getDictionary(locale.code);
    const index = await renderPage(`/${locale.code}/library?organ=brain`);
    assertRouteMetadata(index, locale, "/library");
    assertPrimaryNavigation(index, locale, ui, "library");
    assert.ok(index.includes(`<title>${ui.nav.library} | Anatomy4U</title>`));
    assert.ok(index.includes(`id="navigation-page-title">${ui.nav.library}</h1>`));
    assert.ok(hrefs(index).includes(explorePath + "?organ=brain"));
    const cards = [...index.matchAll(/<a\b([^>]*\bclass="navigation-entry"[^>]*)>([\s\S]*?)<\/a>/g)];
    assert.equal(cards.length, organStructures.length);
    for (const { id } of organStructures) {
      const card = cards.find((entry) => entry[1].includes(`href="${explorePath}?organ=${id}"`));
      assert.ok(card, id);
      assert.match(card[2], new RegExp(`<img\\b[^>]*class="library-organ-art"[^>]*src="/anatomy/${id}/organ\\.webp"`));
      assert.ok(card[2].includes(`<strong>${organs[id].name}</strong>`));
      assert.ok(card[2].includes(`<span>${organs[id].system}</span>`));
      assert.doesNotMatch(card[1], /aria-current=|data-selected=/);
    }
    assert.doesNotMatch(index, /type="search"/);
    const liverLink = hrefs(index).find((href) => href === explorePath + "?organ=liver");
    const viewer = await renderPage(liverLink);
    assert.match(viewer, /<main\b[^>]*\bid="explore"[^>]*>\s*<header\b/);
    assert.ok(viewer.includes(`<h1>${organs.liver.name}</h1>`));
    assert.ok(viewer.includes('class="three-mount"'));
  });

  test(`renders two ${locale.code} Compare viewers and validates organ pairs`, async () => {
    const { organs, ui } = await getDictionary(locale.code);
    const path = `/${locale.code}/compare`;
    const cases = [
      ["", "heart", structureById.heart.comparisonId],
      ["?organ=lungs&with=pancreas", "lungs", "pancreas"],
      ["?organ=lungs&with=lungs", "lungs", structureById.lungs.comparisonId],
      ["?organ=missing&with=missing", "heart", structureById.heart.comparisonId],
    ];
    for (const [query, first, second] of cases) {
      const html = await renderPage(path + query);
      assertRouteMetadata(html, locale, "/compare");
      assertPrimaryNavigation(html, locale, ui, "compare");
      assert.ok(html.includes(`<title>${ui.nav.compare} | Anatomy4U</title>`));
      assert.ok(html.includes(`<h1>${ui.nav.compare}</h1>`));
      assert.equal((html.match(/class="three-mount"/g) ?? []).length, 2, query);
      const columns = [...html.matchAll(/<section class="comparison-page-column" data-organ="([^"]+)">([\s\S]*?)(?=<section class="comparison-page-column"|<\/main>)/g)];
      assert.deepEqual(columns.map((column) => column[1]), [first, second], query);
      for (const [, id, markup] of columns) {
        assert.ok(markup.includes(`<h2>${organs[id].name}</h2>`));
        assert.ok(markup.includes('class="three-mount"'));
        assert.ok(hrefs(markup).includes(`/${locale.code}/lessons/${id}`));
      }
      assert.ok(html.includes(ui.compare.scaleNote));
      const matrix = html.match(/<table class="comparison-details-table"[^>]*>([\s\S]*?)<\/table>/)?.[1];
      assert.ok(matrix);
      assert.deepEqual([...matrix.matchAll(/id="comparison-organ-([^"]+)"/g)].map(([, id]) => id), [first, second]);
      for (const fact of ["description", "location", "bloodSupply", "tissue", "connections", "structures"]) {
        assert.ok(matrix.includes(`data-comparison-fact="${fact}"`));
      }
      for (const id of [first, second]) {
        assert.ok(matrix.includes(organs[id].tissueDetails.summary));
        assert.ok(matrix.includes(organs[id].systemDetails.connections));
      }
      assert.ok(hrefs(html).includes(`${path}?organ=${first}&amp;with=${second}`));
    }
  });
}

test("the atlas returns 404 for unsupported navigation routes", async () => {
  const unsupportedLocale = [
    ...navigationViews.map((view) => "/fr/" + view),
    "/fr/systems/liver",
    "/fr/lessons/liver",
  ];
  const unsupportedSegments = [
    "/missing", "/systems/missing", "/lessons/missing", "/systems/heart/extra",
    "/explore/heart", "/body/heart", "/library/heart", "/compare/heart",
    ...["systems", "lessons"].flatMap((section) => ["stomach", "spleen", "gallbladder", "bladder"]
      .map((organ) => "/" + section + "/" + organ)),
  ];
  const invalid = [...unsupportedLocale, ...locales.flatMap(({ code }) => unsupportedSegments.map((suffix) => "/" + code + suffix))];
  for (const path of invalid) {
    assert.equal((await render(path)).status, 404, path);
  }
});

test("the Hindi Body Atlas preselects the liver from the organ viewer", async () => {
  const response = await render("/hi/body?organ=liver");
  assert.equal(response.status, 200);
  const html = await response.text();
  const { organs } = await getDictionary("hi");
  assert.ok(html.includes(`<h2>${organs.liver.name}</h2>`));
  assertBodyBackLink(html, "/hi/explore?organ=liver");
  assert.ok(html.includes('href="/hi/explore?organ=liver"'));
});

test("comparison IDs match the partners shown in the artwork and English captions", async () => {
  const { organs } = await getDictionary("en");
  for (const { id, comparisonId } of organStructures) {
    assert.notEqual(comparisonId, id);
    assert.ok(organs[comparisonId]);
    assert.ok(organs[id].comparison.toLowerCase().endsWith(organs[comparisonId].name.toLowerCase()));
    const art = await readFile(new URL("../dist/client/anatomy/" + id + "/compare.webp", import.meta.url));
    assert.equal(art.toString("ascii", 8, 12), "WEBP");
  }
});

test("the production bundle ships models and the five artwork files for the original nine organs only", async () => {
  const ids = ["brain", "eyeball", "heart", "intestine", "kidneys", "liver", "lungs", "pancreas", "skin"];
  assert.deepEqual(organStructures.map(({ id }) => id).sort(), ids);
  assert.deepEqual((await readdir(new URL("../dist/client/anatomy/", import.meta.url))).sort(), ids);
  const models = await readdir(new URL("../dist/client/models/", import.meta.url));
  assert.deepEqual(models.filter((name) => name.endsWith(".glb")).sort(), ids.map((id) => `${id}.glb`));
  for (const entry of organStructures) {
    const root = "../dist/client";
    const model = await readFile(new URL(root + entry.model, import.meta.url));
    assert.equal(model.toString("ascii", 0, 4), "glTF");
    for (const name of ["thumb", "organ", "microscopic", "compare", "location"]) {
      const art = await readFile(new URL(`${root}/anatomy/${entry.id}/${name}.webp`, import.meta.url));
      assert.equal(art.toString("ascii", 8, 12), "WEBP");
    }
  }
});

test("the scroll-free library fills the desktop panel and uses three columns on the library page", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 1350px\)[^]*?250px minmax\(0,1fr\) 300px/);
  assert.match(css, /@media \(max-width: 1120px\)[^]*?\.info-panel \{ grid-column: 1 \/ -1/);
  assert.doesNotMatch(css, /\.(organ-list|organ-library)\s*\{[^}]*overflow:/);
  assert.match(css, /\.organ-list \{ flex: 1; grid-auto-rows: 1fr; \}/);
  assert.match(css, /\.library-index\s+\.navigation-list\s*\{[^}]*grid-template-columns:\s*repeat\(\s*3\s*,\s*minmax\(\s*0\s*,\s*1fr\s*\)\s*\)/);
  assert.doesNotMatch(css, /\.(library-index(?:\s+\.navigation-list)?|navigation-list)\s*\{[^}]*\boverflow(?:-x|-y)?\s*:/);
});
