// Tests for site/js/pages/tema.js: a generated topic page draws the shared chrome and
// typesets the maths the build left as $...$ in the text.

import test from "node:test";
import assert from "node:assert/strict";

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

test("the topic page draws nothing when there is no DOM", async () => {
  const savedDocument = globalThis.document;
  delete globalThis.document;
  try {
    await import("../../site/js/pages/tema.js?case=no-dom");
  } finally {
    if (savedDocument !== undefined) globalThis.document = savedDocument;
  }
});