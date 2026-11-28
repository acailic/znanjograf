// Tests for the prompt of a question (site/js/ui/question.js): a drawn figure stands alone, a figure that cannot
// be drawn is replaced by its description, and a question without a figure gets no box.
import test from "node:test";
import assert from "node:assert/strict";

const { renderPrompt } = await import("../../site/js/ui/question.js");

test("a drawn figure is not followed by its description in sight", () => {
  // The description says in words what the picture shows, and a question may ask to read just that off the picture.
  const described = "Tačka stoji iznad broja 3.";
  const figure = { kind: "numberline", min: 0, max: 4, marks: [3], alt: `Brojevna prava od 0 do 4. ${described}` };
  const html = renderPrompt({ prompt: "Koji broj stoji pod tačkom?", figure });
  assert.match(html, /^<div class="zg-prompt"><div class="zg-fig"><svg /);
  assert.doesNotMatch(html, /zg-fig-cap|zg-note/);
  assert.equal(html.split(described).length - 1, 2, "the description is the svg's label for assistive technology and nothing more");
  assert.ok(html.endsWith('</div><p class="zg-prompt-text">Koji broj stoji pod tačkom?</p></div>'), html.slice(-90));
});

test("a figure that cannot be drawn is replaced by its description", () => {
  const html = renderPrompt({ prompt: "Koji broj?", figure: { kind: "numberline", min: 4, max: 0, alt: "Opis koji se ne može nacrtati, a dovoljan je." } });
  assert.equal(html, '<div class="zg-prompt"><p class="zg-note">Opis koji se ne može nacrtati, a dovoljan je.</p><p class="zg-prompt-text">Koji broj?</p></div>');
});

test("a question without a figure gets no figure box", () => {
  assert.equal(renderPrompt({ prompt: "Koliko je dvaput po dva?" }), '<div class="zg-prompt"><p class="zg-prompt-text">Koliko je dvaput po dva?</p></div>');
});
