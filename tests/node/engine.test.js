// Behaviour of the diagnostic engine (site/js/engine) on the shared fixture corpus.
//
// The fixture (tests/fixtures/engine-fixture.json) is built by Python; the
// answer vectors (tests/fixtures/answer-vectors.json) are shared with the Python
// parser, so both implementations are held to the same cases.

import test from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";

import { isCorrect, isStrongAnswer } from "../../site/js/engine/answer.js";
import { decodeSession, encodeSession } from "../../site/js/engine/encode.js";
import { buildIndex } from "../../site/js/engine/graph.js";
import { parseRat, rat } from "../../site/js/engine/rational.js";
import { statusesOf, summarise } from "../../site/js/engine/result.js";
import { apply, createSession, extend, next, reduce } from "../../site/js/engine/session.js";
import { STATUS, verdictOf } from "../../site/js/engine/verdict.js";

import {
  askedPerTopic,
  EXAM_AREAS,
  examContext,
  examTopics,
  fixtureContext,
  guessingPupil,
  loadAnswerVectors,
  loadEngineFixture,
  mulberry32,
  pupilKnowing,
  pupilKnowingAll,
  pupilKnowingAllBut,
  pupilKnowingNothing,
  questionById,
  randomPupil,
  runSession,
  syntheticCorpus,
} from "./helpers.js";

const fixture = loadEngineFixture();
const expected = fixture.expected;
const index = buildIndex(fixture.topics, fixture.edges, fixture.aliases);

const GOAL = "mat-zadaci-sa-sabiranjem";
const SHAPES = "mat-geometrijski-oblici";
const COMPARISON = "mat-poredjenje-do-100";
const topicScope = (id = GOAL) => ({ kind: "topic", id });

const SCOPES = {
  topic: { kind: "topic", id: GOAL },
  unit: { kind: "unit", grade: 2, unit: "Brojevi" },
  grade: { kind: "grade", grade: 2 },
  "grade-full": { kind: "grade-full", grade: 2 },
  "grade 1": { kind: "grade", grade: 1 },
  "unit of grade 1": { kind: "unit", grade: 1, unit: "Brojevi" },
};

/** The topics a scope covers, read straight from the fixture (not from the engine). */
function topicsOf(scope) {
  if (scope.kind === "topic") return [scope.id];
  const ofGrade = fixture.topics.filter((topic) => topic.grade === scope.grade).map((topic) => topic.id);
  if (scope.kind === "grade-full") return ofGrade;
  if (scope.kind === "unit") return ofGrade.filter((id) => fixture.topics.find((topic) => topic.id === id).unit === scope.unit);
  return expected.gradeExits[String(scope.grade)];
}

/** What a user sees of a state: the log, what comes next and what has been found. */
function view(state) {
  return { log: state.log, next: next(state), summary: summarise(state), statuses: [...statusesOf(state)] };
}

const question = (id) => questionById(fixture.questions, id);

test("buildIndex reproduces what Python expects of the fixture", async (t) => {
  await t.test("learning order", () => {
    assert.deepEqual(index.learningOrder(), expected.learningOrder);
    assert.deepEqual(index.topicIds, expected.learningOrder);
  });

  await t.test("grade exits", () => {
    assert.deepEqual(index.gradeExits(1), expected.gradeExits["1"]);
    assert.deepEqual(index.gradeExits(2), expected.gradeExits["2"]);
  });

  await t.test("hard ancestors", () => {
    assert.deepEqual([...index.topicIds].sort(), Object.keys(expected.hardAncestors).sort());
    for (const [id, ancestors] of Object.entries(expected.hardAncestors)) {
      assert.deepEqual([...index.hardAncestorsOf(id)].sort(), ancestors, id);
    }
  });

  await t.test("ancestors of any strength include the soft ones", () => {
    assert.deepEqual([...index.hardAncestorsOf(COMPARISON)], ["mat-brojevi-do-10"]);
    assert.deepEqual([...index.ancestorsOf(COMPARISON)].sort(), ["mat-brojevi-do-10", "mat-sabiranje-do-10"]);
  });

  await t.test("prerequisites keep the file order and the strength", () => {
    assert.deepEqual(index.prereqsOf(COMPARISON), [
      { id: "mat-brojevi-do-10", strength: "hard" },
      { id: "mat-sabiranje-do-10", strength: "soft" },
    ]);
    assert.deepEqual(index.gradeOf.get("mat-oduzimanje-do-100"), 2);
  });

  await t.test("a subset keeps the learning order", () => {
    assert.deepEqual(index.learningOrder([GOAL, "mat-sabiranje-do-20", "mat-brojevi-do-10", "mat-sabiranje-do-20"]), [
      "mat-brojevi-do-10",
      "mat-sabiranje-do-20",
      GOAL,
    ]);
  });

  await t.test("aliases resolve to the current ids", () => {
    assert.deepEqual(index.resolveAlias("mat-brojevi"), ["mat-brojevi-do-10"]);
    assert.deepEqual(index.resolveAlias("mat-brojevi-do-10"), ["mat-brojevi-do-10"]);
    assert.deepEqual(index.resolveAlias("mat-nepostoji"), []);
  });

  await t.test("a cycle or an unknown edge endpoint is refused", () => {
    const cycle = [...fixture.edges, ["mat-brojevi-do-10", "mat-sabiranje-do-10", "hard"]];
    const dangling = [...fixture.edges, ["mat-sabiranje-do-10", "mat-nepostoji", "hard"]];
    assert.throws(() => buildIndex(fixture.topics, cycle, fixture.aliases), /ZG_BAD_GRAPH/);
    assert.throws(() => buildIndex(fixture.topics, dangling, fixture.aliases), /ZG_BAD_GRAPH/);
  });
});

test("parseRat mirrors the Python answer parser", async (t) => {
  const vectors = loadAnswerVectors();

  await t.test("every valid vector parses to the expected rational", () => {
    assert.ok(vectors.valid.length >= 24);
    for (const { text, num, den } of vectors.valid) {
      assert.deepEqual(parseRat(text), { n: BigInt(num), d: BigInt(den) }, JSON.stringify(text));
    }
  });

  await t.test("every invalid vector gives null", () => {
    assert.ok(vectors.invalid.length >= 24);
    for (const text of vectors.invalid) {
      assert.equal(parseRat(text), null, JSON.stringify(text));
    }
  });

  await t.test("only strings can be an answer", () => {
    for (const value of [undefined, null, 7, 3.5, {}, ["3"]]) {
      assert.equal(parseRat(value), null, String(value));
    }
  });

  await t.test("rat normalises and keeps the denominator positive", () => {
    assert.deepEqual(rat(6n, -4n), { n: -3n, d: 2n });
    assert.deepEqual(rat(0n, -7n), { n: 0n, d: 1n });
    assert.deepEqual(rat(-12n, 18n), { n: -2n, d: 3n });
    assert.throws(() => rat(1n, 0n), RangeError);
  });
});

test("answers and verdicts follow the rules for one topic", async (t) => {
  await t.test("a strong answer is a correct number that cannot be guessed", () => {
    assert.equal(isStrongAnswer(question("mat-sabiranje-do-20-q3"), true), true); // 15
    assert.equal(isStrongAnswer(question("mat-brojevi-do-10-q4"), true), false); // 6
    assert.equal(isStrongAnswer(question("mat-brojevi-do-10-q3"), true), false); // a choice
    assert.equal(isStrongAnswer(question("mat-sabiranje-do-20-q3"), false), false);
  });

  await t.test("the strong-answer boundary is the whole numbers from -10 to 10", () => {
    const numeric = (answer) => ({ type: "numeric", answer, answerRational: [answer, "1"] });
    for (const answer of ["0", "7", "-3", "10", "-10"]) {
      assert.equal(isStrongAnswer(numeric(answer), true), false, answer);
    }
    for (const answer of ["11", "-11", "150", "1000"]) {
      assert.equal(isStrongAnswer(numeric(answer), true), true, answer);
    }
    assert.equal(isStrongAnswer({ type: "numeric", answer: "2,5", answerRational: ["5", "2"] }, true), true);
    assert.equal(isStrongAnswer({ type: "numeric", answer: "0,5", answerRational: ["1", "2"] }, true), true);
  });

  await t.test("isCorrect compares exact values in every accepted spelling", () => {
    const half = { type: "numeric", answer: "0.5", answerRational: ["1", "2"] };
    for (const value of ["0,5", "0.5", "1/2", "2/4", " 1/2 "]) {
      assert.equal(isCorrect(half, { type: "numeric", value }), true, value);
    }
    for (const value of ["", "0,6", "1/3", "abc", "1 000"]) {
      assert.equal(isCorrect(half, { type: "numeric", value }), false, JSON.stringify(value));
    }
    assert.equal(isCorrect(half, { type: "choice", choiceId: "a" }), false);
  });

  await t.test("a choice is correct only by the id of the right option", () => {
    const shapes = question(`${SHAPES}-q1`); // the answer is "b"
    assert.equal(isCorrect(shapes, { type: "choice", choiceId: "b" }), true);
    assert.equal(isCorrect(shapes, { type: "choice", choiceId: "a" }), false);
    assert.equal(isCorrect(shapes, { type: "choice", choiceId: null }), false); // "I don't know"
    assert.equal(isCorrect(shapes, { type: "numeric", value: "b" }), false);
    assert.equal(isCorrect(shapes, undefined), false);
  });

  await t.test("verdictOf decides from the evidence in asked order", () => {
    const guessable = question("mat-brojevi-do-10-q3"); // a choice, never strong
    const strong = question("mat-sabiranje-do-20-q3"); // 15
    const basic = question("mat-brojevi-do-10-q1");
    const right = (asked) => ({ question: asked, correct: true });
    const wrong = (asked) => ({ question: asked, correct: false });

    assert.deepEqual(verdictOf([]), { status: STATUS.UNTESTED, done: false });
    assert.deepEqual(verdictOf([wrong(guessable)]), { status: STATUS.UNTESTED, done: false });
    assert.deepEqual(verdictOf([wrong(guessable), right(basic)]), { status: STATUS.SHAKY, done: true });
    assert.deepEqual(verdictOf([wrong(guessable), wrong(basic)]), { status: STATUS.WEAK, done: true });
    assert.deepEqual(verdictOf([right(strong)]), { status: STATUS.MASTERED, done: true });
    assert.deepEqual(verdictOf([right(guessable)]), { status: STATUS.UNTESTED, done: false });
    assert.deepEqual(verdictOf([right(guessable), right(question("mat-brojevi-do-10-q4"))]), { status: STATUS.MASTERED, done: true });
    assert.deepEqual(verdictOf([right(guessable), wrong(question("mat-brojevi-do-10-q4"))]), { status: STATUS.SHAKY, done: true });
  });

  await t.test("STATUS carries the five exact strings", () => {
    assert.deepEqual({ ...STATUS }, { UNTESTED: "untested", MASTERED: "mastered", SHAKY: "shaky", WEAK: "weak", INFERRED: "inferred" });
    assert.ok(Object.isFrozen(STATUS));
  });
});

test("a single missing topic is reported as the confirmed root", async (t) => {
  // The fixture's hard chain into the goal, in learning order.
  const CHAIN = ["mat-brojevi-do-10", "mat-sabiranje-do-10", "mat-sabiranje-do-20", "mat-sabiranje-do-100", GOAL];
  const reachable = new Set(CHAIN);

  for (const missing of index.topicIds) {
    await t.test(missing, () => {
      const run = runSession(fixtureContext(fixture, topicScope()), pupilKnowingAllBut(index, [missing]));
      if (!reachable.has(missing)) {
        assert.deepEqual(run.summary.roots, []);
        assert.deepEqual(run.summary.path, []);
        return;
      }
      assert.deepEqual(run.summary.roots, [{ id: missing, confirmed: true, missed: [`${missing}-q3`, `${missing}-q1`] }]);
      assert.deepEqual(
        run.summary.path,
        CHAIN.slice(CHAIN.indexOf(missing)).map((id) => ({ id, status: STATUS.WEAK })),
      );
      // Every topic on the path was asked both its questions…
      const asked = askedPerTopic(fixture.questions, run.log);
      for (const entry of run.summary.path) {
        assert.equal(asked.get(entry.id), 2, `${entry.id} was asked ${asked.get(entry.id)} questions`);
      }
      // …and nothing outside the goal's own ancestors was asked at all.
      const allowed = new Set([GOAL, ...index.ancestorsOf(GOAL)]);
      assert.deepEqual([...asked.keys()].filter((id) => !allowed.has(id)), []);
      assert.deepEqual(run.pauses, []);
    });
  }

  await t.test("a topic off the way to the goal is never asked", () => {
    const run = runSession(fixtureContext(fixture, topicScope()), pupilKnowingAllBut(index, ["mat-brojevi-do-10"]));

    assert.equal(run.statuses.has("mat-oduzimanje-do-100"), false);
    assert.equal(run.summary.path.some((entry) => entry.id === "mat-oduzimanje-do-100"), false);
    assert.deepEqual(run.summary.shaky, []);
  });

  await t.test("a shaky topic between the root and the goal is a step to consolidate", () => {
    const pupil = pupilKnowingAllBut(index, ["mat-sabiranje-do-20"]);
    pupil.shaky = new Set(["mat-sabiranje-do-100"]); // it passes the basic question after all
    const run = runSession(fixtureContext(fixture, topicScope()), pupil);

    assert.deepEqual(run.summary.roots, [{ id: "mat-sabiranje-do-20", confirmed: true, missed: ["mat-sabiranje-do-20-q3", "mat-sabiranje-do-20-q1"] }]);
    assert.deepEqual(run.summary.path, [
      { id: "mat-sabiranje-do-20", status: STATUS.WEAK },
      { id: "mat-sabiranje-do-100", status: STATUS.SHAKY },
      { id: GOAL, status: STATUS.WEAK },
    ]);
    assert.deepEqual(run.summary.shaky, ["mat-sabiranje-do-100"]);
    assert.deepEqual(run.summary.counts, { mastered: 1, shaky: 1, weak: 2, inferred: 1, untested: 0 });
  });

  await t.test("a shaky ancestor above a root is listed as shaky, not on the path", () => {
    const pupil = pupilKnowingAllBut(index, ["mat-sabiranje-do-20"]);
    pupil.shaky = new Set(["mat-sabiranje-do-20"]);
    const run = runSession(fixtureContext(fixture, topicScope()), pupil);

    assert.deepEqual(run.summary.roots, [{ id: "mat-sabiranje-do-100", confirmed: true, missed: ["mat-sabiranje-do-100-q3", "mat-sabiranje-do-100-q1"] }]);
    assert.deepEqual(run.summary.path, [
      { id: "mat-sabiranje-do-100", status: STATUS.WEAK },
      { id: GOAL, status: STATUS.WEAK },
    ]);
    assert.deepEqual(run.summary.shaky, ["mat-sabiranje-do-20"]);
  });

  await t.test("soft prerequisites are left alone while a hard ancestor is weak", () => {
    const run = runSession(fixtureContext(fixture, topicScope()), pupilKnowingNothing());

    assert.equal(run.statuses.has(COMPARISON), false);
  });

  await t.test("a weak soft prerequisite is a root when the hard ones are fine", () => {
    const pupil = pupilKnowing(index, index.topicIds.filter((id) => ![GOAL, COMPARISON].includes(id)));
    const run = runSession(fixtureContext(fixture, topicScope()), pupil);

    // The goal is weak too and has no weak hard ancestor, so it is a root of its own.
    assert.deepEqual(run.summary.roots, [
      { id: COMPARISON, confirmed: true, missed: [`${COMPARISON}-q3`, `${COMPARISON}-q1`] },
      { id: GOAL, confirmed: true, missed: [`${GOAL}-q3`, `${GOAL}-q1`] },
    ]);
    assert.deepEqual(run.summary.path, [
      { id: COMPARISON, status: STATUS.WEAK },
      { id: GOAL, status: STATUS.WEAK },
    ]);
  });
});

test("a status is never replaced once the topic is judged", async (t) => {
  // Two weak scope topics lead back to the same far topic by different routes,
  // so it is judged weak first and is the ancestor of a topic mastered later:
  //   t-a → t-n1 → t-w1        t-a → t-m → t-w2
  // The fixture cannot reach this, so the graph is built here.
  const topics = [
    { id: "t-a", grade: 1, area: "numbers", unit: "U2", kind: "concept", name: "a" },
    { id: "t-m", grade: 1, area: "numbers", unit: "U2", kind: "procedure", name: "m" },
    { id: "t-w2", grade: 1, area: "numbers", unit: "U1", kind: "procedure", name: "w2" },
    { id: "t-n1", grade: 1, area: "numbers", unit: "U1", kind: "procedure", name: "n1" },
    { id: "t-w1", grade: 1, area: "numbers", unit: "U1", kind: "problem", name: "w1" },
  ];
  const edges = [
    ["t-n1", "t-a", "hard"],
    ["t-w1", "t-n1", "hard"],
    ["t-m", "t-a", "hard"],
    ["t-w2", "t-m", "hard"],
  ];
  const bank = Object.fromEntries(
    topics.map(({ id }) => [
      id,
      [
        { id: `${id}-q1`, topic: id, level: "standard", type: "numeric", prompt: "", answer: "20", answerRational: ["20", "1"] },
        { id: `${id}-q2`, topic: id, level: "basic", type: "numeric", prompt: "", answer: "5", answerRational: ["5", "1"] },
      ],
    ]),
  );
  const ctx = {
    scope: { kind: "unit", grade: 1, unit: "U1" },
    index: buildIndex(topics, edges, {}),
    bank,
    history: {},
  };

  await t.test("mastering t-m afterwards does not turn the weak t-a into inferred", () => {
    const run = runSession(ctx, { known: new Set(["t-m"]) });

    // The scope, hardest first: t-w1, t-n1, t-w2. Then back from t-w1 (t-a is
    // judged weak there), and only then back from t-w2, where t-m is mastered.
    assert.deepEqual(run.questions.map((step) => step.topicId), ["t-w1", "t-w1", "t-n1", "t-n1", "t-w2", "t-w2", "t-a", "t-a", "t-m"]);
    assert.deepEqual(Object.fromEntries([...run.statuses].sort()), {
      "t-a": STATUS.WEAK,
      "t-m": STATUS.MASTERED,
      "t-n1": STATUS.WEAK,
      "t-w1": STATUS.WEAK,
      "t-w2": STATUS.WEAK,
    });
    assert.deepEqual(run.summary.roots, [{ id: "t-a", confirmed: true, missed: ["t-a-q1", "t-a-q2"] }]);
    assert.deepEqual(run.summary.path, ["t-a", "t-w2", "t-n1", "t-w1"].map((id) => ({ id, status: STATUS.WEAK })));
  });
});

test("a pupil who knows everything finishes every scope topic in at most two questions", async (t) => {
  const pupil = pupilKnowingAll(index);

  for (const [name, scope] of Object.entries(SCOPES)) {
    await t.test(name, () => {
      const run = runSession(fixtureContext(fixture, scope), pupil);
      const topics = index.learningOrder(topicsOf(scope));

      // A scope topic that another scope topic builds on is implied by that
      // topic: it becomes `inferred` and is never asked (spec 10.3, step 2).
      const implied = new Set(topics.flatMap((id) => [...index.hardAncestorsOf(id)]).filter((id) => topics.includes(id)));

      for (const id of topics) {
        assert.equal(run.statuses.get(id), implied.has(id) ? STATUS.INFERRED : STATUS.MASTERED, `${id}`);
      }
      for (const [id, count] of askedPerTopic(fixture.questions, run.log)) {
        assert.ok(count <= 2, `${id} was asked ${count} questions`);
      }
      assert.deepEqual(
        [...new Set(run.questions.map((step) => step.topicId))].sort(),
        topics.filter((id) => !implied.has(id)).sort(),
      );
      assert.deepEqual(run.summary.roots, []);
      assert.deepEqual(run.summary.untested, []);
      assert.deepEqual(run.pauses, []);
      assert.equal(run.summary.counts.mastered, topics.length - implied.size);
      assert.equal(run.summary.counts.weak + run.summary.counts.shaky, 0);
    });
  }

  await t.test("a single topic is mastered outright, in at most two questions", () => {
    for (const id of index.topicIds) {
      const run = runSession(fixtureContext(fixture, topicScope(id)), pupil);
      const first = question(`${id}-q3`);
      const questions = [`${id}-q3`, ...(isStrongAnswer(first, true) ? [] : [`${id}-q4`])];

      assert.equal(run.statuses.get(id), STATUS.MASTERED, id);
      // A strong answer is enough; a guessable one is confirmed by the second standard question.
      assert.deepEqual(run.log.map((event) => event.questionId), questions, id);
      assert.deepEqual(run.summary.counts, { mastered: 1, shaky: 0, weak: 0, inferred: index.hardAncestorsOf(id).size, untested: 0 }, id);
    }
  });

  await t.test("a grade scope asks only the exit topics when nothing leads back", () => {
    const run = runSession(fixtureContext(fixture, SCOPES.grade), pupil);
    const asked = [...new Set(run.questions.map((step) => step.topicId))].sort();

    assert.deepEqual(asked, [...expected.gradeExits["2"]].sort());
    assert.equal(run.log.length, 2); // both exit topics have a strong standard question
    assert.ok(run.questions.every((step) => step.role === "scope"));
    assert.equal(run.statuses.get("mat-sabiranje-do-100"), STATUS.INFERRED);
    assert.equal(run.statuses.has(COMPARISON), false); // a soft prerequisite is not inferred
  });
});

test("a pupil who knows nothing masters nothing and bottoms out at the graph roots", async (t) => {
  const pupil = pupilKnowingNothing();
  const graphRoots = index.topicIds.filter((id) => index.prereqsOf(id).length === 0);

  for (const [name, scope] of Object.entries(SCOPES)) {
    await t.test(name, () => {
      const run = runSession(fixtureContext(fixture, scope), pupil);
      const topics = topicsOf(scope);
      const diagnosed = new Set([...topics, ...topics.flatMap((id) => [...index.hardAncestorsOf(id)])]);

      for (const id of index.topicIds) {
        assert.notEqual(run.statuses.get(id), STATUS.MASTERED, `${id} must not be mastered`);
      }
      assert.equal(run.summary.counts.mastered, 0);
      assert.deepEqual(run.summary.untested, []);
      assert.deepEqual(
        run.summary.roots,
        graphRoots.filter((id) => diagnosed.has(id)).map((id) => ({ id, confirmed: true, missed: [`${id}-q3`, `${id}-q1`] })),
      );
      // Everything on the diagnosed paths is weak, in learning order.
      assert.deepEqual(run.summary.path, index.learningOrder([...diagnosed]).map((id) => ({ id, status: STATUS.WEAK })));
    });
  }

  await t.test("questions cover the scope first, then walk back from each weak topic, nearest first", () => {
    const run = runSession(fixtureContext(fixture, SCOPES["grade-full"]), pupilKnowingNothing());

    assert.deepEqual(
      run.questions.map((step) => step.topicId),
      [
        GOAL,
        GOAL,
        "mat-oduzimanje-do-100",
        "mat-oduzimanje-do-100",
        COMPARISON,
        COMPARISON,
        "mat-sabiranje-do-100",
        "mat-sabiranje-do-100",
        "mat-sabiranje-do-20",
        "mat-sabiranje-do-20",
        "mat-sabiranje-do-10",
        "mat-sabiranje-do-10",
        "mat-brojevi-do-10",
        "mat-brojevi-do-10",
      ],
    );
    assert.deepEqual(
      run.questions.map((step) => step.role),
      run.questions.map((step, i) => (i < 8 ? "scope" : "prerequisite")),
    );
    assert.deepEqual(
      run.questions.map((step) => step.question.id.slice(-2)),
      run.questions.map((step, i) => (i % 2 === 0 ? "q3" : "q1")), // the standard question, then the basic one
    );
  });

  await t.test("a grade scope goes back behind the exit topics when it must", () => {
    const run = runSession(fixtureContext(fixture, SCOPES.grade), pupil);
    const asked = new Set(run.questions.map((step) => step.topicId));

    assert.ok(asked.has("mat-sabiranje-do-100"));
    assert.ok(asked.has("mat-brojevi-do-10"));
    assert.ok(run.questions.some((step) => step.role === "prerequisite"));
  });
});

test("guessing rarely passes the choice-only topic", async (t) => {
  const SESSIONS = 2000;
  let mastered = 0;
  let answers = 0;
  let right = 0;

  for (let seed = 1; seed <= SESSIONS; seed += 1) {
    const run = runSession(fixtureContext(fixture, topicScope(SHAPES)), guessingPupil(mulberry32(seed)));
    if (run.statuses.get(SHAPES) === STATUS.MASTERED) mastered += 1;
    answers += run.log.length;
    right += run.log.filter((event) => event.correct).length;
  }

  await t.test("the pupil really guesses among four options", () => {
    assert.ok(right / answers > 0.22 && right / answers < 0.28, `${right} of ${answers} answers were right`);
  });

  await t.test(`the mastered rate ${(mastered / SESSIONS).toFixed(3)} is below 10 %`, () => {
    assert.ok(mastered / SESSIONS < 0.1, `${mastered} of ${SESSIONS} sessions mastered the topic`);
  });
});

test("the budget pauses a session and a topic without questions ends weak", async (t) => {
  await t.test("paused after exactly budget questions; extend continues", () => {
    const run = runSession(fixtureContext(fixture, topicScope(), { budget: 5 }), pupilKnowingNothing());

    assert.equal(run.log.length, 10);
    assert.deepEqual(run.pauses, [5]);
    assert.equal(next(run.states[4]).kind, "question");
    assert.deepEqual(next(run.states[5]), { kind: "paused", asked: 5 });
    assert.deepEqual(next(extend(run.states[5])), run.questions[5]);
    // The second block ends exactly where the questions run out: done, not paused.
    assert.deepEqual(next(run.states[10]), { kind: "done" });
  });

  await t.test("the default budget is 25 questions per block", () => {
    const run = runSession(fixtureContext(fixture, SCOPES["grade-full"]), pupilKnowingNothing());
    assert.equal(createSession(fixtureContext(fixture, topicScope())).budget, 25);
    assert.ok(run.log.length < 25);
    assert.deepEqual(run.pauses, []);
  });

  await t.test("an interrupted session reports unconfirmed roots and untested topics", () => {
    const run = runSession(fixtureContext(fixture, SCOPES.grade, { budget: 3 }), pupilKnowingNothing(), { maxAnswers: 3 });
    const summary = summarise(run.state);

    assert.deepEqual(next(run.state), { kind: "paused", asked: 3 });
    assert.deepEqual(summary.roots, [{ id: GOAL, confirmed: false, missed: [`${GOAL}-q3`, `${GOAL}-q1`] }]);
    assert.deepEqual(summary.untested, ["mat-oduzimanje-do-100"]);
    assert.deepEqual(summary.counts, { mastered: 0, shaky: 0, weak: 1, inferred: 0, untested: 1 });

    // The pause fell between the standard and the basic question of a topic:
    // continuing picks up exactly there.
    assert.deepEqual(next(extend(run.state)), {
      kind: "question",
      topicId: "mat-oduzimanje-do-100",
      question: question("mat-oduzimanje-do-100-q1"),
      role: "scope",
    });
  });

  const withBank = (id, keep) => {
    const bank = structuredClone(fixture.questions);
    bank[id] = keep.map((suffix) => bank[id].find((entry) => entry.id.endsWith(`-${suffix}`)));
    return fixtureContext({ ...fixture, questions: bank }, topicScope(id));
  };

  await t.test("one non-strong standard question and nothing left: weak", () => {
    const run = runSession(withBank("mat-brojevi-do-10", ["q3"]), pupilKnowingAll(index));
    assert.equal(run.log.length, 1);
    assert.equal(run.statuses.get("mat-brojevi-do-10"), STATUS.WEAK);
    assert.deepEqual(run.summary.roots, [{ id: "mat-brojevi-do-10", confirmed: true, missed: [] }]);
  });

  await t.test("no standard question at all: weak without asking", () => {
    const ctx = withBank("mat-brojevi-do-10", ["q1", "q2"]);
    assert.deepEqual(next(createSession(ctx)), { kind: "done" });
    const run = runSession(ctx, pupilKnowingAll(index));
    assert.equal(run.log.length, 0);
    assert.deepEqual(run.summary.roots, [{ id: "mat-brojevi-do-10", confirmed: true, missed: [] }]);
  });

  await t.test("the standard question is wrong and no basic one is left: weak", () => {
    const run = runSession(withBank("mat-brojevi-do-10", ["q3", "q4"]), pupilKnowingNothing());
    assert.equal(run.log.length, 1);
    assert.deepEqual(run.summary.roots, [{ id: "mat-brojevi-do-10", confirmed: true, missed: ["mat-brojevi-do-10-q3"] }]);
  });

  await t.test("history rotates to the least used question of the level", () => {
    const ctx = fixtureContext(fixture, topicScope(), { history: { [`${GOAL}-q3`]: 2, [`${GOAL}-q1`]: 1 } });
    const state = createSession(ctx);

    assert.equal(next(state).question.id, `${GOAL}-q4`); // q3 was used more often
    assert.equal(next(apply(state, { questionId: `${GOAL}-q4`, correct: false })).question.id, `${GOAL}-q2`);
    assert.equal(next(apply(state, { questionId: `${GOAL}-q4`, correct: true })).kind, "done"); // 70 is strong
  });
});

test("a scope chooses the topics the session covers", async (t) => {
  await t.test("an old topic id is diagnosed as the topic it was merged into", () => {
    const run = runSession(fixtureContext(fixture, { kind: "topic", id: "mat-brojevi" }), pupilKnowingNothing());

    assert.deepEqual(run.questions.map((step) => step.topicId), ["mat-brojevi-do-10", "mat-brojevi-do-10"]);
    assert.deepEqual(run.summary.roots, [{ id: "mat-brojevi-do-10", confirmed: true, missed: ["mat-brojevi-do-10-q3", "mat-brojevi-do-10-q1"] }]);
  });

  await t.test("a scope that covers nothing is done at once", () => {
    const empty = { roots: [], path: [], shaky: [], counts: { mastered: 0, shaky: 0, weak: 0, inferred: 0, untested: 0 }, untested: [], outcomes: [] };
    for (const scope of [{ kind: "topic", id: "mat-nepostoji" }, { kind: "unit", grade: 2, unit: "Nema je" }, { kind: "grade", grade: 7 }]) {
      const state = createSession(fixtureContext(fixture, scope));

      assert.deepEqual(next(state), { kind: "done" }, JSON.stringify(scope));
      assert.deepEqual(summarise(state), empty, JSON.stringify(scope));
    }
  });

  await t.test("an unknown scope kind or budget is refused", () => {
    assert.throws(() => createSession(fixtureContext(fixture, { kind: "razred", grade: 2 })), /ZG_BAD_SCOPE/);
    assert.throws(() => createSession(fixtureContext(fixture, undefined)), /ZG_BAD_SCOPE/);
    assert.throws(() => createSession(fixtureContext(fixture, topicScope(), { budget: 0 })), /ZG_BAD_BUDGET/);
    assert.throws(() => createSession(fixtureContext(fixture, topicScope(), { budget: 2.5 })), /ZG_BAD_BUDGET/);
  });
});

test("the exam scope starts at the exit topics of one exam area", async (t) => {
  const examIndex = buildIndex(fixture.topics, fixture.edges, fixture.aliases, EXAM_AREAS);

  await t.test("the exits of an area are its topics that nothing else in the area requires", () => {
    assert.deepEqual(examIndex.examExits("brojevi"), ["mat-oduzimanje-do-100", "mat-zadaci-sa-sabiranjem"]);
    assert.deepEqual(examIndex.examExits("geometrija"), [SHAPES]);
    assert.deepEqual(examIndex.examExits("nema takve oblasti"), []);
  });

  await t.test("a scope that names no area of the map is done at once", () => {
    const empty = { roots: [], path: [], shaky: [], counts: { mastered: 0, shaky: 0, weak: 0, inferred: 0, untested: 0 }, untested: [], outcomes: [] };
    const state = createSession(examContext(fixture, "nema takve oblasti"));

    assert.deepEqual(next(state), { kind: "done" });
    assert.deepEqual(summarise(state), empty);
  });

  await t.test("a pupil who knows everything masters each area through its exits alone", () => {
    const pupil = pupilKnowingAll(examIndex);
    for (const area of ["brojevi", "geometrija"]) {
      const run = runSession(examContext(fixture, area), pupil);
      const exits = examIndex.examExits(area);
      const asked = [...new Set(run.questions.map((step) => step.topicId))].sort();

      assert.deepEqual(asked, exits.slice().sort(), area);
      assert.ok(run.questions.every((step) => step.role === "scope"), area);
      for (const id of examTopics(area)) {
        assert.notEqual(run.statuses.get(id), STATUS.WEAK, `${id} (${area})`);
      }
      assert.deepEqual(run.summary.roots, [], area);
      assert.deepEqual(run.summary.untested, [], area);
      assert.ok(run.pauses.length === 0, area);
    }
    // Both exits of the numbers area have strong standard questions: two answers in all.
    const numbers = runSession(examContext(fixture, "brojevi"), pupil);
    assert.equal(numbers.log.length, 2);
    assert.equal(numbers.statuses.get("mat-zadaci-sa-sabiranjem"), STATUS.MASTERED);
    assert.equal(numbers.statuses.get("mat-oduzimanje-do-100"), STATUS.MASTERED);
    assert.equal(numbers.statuses.get("mat-sabiranje-do-100"), STATUS.INFERRED);
  });

  await t.test("a pupil who knows nothing bottoms out at the roots of the area's paths", () => {
    const pupil = pupilKnowingNothing();
    const graphRoots = examIndex.topicIds.filter((id) => examIndex.prereqsOf(id).length === 0);
    for (const area of ["brojevi", "geometrija"]) {
      const run = runSession(examContext(fixture, area), pupil);
      const exits = examIndex.examExits(area);
      const diagnosed = new Set([...exits, ...exits.flatMap((id) => [...examIndex.hardAncestorsOf(id)])]);

      assert.equal(run.summary.counts.mastered, 0, area);
      assert.deepEqual(run.summary.roots, graphRoots.filter((id) => diagnosed.has(id)).map((id) => ({
        id, confirmed: true, missed: [`${id}-q3`, `${id}-q1`],
      })), area);
      assert.deepEqual(run.summary.path, examIndex.learningOrder([...diagnosed]).map((id) => ({ id, status: STATUS.WEAK })), area);
    }
    // The numbers area never leaves its own topics: geometry is not an ancestor of any of them.
    const numbers = runSession(examContext(fixture, "brojevi"), pupil);
    assert.ok(numbers.questions.every((step) => step.topicId !== SHAPES));
    // A topic of the area required only by a soft edge (poređenje) is neither asked nor inferred.
    assert.equal(numbers.statuses.has("mat-poredjenje-do-100"), false);
  });

  await t.test("a pupil who knows exactly one area is finished there and examined in the others", () => {
    const knowsGeometry = pupilKnowing(examIndex, [SHAPES]);
    const own = runSession(examContext(fixture, "geometrija"), knowsGeometry);
    assert.equal(own.statuses.get(SHAPES), STATUS.MASTERED);
    assert.ok(own.log.length <= 2);
    assert.deepEqual(own.summary.roots, []);

    // Knowing the geometry area does not help in the numbers one: the walk still finds the root.
    const other = runSession(examContext(fixture, "brojevi"), knowsGeometry);
    assert.deepEqual(other.summary.roots.map((root) => root.id), ["mat-brojevi-do-10"]);
    assert.ok(other.questions.some((step) => step.role === "prerequisite"));
  });
});

test("examExits weighs how often the real tests asked each exit", async (t) => {
  // The word-problem exit is asked on the real tests more often than the subtraction exit,
  // so it comes first although the learning order says otherwise.
  const weighted = buildIndex(fixture.topics, fixture.edges, fixture.aliases, EXAM_AREAS, {
    "mat-oduzimanje-do-100": { count: 2, years: [2024] },
    "mat-zadaci-sa-sabiranjem": { count: 9, years: [2024, 2025, 2026] },
  });

  await t.test("the most-asked exit is offered first, then the rest in the learning order", () => {
    assert.deepEqual(weighted.examExits("brojevi"), ["mat-zadaci-sa-sabiranjem", "mat-oduzimanje-do-100"]);
  });

  await t.test("a pupil who misses the most-asked exit is examined on it in the area's scope", () => {
    const pupil = pupilKnowingAllBut(weighted, ["mat-zadaci-sa-sabiranjem"]);
    const run = runSession({ ...examContext(fixture, "brojevi"), index: weighted }, pupil);
    assert.ok(run.questions.some((step) => step.topicId === "mat-zadaci-sa-sabiranjem" && step.role === "scope"));
    assert.notEqual(run.summary.counts.mastered, run.summary.counts.mastered + run.summary.counts.weak);
    assert.equal(run.statuses.get("mat-zadaci-sa-sabiranjem"), STATUS.WEAK);
  });

  await t.test("equal weights leave the learning order", () => {
    const tied = buildIndex(fixture.topics, fixture.edges, fixture.aliases, EXAM_AREAS, {
      "mat-oduzimanje-do-100": { count: 3, years: [2024] },
      "mat-zadaci-sa-sabiranjem": { count: 3, years: [2025] },
    });
    assert.deepEqual(tied.examExits("brojevi"), ["mat-oduzimanje-do-100", "mat-zadaci-sa-sabiranjem"]);
  });

  await t.test("examWeight gives the count and years of an asked topic, null for the rest", () => {
    assert.deepEqual(weighted.examWeight("mat-zadaci-sa-sabiranjem"), { count: 9, years: [2024, 2025, 2026] });
    assert.equal(weighted.examWeight("mat-sabiranje-do-10"), null);
    const odd = buildIndex(fixture.topics, fixture.edges, fixture.aliases, EXAM_AREAS, {
      "mat-oduzimanje-do-100": { count: 0, years: [] },
      "mat-zadaci-sa-sabiranjem": { count: "3", years: [2025] },
    });
    assert.equal(odd.examWeight("mat-oduzimanje-do-100"), null, "a zero count was never asked");
    assert.equal(odd.examWeight("mat-zadaci-sa-sabiranjem"), null, "a count that is not an integer is ignored");
  });

  await t.test("without weights the learning order stands (bundles from before the exam tasks)", () => {
    const plain = buildIndex(fixture.topics, fixture.edges, fixture.aliases, EXAM_AREAS);
    assert.deepEqual(plain.examExits("brojevi"), ["mat-oduzimanje-do-100", "mat-zadaci-sa-sabiranjem"]);
  });
});

test("the result lists the curriculum outcomes of the roots and the path", async (t) => {
  const curriculum = {
    [GOAL]: [{ edition: "g2-2026", outcome: "g2-2026-004", match: "exact" }],
    "mat-sabiranje-do-100": [{ edition: "g2-2026", outcome: "g2-2026-001", match: "exact" }],
    "mat-sabiranje-do-20": [
      { edition: "g1-2026", outcome: "g1-2026-003", match: "exact" },
      { edition: "g2-2026", outcome: "g2-2026-004", match: "partial" },
    ],
    "mat-sabiranje-do-10": [{ edition: "g1-2026", outcome: "g1-2026-002", match: "exact" }],
    "mat-brojevi-do-10": [{ edition: "g1-2026", outcome: "g1-2026-001", match: "exact" }],
    "mat-oduzimanje-do-100": [{ edition: "g2-2026", outcome: "g2-2026-003", match: "exact" }],
    [COMPARISON]: [{ edition: "g2-2026", outcome: "g2-2026-002", match: "exact" }],
  };

  await t.test("each outcome once, in the learning order of its topics", () => {
    // The root is sabiranje do 20; the path is sabiranje do 20, sabiranje do 100, the goal.
    const run = runSession(fixtureContext(fixture, topicScope(), { curriculum }), pupilKnowingAllBut(index, ["mat-sabiranje-do-20"]));

    assert.deepEqual(run.summary.path.map((entry) => entry.id), ["mat-sabiranje-do-20", "mat-sabiranje-do-100", GOAL]);
    assert.deepEqual(run.summary.outcomes, [
      { edition: "g1-2026", id: "g1-2026-003" },
      { edition: "g2-2026", id: "g2-2026-004" }, // shared by sabiranje do 20 and the goal
      { edition: "g2-2026", id: "g2-2026-001" },
    ]);
  });

  await t.test("there are no outcomes without a curriculum", () => {
    const run = runSession(fixtureContext(fixture, topicScope()), pupilKnowingNothing());

    assert.deepEqual(run.summary.outcomes, []);
  });
});

test("replaying the log rebuilds the live state", async (t) => {
  const corpus = syntheticCorpus(4);
  const ctx = { scope: { kind: "grade-full", grade: 4 }, index: corpus.index, bank: corpus.bank, history: {} };
  const run = runSession(ctx, randomPupil(mulberry32(11), 0.15), { maxAnswers: 60 });

  await t.test("the sample session is long and varied enough", () => {
    assert.equal(run.log.length, 60);
    assert.deepEqual(run.pauses, [25, 50]);
    assert.ok(run.summary.roots.length >= 1);
    assert.ok(run.summary.counts.mastered >= 1);
    assert.ok(run.summary.counts.shaky >= 1);
    assert.ok(run.summary.counts.weak >= 1);
    assert.ok(run.summary.counts.inferred >= 1);
    // Interrupted after 60 answers: some scope topics are still untested in the
    // earlier prefixes, and not every root has all its ancestors judged yet.
    assert.ok(run.states.some((state) => summarise(state).untested.length > 0));
    assert.ok(run.summary.roots.some((root) => root.confirmed === false));
  });

  await t.test("reduce of every prefix equals the live state after that prefix", () => {
    for (let length = 0; length <= 60; length += 1) {
      assert.deepEqual(view(reduce(run.log.slice(0, length), ctx)), view(run.states[length]), `after ${length} answers`);
    }
  });

  await t.test("the pauses sit exactly on the block boundaries", () => {
    assert.deepEqual(next(reduce(run.log.slice(0, 25), ctx)), { kind: "paused", asked: 25 });
    assert.deepEqual(next(reduce(run.log.slice(0, 50), ctx)), { kind: "paused", asked: 50 });
    assert.equal(next(reduce(run.log.slice(0, 26), ctx)).kind, "question");
  });

  await t.test("an event that does not fit is dropped together with everything after it", () => {
    const corrupted = [...run.log];
    corrupted[30] = { questionId: "syn-topic-00-q9", correct: true };
    corrupted[31] = { questionId: "not-even-a-question", correct: true };

    assert.deepEqual(view(reduce(corrupted, ctx)), view(reduce(run.log.slice(0, 30), ctx)));
    assert.equal(reduce(corrupted, ctx).log.length, 30);
  });

  await t.test("a log that is not a list gives a fresh session", () => {
    for (const log of [undefined, null, "abc", 5, { length: 3 }]) {
      assert.deepEqual(view(reduce(log, ctx)), view(createSession(ctx)));
    }
  });
});

test("apply refuses an answer to a question that was not asked", async (t) => {
  const ctx = fixtureContext(fixture, topicScope());
  const fresh = createSession(ctx);
  const asked = next(fresh).question.id;
  const outOfSync = { name: "Error", message: "ZG_OUT_OF_SYNC" };

  await t.test("a wrong question id throws ZG_OUT_OF_SYNC", () => {
    for (const event of [
      { questionId: `${asked}-x`, correct: true },
      { questionId: asked.toUpperCase(), correct: false },
      { questionId: "mat-brojevi-do-10-q1", correct: true },
      undefined,
    ]) {
      assert.throws(() => apply(fresh, event), outOfSync, JSON.stringify(event));
    }
  });

  await t.test("a refused answer leaves the state untouched", () => {
    assert.deepEqual(fresh, createSession(ctx));
  });

  await t.test("apply returns a new state that remembers only the answer", () => {
    const after = apply(fresh, { questionId: asked, correct: true, extra: "ignored" });

    assert.notEqual(after, fresh);
    assert.deepEqual(fresh.log, []);
    assert.deepEqual(after.log, [{ questionId: asked, correct: true }]);
  });

  await t.test("nothing can be answered while paused or done", () => {
    const paused = runSession(fixtureContext(fixture, SCOPES.grade, { budget: 3 }), pupilKnowingNothing(), { maxAnswers: 3 }).state;
    const done = runSession(ctx, pupilKnowingAll(index)).state;

    for (const state of [paused, done]) {
      assert.throws(() => apply(state, { questionId: asked, correct: true }), outOfSync);
    }
  });
});

test("a session survives the share link", async (t) => {
  const log = [
    { questionId: `${GOAL}-q3`, correct: false },
    { questionId: `${GOAL}-q1`, correct: false },
  ];
  const scopes = [
    ...Object.values(SCOPES),
    { kind: "topic", id: "mat-brojevi" },
    { kind: "unit", grade: 3, unit: "Geometrija i merenje – č, ć, š, ž, đ" },
    { kind: "exam", area: "brojevi" },
  ];

  await t.test("round trip for every scope kind", () => {
    for (const scope of scopes) {
      const text = encodeSession({ scope, log });

      assert.match(text, /^v1\.[A-Za-z0-9_-]+$/, "must be safe inside a URL fragment");
      assert.deepEqual(decodeSession(text), { scope, log });
    }
    assert.deepEqual(decodeSession(encodeSession({ scope: SCOPES.topic, log: [] })), { scope: SCOPES.topic, log: [] });
  });

  await t.test("the payload is base64url of UTF-8 JSON", () => {
    for (const scope of scopes) {
      const payload = Buffer.from(encodeSession({ scope, log }).slice(3), "base64url");

      assert.deepEqual(JSON.parse(payload.toString("utf8")), { scope, log });
    }
  });

  await t.test("the same session always gives the same link", () => {
    assert.equal(encodeSession({ scope: SCOPES.unit, log }), encodeSession({ scope: SCOPES.unit, log }));
  });

  await t.test("encoding something that is not a session is refused", () => {
    assert.throws(() => encodeSession({ scope: { kind: "nope", id: "x" }, log: [] }), /ZG_BAD_SCOPE/);
    assert.throws(() => encodeSession({ scope: { kind: "exam", area: 5 }, log: [] }), /ZG_BAD_SCOPE/);
    assert.throws(() => encodeSession({ scope: { kind: "exam" }, log: [] }), /ZG_BAD_SCOPE/);
    assert.throws(() => encodeSession({ scope: SCOPES.topic, log: "x" }), /ZG_BAD_LOG/);
    assert.throws(() => encodeSession({ scope: SCOPES.topic, log: [{ questionId: 5, correct: true }] }), /ZG_BAD_LOG/);
  });

  await t.test("garbage gives null", () => {
    const garbage = [undefined, null, 42, {}, "", "v1", "v1.", "v2.e30", "e30", "v1.e30=", "v1.e3/e", "v1.e3+e", "v1.a", "v1.YQ", "v1.eyJzY29wZSI6", "v1.Wy0xLDJd"];
    for (const text of garbage) {
      assert.equal(decodeSession(text), null, String(text));
    }
  });

  await t.test("well-formed base64 that is not a session gives null", () => {
    const pack = (value) => `v1.${Buffer.from(JSON.stringify(value), "utf8").toString("base64url")}`;
    const notSessions = [
      null,
      5,
      "x",
      [],
      {},
      { scope: SCOPES.topic },
      { log },
      { scope: { kind: "nope", id: "x" }, log },
      { scope: { kind: "topic" }, log },
      { scope: { kind: "unit", grade: "2", unit: "Brojevi" }, log },
      { scope: SCOPES.topic, log: "x" },
      { scope: SCOPES.topic, log: [{ questionId: 5, correct: true }] },
      { scope: SCOPES.topic, log: [{ questionId: "a", correct: "yes" }] },
    ];
    for (const value of notSessions) {
      assert.equal(decodeSession(pack(value)), null, JSON.stringify(value));
    }
  });

  await t.test("a decoded link rebuilds the session it was made from", () => {
    const run = runSession(fixtureContext(fixture, SCOPES["grade-full"]), pupilKnowingNothing());
    const restored = reduce(decodeSession(encodeSession({ scope: SCOPES["grade-full"], log: run.log })).log, fixtureContext(fixture, SCOPES["grade-full"]));

    assert.deepEqual(view(restored), view(run.state));
  });
});


test("a shared link cannot carry more than a session", () => {
  const scope = { kind: "topic", id: "mat-sabiranje-do-100" };
  const event = { questionId: "mat-sabiranje-do-100-q1", correct: true };
  const long = Array.from({ length: 1001 }, () => event);
  assert.throws(() => encodeSession({ scope, log: long }), /ZG_BAD_LOG/);
  const forged = "v1." + Buffer.from(JSON.stringify({ scope, log: long })).toString("base64url");
  assert.equal(decodeSession(forged), null);
  assert.equal(decodeSession("v1." + "A".repeat(200_001)), null);
  assert.equal(decodeSession(encodeSession({ scope, log: Array.from({ length: 1000 }, () => event) })).log.length, 1000);
});
