// tests/node/stats.test.js - the two promises the visit counter makes, held in place: it
// stays off where the reader asked not to be counted, and it can only ever send an event name
// built from a known kind and ASCII slugs. The second is what keeps an answer, a typed query
// or a Serbian sentence out of the beacon, so both are tested as the pure functions they are.
// Importing the module must not touch the DOM: this file has none.

import { test } from "node:test";
import assert from "node:assert/strict";

import { eventName, repeats, shouldTrack } from "../../site/js/stats.js";

const nav = (extra = {}) => ({ doNotTrack: null, globalPrivacyControl: false, ...extra });
const loc = (extra = {}) => ({ protocol: "https:", hostname: "znanjograf.com", hash: "", ...extra });
const store = (value) => ({ getItem: (key) => (key === "skipgc" ? value : null) });

test("a plain visit is counted", () => {
  assert.equal(shouldTrack(nav(), loc(), store(null)), true);
});

test("Do Not Track is honoured, in both spellings browsers use", () => {
  assert.equal(shouldTrack(nav({ doNotTrack: "1" }), loc(), store(null)), false);
  assert.equal(shouldTrack(nav({ doNotTrack: "yes" }), loc(), store(null)), false);
  assert.equal(shouldTrack(nav({ doNotTrack: "0" }), loc(), store(null)), true);
});

test("Global Privacy Control is honoured", () => {
  assert.equal(shouldTrack(nav({ globalPrivacyControl: true }), loc(), store(null)), false);
});

test("the reader can silence the counter for this browser", () => {
  assert.equal(shouldTrack(nav(), loc(), store("t")), false);
  assert.equal(shouldTrack(nav(), loc(), store(null)), true);
});

test("a browser that denies localStorage is not counted", () => {
  const throwing = { getItem() { throw new Error("denied"); } };
  assert.equal(shouldTrack(nav(), loc(), throwing), false);
});

test("nobody's own machine is counted", () => {
  for (const hostname of ["localhost", "127.0.0.1", "10.0.0.3", "192.168.1.5", "172.16.0.1", "172.31.255.254", "0.0.0.0"]) {
    assert.equal(shouldTrack(nav(), loc({ hostname }), store(null)), false, hostname);
  }
  // Just outside the private ranges, and the public host itself.
  assert.equal(shouldTrack(nav(), loc({ hostname: "172.32.0.1" }), store(null)), true);
  assert.equal(shouldTrack(nav(), loc({ hostname: "172.160.0.1" }), store(null)), true);
});

test("a page opened from disk is not counted", () => {
  assert.equal(shouldTrack(nav(), loc({ protocol: "file:" }), store(null)), false);
});

test("missing browser objects mean no counting, not a thrown error", () => {
  assert.equal(shouldTrack(null, loc(), store(null)), false);
  assert.equal(shouldTrack(nav(), null, store(null)), false);
});

test("the local flag lifts the private host only", () => {
  assert.equal(shouldTrack(nav(), loc({ hostname: "localhost" }), store(null), true), true);
  assert.equal(shouldTrack(nav({ doNotTrack: "1" }), loc({ hostname: "localhost" }), store(null), true), false);
  assert.equal(shouldTrack(nav({ globalPrivacyControl: true }), loc({ hostname: "localhost" }), store(null), true), false);
  assert.equal(shouldTrack(nav(), loc({ hostname: "localhost", protocol: "file:" }), store(null), true), false);
});

test("a known kind and its ids become the event path", () => {
  assert.equal(eventName("topic-open", ["m1-sabiranje-do-20"]), "topic-open/m1-sabiranje-do-20");
  assert.equal(eventName("script-switch", ["cyr"]), "script-switch/cyr");
  assert.equal(eventName("diagnose-start", ["razred", "5"]), "diagnose-start/razred/5");
});

test("an event may carry fewer ids than its kind allows, never more", () => {
  assert.equal(eventName("diagnose-start", ["tema"]), "diagnose-start/tema");
  assert.equal(eventName("diagnose-start", ["a", "b", "c"]), null);
  assert.equal(eventName("topic-open", ["a", "b"]), null);
});

test("an unknown kind is never sent", () => {
  assert.equal(eventName("answer-correct", ["m1-x"]), null);
  assert.equal(eventName("constructor", ["m1-x"]), null);
  assert.equal(eventName("__proto__", ["m1-x"]), null);
  assert.equal(eventName("", ["m1-x"]), null);
});

test("an event with no id is never sent", () => {
  assert.equal(eventName("topic-open", []), null);
  assert.equal(eventName("topic-open"), null);
  assert.equal(eventName("topic-open", undefined), null);
});

test("free text, Cyrillic and anything but a slug are rejected", () => {
  for (const bad of ["Sabiranje do 20", "сабирање", "dve kolone", "a/b", "../etc", "a b", "topic.id", "A-B", "a_b", "", " "]) {
    assert.equal(eventName("topic-open", [bad]), null, JSON.stringify(bad));
  }
});

test("a value that is not a string cannot be smuggled through", () => {
  for (const bad of [true, false, 0, 1, null, undefined, NaN, {}, [], ["m1-x"]]) {
    assert.equal(eventName("question-submit", [bad]), null, String(bad));
  }
});

test("every event name is ASCII, so the Cyrillic mirror cannot change it", () => {
  for (const kind of ["topic-open", "question-show", "question-submit", "diagnose-start", "diagnose-done", "script-switch"]) {
    const name = eventName(kind, ["m1-x"]);
    assert.ok(name, kind);
    assert.match(name, /^[\x20-\x7e]+$/, kind);
  }
});

test("selecting the topic already open again is one visit, not several", () => {
  // An arrow key at the edge of the plate keeps the same topic, and the map draws the open
  // panel again when the fragment changes around it: neither is a new visit.
  const open = eventName("topic-open", ["m1-x"]);
  assert.equal(repeats("topic-open", open, open), true);
  assert.equal(repeats("topic-open", open, eventName("topic-open", ["m1-y"])), false);
  assert.equal(repeats("topic-open", open, null), false);
  // A question shown again or a diagnosis started again is a new event of its own.
  assert.equal(repeats("question-show", "question-show/q1", "question-show/q1"), false);
  assert.equal(repeats("diagnose-start", "diagnose-start/topic", "diagnose-start/topic"), false);
});
