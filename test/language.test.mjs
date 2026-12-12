import test from "node:test";
import assert from "node:assert/strict";
import {
  frameToLatticeHint,
  parseSentence,
  parseText,
  renderFrame,
  renderFramesMarkdown,
  tokenize,
} from "../dist/index.js";

test("tokenizer keeps words, numbers and punctuation", () => {
  const tokens = tokenize("Build 3 huts, then add a well.");
  assert.deepEqual(
    tokens.map((token) => token.normalized),
    ["build", "3", "huts", ",", "then", "add", "a", "well", "."],
  );
});

test("an imperative asset request fills the core roles", () => {
  const frame = parseSentence(
    "Build a fluffy realistic wolf creature in the snowy forest at night for a mobile RPG",
  );
  assert.equal(frame.speechAct, "command");
  assert.equal(frame.intent, "create");
  assert.equal(frame.predicate, "create");
  assert.match(frame.object?.text ?? "", /wolf creature/);
  assert.equal(frame.roles.where?.head, "forest");
  assert.equal(frame.roles.where?.preposition, "in");
  assert.equal(frame.roles.when?.head, "night");
  assert.equal(frame.roles.why?.preposition, "for");
  assert.ok(frame.attributes.some((attribute) => attribute.key === "surface" && attribute.value === "fur"));
  assert.ok(frame.attributes.some((attribute) => attribute.key === "style" && attribute.value === "realistic"));
  assert.ok(frame.attributes.some((attribute) => attribute.key === "platform" && attribute.value === "mobile"));
  assert.ok(frame.entities.some((entity) => entity.canonical === "creature"));
  assert.ok(!frame.entities.some((entity) => entity.text === "Build"));
});

test("a yes/no question finds the subject and predicate", () => {
  const frame = parseSentence(
    "is our lattice trained for english grammar to understand the intents from the content?",
  );
  assert.equal(frame.speechAct, "question");
  assert.equal(frame.intent, "describe");
  assert.equal(frame.predicate, "train");
  assert.equal(frame.subject?.text, "our lattice");
  assert.ok(frame.roles.why);
  assert.ok(frame.confidence > 0.5);
});

test("wh-questions map who and where", () => {
  const frame = parseSentence("who is the guard in the village at dawn");
  assert.equal(frame.roles.who?.text.includes("guard") || frame.roles.who?.preposition === "who", true);
  assert.equal(frame.roles.where?.head, "village");
  assert.equal(frame.roles.when?.head, "dawn");
  assert.ok(frame.entities.some((entity) => entity.canonical === "role:guard"));
});

test("compare is its own intent and reconstruction is stable", () => {
  const frame = parseSentence("compare a stylized hut with a realistic tavern");
  assert.equal(frame.intent, "compare");
  const reconstructed = renderFrame(frame);
  assert.match(reconstructed, /^Compare /);
  assert.match(reconstructed, /hut/);
  assert.match(reconstructed, /tavern/);
});

test("a frame maps to a lattice hint without guessing a class from nothing", () => {
  const creature = frameToLatticeHint(parseSentence("create a wolf creature for the forest"));
  assert.equal(creature.class, "creature");
  assert.equal(creature.category, "quadruped");
  assert.ok(creature.tags.includes("creature"));

  const vague = frameToLatticeHint(parseSentence("think about the meaning of this"));
  assert.equal(vague.class, undefined);
});

test("multi-sentence text returns multiple frames and renders", () => {
  const frames = parseText("Build a hut in the forest. Add a guard at the gate.");
  assert.equal(frames.length, 2);
  assert.equal(frames[0].intent, "create");
  assert.equal(frames[1].intent, "create");
  const markdown = renderFramesMarkdown(frames);
  assert.match(markdown, /# Intent frames/);
  assert.match(markdown, /### Semantic roles/);
  assert.match(markdown, /### Canonical reconstruction/);
});

test("unknown content becomes residue instead of a false role", () => {
  const frame = parseSentence("zorblax the widget");
  assert.ok(frame.residue.includes("zorblax"));
  assert.equal(frame.intent, "unknown");
});
