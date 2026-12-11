import test from "node:test";
import assert from "node:assert/strict";
import {
  LatticeRegistry,
  createDefaultRegistry,
  renderMarkdown,
} from "../dist/index.js";

const characterRequest = {
  class: "character",
  category: "humanoid",
  style: "stylized",
  platform: "mobile",
  quality: "game",
  preset: "preset.character.stylized_npc",
};

test("the built-in lattice is valid", () => {
  const registry = createDefaultRegistry();
  const diagnostics = registry.validate();
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  assert.deepEqual(errors, []);
  assert.ok(registry.cells.length >= 60);
});

test("a stylized mobile NPC resolves with composed budgets and a pipeline", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve(characterRequest);

  assert.equal(resolved.flat["meta.assetClass"], "character");
  assert.equal(resolved.flat["meta.style"], "stylized");
  assert.equal(resolved.flat["rig.required"], true);
  assert.equal(resolved.flat["animation.required"], true);
  assert.ok(resolved.flat["animation.set"].includes("emote_wave"));

  // Tightest max wins: mobile 45k beats stylized 80k.
  assert.equal(resolved.envelopes["geometry.budget.triangles"].max, 45000);
  // Preset 1024 beats mobile 2048.
  assert.equal(resolved.envelopes["surface.texture.resolution"].max, 1024);
  assert.equal(resolved.envelopes["runtime.materials"].max, 2);
  assert.equal(resolved.envelopes["runtime.lod.count"].min, 3);

  assert.ok(resolved.tasks.some((task) => task.id === "npc-integration"));
  assert.ok(resolved.tasks.some((task) => task.id === "face-rig"));
  assert.equal(
    resolved.diagnostics.filter((diagnostic) => diagnostic.severity === "error").length,
    0,
  );
});

test("profiles only apply when the request dial matches", () => {
  const registry = createDefaultRegistry();
  const withoutStyle = registry.resolve({ class: "prop", category: "hero" });
  const withStyle = registry.resolve({
    class: "prop",
    category: "hero",
    style: "stylized",
  });
  assert.ok(!withoutStyle.cells.some((cell) => cell.id === "profile.style.stylized"));
  assert.ok(withStyle.cells.some((cell) => cell.id === "profile.style.stylized"));
});

test("instance overrides win and keep provenance", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve({
    class: "prop",
    category: "weapon",
    overrides: [
      { path: "geometry.budget.triangles", op: "set", value: 1234 },
      { path: "metadata.assetId", op: "set", value: "sm_test_blaster" },
    ],
  });
  assert.equal(resolved.flat["geometry.budget.triangles"], 1234);
  assert.equal(resolved.flat["metadata.assetId"], "sm_test_blaster");
  const provenance = resolved.provenance["geometry.budget.triangles"];
  assert.ok(provenance.some((entry) => entry.cellId === "instance.overrides"));
  assert.equal(
    resolved.diagnostics.filter((diagnostic) => diagnostic.severity === "error").length,
    0,
  );
});

test("cross-rules catch incomplete AI provenance", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve({
    class: "prop",
    overrides: [{ path: "provenance.origin", op: "set", value: "ai" }],
  });
  assert.ok(
    resolved.diagnostics.some(
      (diagnostic) => diagnostic.code === "cross_rule.provenance.ai-needs-review",
    ),
  );
});

test("required values are warnings by default and errors in strict mode", () => {
  const cells = [
    {
      id: "test.required",
      layer: "axiom",
      name: "Required test",
      summary: "A synthetic cell.",
      selector: { all: true },
      constraints: [{ path: "thing.value", op: "required" }],
    },
  ];
  const registry = new LatticeRegistry(cells);
  const relaxed = registry.resolve({ class: "prop" });
  const missing = relaxed.diagnostics.find(
    (diagnostic) => diagnostic.code === "constraint.missing_required",
  );
  assert.equal(missing?.severity, "warning");

  const strict = registry.resolve({ class: "prop", strict: true });
  const strictMissing = strict.diagnostics.find(
    (diagnostic) => diagnostic.code === "constraint.missing_required",
  );
  assert.equal(strictMissing?.severity, "error");
});

test("forbidden literals are reported and removed", () => {
  const cells = [
    {
      id: "test.forbidden",
      layer: "axiom",
      name: "Forbidden test",
      summary: "A synthetic cell.",
      selector: { all: true },
      constraints: [
        { path: "thing.value", op: "set", value: 1 },
        { path: "thing.value", op: "forbidden" },
      ],
    },
  ];
  const resolved = new LatticeRegistry(cells).resolve({ class: "prop" });
  assert.ok(
    resolved.diagnostics.some(
      (diagnostic) => diagnostic.code === "constraint.forbidden_value",
    ),
  );
  assert.equal("thing.value" in resolved.flat, false);
});

test("inheritance cycles are rejected", () => {
  const cells = [
    {
      id: "cycle.a",
      layer: "axiom",
      name: "A",
      summary: "A",
      extends: ["cycle.b"],
    },
    {
      id: "cycle.b",
      layer: "axiom",
      name: "B",
      summary: "B",
      extends: ["cycle.a"],
    },
  ];
  const diagnostics = new LatticeRegistry(cells).validate();
  assert.ok(diagnostics.some((diagnostic) => diagnostic.code === "registry.cycle"));
});

test("task dependency cycles are reported", () => {
  const cells = [
    {
      id: "test.tasks",
      layer: "axiom",
      name: "Tasks",
      summary: "Task cycle",
      selector: { all: true },
      tasks: [
        { id: "task.a", stage: "model", title: "A", dependsOn: ["task.b"] },
        { id: "task.b", stage: "model", title: "B", dependsOn: ["task.a"] },
      ],
    },
  ];
  const resolved = new LatticeRegistry(cells).resolve({ class: "prop" });
  assert.ok(resolved.diagnostics.some((diagnostic) => diagnostic.code === "task.cycle"));
  assert.deepEqual(resolved.taskOrder.sort(), ["task.a", "task.b"]);
});

test("similarity search finds related cells", () => {
  const registry = createDefaultRegistry();
  const matches = registry.similar({
    class: "character",
    category: "humanoid",
    tags: ["npc", "stylized"],
    facets: ["rig"],
  });
  assert.ok(matches.length > 0);
  assert.ok(matches.some((match) => match.cellId === "character.humanoid"));
  assert.ok(matches.some((match) => match.cellId === "preset.character.stylized_npc"));
});

test("Markdown rendering contains the brief sections", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve(characterRequest);
  const markdown = renderMarkdown(resolved);
  assert.match(markdown, /# Lattice brief/);
  assert.match(markdown, /## Resolved specification/);
  assert.match(markdown, /## Pipeline/);
  assert.match(markdown, /## Diagnostics/);
});
