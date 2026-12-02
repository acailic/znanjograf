// Tests for site/js/ui/celebrate.js: the banner exists only when something opened, every chip
// is a named link, the count carries its sentence for assistive technology, and names are escaped.

import test from "node:test";
import assert from "node:assert/strict";

import { unlockMarkup } from "../../site/js/ui/celebrate.js";

const index = { topics: [{ id: "mat-b", name: "Sabiranje <do> 20" }, { id: "mat-c", name: "Merenje" }] };

test("no opened topics, no banner", () => {
  assert.equal(unlockMarkup({ ids: [], index }), "");
  assert.equal(unlockMarkup({ ids: null, index }), "");
});

test("the banner counts, names and links what opened", () => {
  const html = unlockMarkup({ ids: ["mat-b", "mat-c"], index });
  assert.match(html, /role="status"/);
  assert.match(html, /data-zg-count aria-label="Novih tema spremnih za probu: 2">2</, "the pill counts and says what the number means");
  assert.match(html, /Otključano!/);
  assert.match(html, /href="mapa\/#mat-b"/);
  assert.match(html, /href="mapa\/#mat-c"/);
  assert.match(html, /Sabiranje &lt;do&gt; 20/, "the name is escaped");
  assert.match(html, /href="dijagnostika\/#mat-b"/, "try the first opened topic");
  assert.match(html, /Probaj/);
  assert.doesNotMatch(html, /\$\{/, "no placeholder is left unfilled");
});

test("an unknown id is shown as itself", () => {
  const html = unlockMarkup({ ids: ["mat-x"], index: null });
  assert.match(html, />mat-x</);
  assert.match(html, /data-zg-count[^>]*>1</);
});
