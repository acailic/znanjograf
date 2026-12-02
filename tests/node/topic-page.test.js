// Tests for site/js/pages/tema.js: a generated topic page draws the shared chrome and
// typesets the maths the build left as $...$ in the text.

import test from "node:test";
import assert from "node:assert/strict";

import { strings } from "../../site/js/strings.js";

/** The DOM parts initCommon touches, plus the math nodes tema.js rewrites. */
function standInPage(nodes) {
  const element = () => ({
    id: "", className: "", textContent: "", innerHTML: "", href: "",
    setAttribute() {}, addEventListener() {}, focus() {}, append() {}, prepend() {},
    querySelector: () => ({ addEventListener() {} }),
  });
  const head = { meta: null, querySelector: () => head.meta, append(node) { head.meta = node; } };
  const body = element();
  body.dataset = { pismo: "lat", page: "map", podaci: "../../podaci/" };
  body.insertBefore = () => {};
  const page = {
    head, body, documentElement: {}, getElementById: () => null, createElement: element,
    querySelector: () => null,
    querySelectorAll: (selector) => (selector === "[data-zg-math]" ? nodes : []),
  };
  return page;
}

async function withStandIn(nodes, run) {
  const savedDocument = globalThis.document;
  const savedLocation = globalThis.location;
  globalThis.document = standInPage(nodes);
  globalThis.location = { hash: "" };
  try {
    await run();
  } finally {
    if (savedDocument === undefined) delete globalThis.document;
    else globalThis.document = savedDocument;
    if (savedLocation === undefined) delete globalThis.location;
    else globalThis.location = savedLocation;
  }
}

test("the topic page typesets the maths the build left as $...$", async () => {
  const node = { textContent: "Zbir je $2+2$.", innerHTML: "" };
  await withStandIn([node], async () => {
    await import("../../site/js/pages/tema.js?case=render");
  });
  assert.ok(!node.innerHTML.includes("$"), node.innerHTML);
  assert.match(node.innerHTML, /zg-tex-raw|katex/);
  assert.match(node.innerHTML, /2\+2/);
});

function shareSection(button, pitch, link) {
  return {
    querySelector: (selector) => ({
      "[data-zg-share-text]": pitch,
      "[data-zg-share-link]": link,
      "[data-zg-share-copy]": button,
    })[selector] ?? null,
  };
}

async function withClipboard(writeText, run) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { clipboard: { writeText } } });
  try {
    await run();
  } finally {
    if (saved) Object.defineProperty(globalThis, "navigator", saved);
    else delete globalThis.navigator;
  }
}

test("the share button copies the pitch and the baked absolute link", async () => {
  const written = [];
  const button = { textContent: "Kopiraj tekst i vezu", addEventListener(type, handler) { this.click = handler; } };
  const pitch = { textContent: "Tema (1. razred): opis. " };
  const link = { getAttribute: () => "https://znanjograf.com/tema/mat-x/" };
  const section = shareSection(button, pitch, link);
  await withClipboard(async (text) => written.push(text), async () => {
    await withStandIn([], async () => {
      globalThis.document.querySelector = (selector) => (selector === "[data-zg-share-topic]" ? section : null);
      await import("../../site/js/pages/tema.js?case=share");
      await button.click();
    });
  });
  assert.deepEqual(written, ["Tema (1. razred): opis. https://znanjograf.com/tema/mat-x/"]);
  assert.equal(button.textContent, strings["topic.share.copied"]);
});

test("a refused clipboard leaves the button as it was", async () => {
  const button = { textContent: "Kopiraj tekst i vezu", addEventListener(type, handler) { this.click = handler; } };
  const section = shareSection(button, { textContent: "Opis." }, { getAttribute: () => "https://znanjograf.com/tema/mat-x/" });
  await withClipboard(async () => { throw new Error("denied"); }, async () => {
    await withStandIn([], async () => {
      globalThis.document.querySelector = (selector) => (selector === "[data-zg-share-topic]" ? section : null);
      await import("../../site/js/pages/tema.js?case=share-denied");
      await button.click();
    });
  });
  assert.equal(button.textContent, "Kopiraj tekst i vezu");
});

test("the topic page draws nothing when there is no DOM", async () => {
  const savedDocument = globalThis.document;
  delete globalThis.document;
  try {
    await import("../../site/js/pages/tema.js?case=no-dom");
  } finally {
    if (savedDocument !== undefined) globalThis.document = savedDocument;
  }
});