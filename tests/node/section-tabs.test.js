// Tests for the bar that ties the map, the plate and the dashboard into one section: the
// three segments in order, the one open view, the parameters allowed to travel between the
// views, and the rewrite of the links after the fragment changes in place.

import test from "node:test";
import assert from "node:assert/strict";
import { carriedParams, sectionTabsMarkup, syncSectionTabs } from "../../site/js/ui/section-tabs.js";

/** The page and the fragment as a browser on /mapa/ would show them. */
function withPage(hash, run) {
  const savedDocument = globalThis.document;
  const savedLocation = globalThis.location;
  globalThis.document = {
    baseURI: "https://example.org/mapa/",
    body: { dataset: { pismo: "lat", podaci: "../podaci/" } },
  };
  globalThis.location = { hash };
  try {
    return run();
  } finally {
    if (savedDocument === undefined) delete globalThis.document;
    else globalThis.document = savedDocument;
    if (savedLocation === undefined) delete globalThis.location;
    else globalThis.location = savedLocation;
  }
}

const hrefsOf = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1].replace(/&amp;/g, "&"));

test("only the parameters all three views understand travel between them", () => {
  const params = {
    topic: "mat-sabiranje-do-10", grade: 5, area: "brojevi", unit: "Sabiranje", kind: "procedure",
    soft: false, depth: 2, query: "zbir", all: true, result: "r", demo: true, script: "cyr",
  };
  assert.deepEqual(carriedParams(params), { topic: "mat-sabiranje-do-10", grade: 5, area: "brojevi", unit: "Sabiranje", kind: "procedure" });
  assert.deepEqual(carriedParams(), {});
  assert.deepEqual(carriedParams(null), {});
});

test("the bar draws the three views in order and marks exactly one as open", () => {
  const html = sectionTabsMarkup("karta", {});
  assert.deepEqual([...html.matchAll(/data-zg-view="([a-z]+)"/g)].map((match) => match[1]), ["karta", "dashboard", "map"]);
  assert.equal(html.match(/aria-current="page"/g)?.length, 1, "exactly one open view");
  assert.match(html, /class="zg-views-opt zg-views-opt--on" href="karta\/" data-zg-view="karta" aria-current="page"/);
  assert.match(html, /class="zg-views" data-zg-views aria-label="Pogledi"/);
  assert.match(html, />Pretraga</);
  assert.match(html, />Karta</);
  assert.match(html, />Graf</);
});

test("a filtered page hands its filters to the neighbours, and the mirror keeps its script", () => {
  // The page passes the parsed fragment on; what must not cross is dropped even if present.
  const params = {
    topic: "mat-sabiranje-do-10", grade: 5, area: "brojevi", unit: "Sabiranje", kind: "procedure",
    soft: false, depth: 2, query: "zbir", all: true, demo: true, script: "cyr",
  };
  withPage("#mat-sabiranje-do-10&razred=5&jedinica=Sabiranje&oblast=brojevi&vrsta=procedure&pismo=cir", () => {
    const html = sectionTabsMarkup("map", params);
    const tail = "#mat-sabiranje-do-10&razred=5&jedinica=Sabiranje&oblast=brojevi&vrsta=procedure&pismo=cir";
    assert.deepEqual(hrefsOf(html), [`../karta/${tail}`, `../graf/${tail}`, `../mapa/${tail}`]);
    assert.doesNotMatch(html, /grane=|dubina=|q=|sve=|demo=|rezultat=/, "page-local parameters stay out of the bar");
    assert.match(html, /&amp;/, "the href is escaped for the attribute");
  });
});

function linkStub(id) {
  const attributes = new Map();
  const classes = new Set();
  return {
    dataset: { zgView: id },
    attributes,
    classes,
    classList: {
      toggle(name, on) {
        if (on) classes.add(name);
        else classes.delete(name);
      },
    },
    setAttribute(name, value) {
      attributes.set(name, value);
    },
    removeAttribute(name) {
      attributes.delete(name);
    },
  };
}

test("after the fragment changes in place the bar rewrites its links and keeps the focus target", () => {
  const [map, karta, dashboard] = [linkStub("map"), linkStub("karta"), linkStub("dashboard")];
  const root = { querySelectorAll: () => [map, karta, dashboard] };
  withPage("", () => {
    syncSectionTabs(root, "map");
    assert.equal(map.attributes.get("href"), "../mapa/");
    assert.equal(map.attributes.get("aria-current"), "page");
    assert.ok(map.classes.has("zg-views-opt--on"));

    // A filter change calls replaceHash, which fires no hashchange: the bar must catch up.
    globalThis.location.hash = "#razred=5&oblast=brojevi&pismo=cir";
    syncSectionTabs(root, "karta");
    const tail = "#razred=5&oblast=brojevi&pismo=cir";
    assert.equal(map.attributes.get("href"), `../mapa/${tail}`);
    assert.equal(karta.attributes.get("href"), `../karta/${tail}`);
    assert.equal(dashboard.attributes.get("href"), `../graf/${tail}`);
    assert.equal(karta.attributes.get("aria-current"), "page");
    assert.ok(karta.classes.has("zg-views-opt--on"));
    assert.equal(map.attributes.has("aria-current"), false, "the previous view is no longer current");
    assert.equal(map.classes.has("zg-views-opt--on"), false);
    assert.equal(dashboard.attributes.has("aria-current"), false);
  });
});

test("a page without the bar syncs without complaint", () => {
  assert.doesNotThrow(() => syncSectionTabs(null, "map"));
  assert.doesNotThrow(() => syncSectionTabs({}, "map"));
});