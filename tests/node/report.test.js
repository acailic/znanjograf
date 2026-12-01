// Tests for site/js/ui/report.js, the link from a question to the GitHub issue form for a bad
// task: the template on disk is the one the helper assumes, the href pre-fills the template and
// the title, and the markup carries the target and the rel that open a safe new tab.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reportHref, reportLink } from "../../site/js/ui/report.js";

const templatePath = new URL("../../.github/ISSUE_TEMPLATE/pogresan-zadatak.yml", import.meta.url);
const template = readFileSync(templatePath, "utf8");

test("the issue template on disk is the one the helper assumes", () => {
  assert.ok(template.includes('title: "[zadatak] "'), "the title prefix the helper encodes");
  assert.ok(template.includes('labels: ["zadatak"]'), "the label the helper assumes");
});

test("the href opens the issue form with the template and the encoded title", () => {
  const href = reportHref("mat-sabiranje-do-20-q1");
  const prefix = "https://github.com/acailic/znanjograf/issues/new?template=pogresan-zadatak.yml&title=";
  assert.ok(href.startsWith(prefix), href);
  assert.ok(href.includes(encodeURIComponent("[zadatak] mat-sabiranje-do-20-q1")), "the title is encoded");
  assert.ok(!href.includes(" "), "no raw space is left in the href");
});

test("an empty id gives no link, and a real one gives a safe new-tab link", () => {
  assert.equal(reportLink(""), "", "nothing to report means no markup");
  const id = "mat-x-q1";
  const markup = reportLink(id);
  assert.ok(markup.includes('class="zg-report"'), markup);
  assert.ok(markup.includes('target="_blank"'), markup);
  assert.ok(markup.includes('rel="noopener noreferrer"'), markup);
  const href = reportHref(id).replace(/&/g, "&amp;");
  assert.ok(markup.includes(`href="${href}"`), "the escaped href is the one the helper builds");
});