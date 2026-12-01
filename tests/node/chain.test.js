// Tests for site/js/chain.js, the repair path as stations for the chain view: a hole is a weak
// topic, a shaky one is marked shaky, and a change of grade opens a new band. The module is pure,
// so the tests hold it to the exact stations the view will draw from a summary and an index.

import test from "node:test";
import assert from "node:assert/strict";
import { chainModel } from "../../site/js/chain.js";

const index = {
  topics: [
    { id: "a", name: "A", grade: 1 },
    { id: "b", name: "B", grade: 1 },
    { id: "c", name: "C", grade: 2 },
  ],
};
const summary = {
  path: [{ id: "a", status: "weak" }, { id: "b", status: "shaky" }, { id: "c", status: "weak" }],
  roots: [{ id: "a" }],
};

test("the stations keep the order of the path, with the names and grades of the index", () => {
  const { stations } = chainModel(summary, index);
  assert.deepEqual(stations.map((station) => station.id), ["a", "b", "c"], "the path order");
  assert.deepEqual(stations.map((station) => station.name), ["A", "B", "C"]);
  assert.deepEqual(stations.map((station) => station.grade), [1, 1, 2]);
  assert.deepEqual(stations.map((station) => station.status), ["weak", "shaky", "weak"]);
});

test("a hole is a weak topic, and only a shaky one is marked shaky", () => {
  const { stations } = chainModel(summary, index);
  assert.deepEqual(stations.map((station) => station.hole), [true, false, true]);
  assert.deepEqual(stations.map((station) => station.shaky), [false, true, false]);
});

test("a change of grade opens a new band, and the first graded station opens the first", () => {
  const { stations } = chainModel(summary, index);
  assert.deepEqual(stations.map((station) => station.band), [true, false, true], "b stays inside the band a opened");
});

test("a station is a root only when the summary names it as one", () => {
  const { stations } = chainModel(summary, index);
  assert.deepEqual(stations.map((station) => station.root), [true, false, false]);
  const other = chainModel({ path: summary.path, roots: [{ id: "zzz" }, null] }, index);
  assert.deepEqual(other.stations.map((station) => station.root), [false, false, false], "a root outside the path adds no station");
  assert.equal(other.stations.length, 3);
});

test("a repeated id keeps its first place and its first status; entries without an id are skipped", () => {
  const path = [
    { id: "a", status: "weak" },
    { status: "shaky" },
    { id: "b", status: "shaky" },
    null,
    { id: "a", status: "shaky" },
    { id: "", status: "weak" },
    { id: 7, status: "weak" },
  ];
  const { stations } = chainModel({ path }, index);
  assert.deepEqual(stations.map((station) => station.id), ["a", "b"]);
  assert.deepEqual(stations.map((station) => station.status), ["weak", "shaky"], "the first visit of a decides");
  assert.deepEqual(stations.map((station) => station.band), [true, false]);
});

test("an unknown id is kept by its own name, without a grade and without a band", () => {
  const path = [{ id: "a", status: "weak" }, { id: "nepoznata", status: "weak" }, { id: "c", status: "weak" }];
  const { stations } = chainModel({ path, roots: [{ id: "nepoznata" }] }, index);
  assert.equal(stations[1].name, "nepoznata");
  assert.equal(stations[1].grade, null);
  assert.equal(stations[1].band, false);
  assert.equal(stations[1].root, true, "a root is known by its id even when the index is not");
  assert.deepEqual(stations.map((station) => station.grade), [1, null, 2]);
  assert.equal(stations[2].band, true, "a station without a grade does not close the band");
});

test("nothing to walk gives no stations", () => {
  assert.deepEqual(chainModel(null, null), { stations: [] });
  assert.deepEqual(chainModel(undefined, undefined), { stations: [] });
  assert.deepEqual(chainModel({}, index), { stations: [] }, "a summary without a path");
  assert.deepEqual(chainModel({ path: [] }, { topics: [] }), { stations: [] });
  assert.deepEqual(chainModel({ path: [{ id: "a", status: "weak" }] }, {}), {
    stations: [{ id: "a", name: "a", grade: null, status: "weak", root: false, hole: true, shaky: false, band: false }],
  }, "a missing index still walks the path, and the id stands in for the name");
});

test("neither the summary nor the index is changed", () => {
  const topic = { id: "a", name: "A", grade: 1 };
  const given = { summary: { path: [{ id: "a", status: "weak" }], roots: [{ id: "a" }] }, index: { topics: [topic] } };
  const before = structuredClone(given);
  const { stations } = chainModel(given.summary, given.index);
  assert.deepEqual(given, before, "the inputs are left alone");
  assert.notEqual(stations[0], topic, "a station is a fresh record, not the index topic");
});