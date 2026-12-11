import test from "node:test";
import assert from "node:assert/strict";
import {
  LatticeRegistry,
  buildTexturePlan,
  createDefaultRegistry,
  renderTexturePlan,
} from "../dist/index.js";

test("a realistic hero character gets skin, hair, eye and cloth detail", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve({
    class: "character",
    category: "humanoid",
    style: "realistic",
    platform: "pc",
    quality: "hero",
    preset: "preset.character.hero_realistic",
  });
  const plan = buildTexturePlan(resolved);

  assert.ok(plan.families.includes("skin"));
  assert.ok(plan.families.includes("hair"));
  assert.ok(plan.families.includes("eyes"));
  assert.ok(plan.families.includes("cloth"));

  assert.ok(plan.maps.some((map) => map.map === "sss"));
  assert.ok(plan.maps.some((map) => map.map === "opacity"));
  assert.ok(plan.maps.some((map) => map.map === "anisotropy"));
  assert.ok(plan.layers.some((layer) => layer.id === "skin.pores"));
  assert.ok(plan.layers.some((layer) => layer.id === "hair.clump"));
  assert.equal(plan.grooming?.kinds.includes("hair"), true);
  assert.ok(plan.shaderModels.includes("skin_sss"));
  assert.ok(plan.shaderModels.includes("hair_anisotropic"));
  assert.deepEqual(
    plan.checks.filter((check) => check.severity === "error"),
    [],
  );
});

test("a furry quadruped gets fur grooming and layered fur detail", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve({
    class: "creature",
    category: "quadruped",
    style: "semi-real",
    platform: "pc",
    quality: "game",
  });
  const plan = buildTexturePlan(resolved);

  assert.equal(plan.grooming?.kinds.includes("fur"), true);
  assert.ok(plan.layers.some((layer) => layer.id === "fur.undercoat"));
  assert.ok(plan.layers.some((layer) => layer.id === "fur.guard-hairs"));
  assert.ok(plan.maps.some((map) => map.map === "direction"));
  assert.deepEqual(
    plan.checks.filter((check) => check.severity === "error"),
    [],
  );
});

test("a weapon has hard-surface materials but no grooming", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve({
    class: "prop",
    category: "weapon",
    platform: "pc",
    quality: "hero",
    preset: "preset.prop.scifi_weapon",
  });
  const plan = buildTexturePlan(resolved);

  assert.ok(plan.families.includes("metal"));
  assert.equal(plan.grooming, undefined);
  assert.ok(plan.layers.some((layer) => layer.family === "metal"));
});

test("a hair-only asset without maps reports missing opacity and detail", () => {
  const cells = [
    {
      id: "test.hair-only",
      layer: "axiom",
      name: "Hair only",
      summary: "Synthetic test cell.",
      selector: { all: true },
      constraints: [
        { path: "surface.material.families", op: "set", value: ["hair"] },
      ],
    },
  ];
  const resolved = new LatticeRegistry(cells).resolve({ class: "prop" });
  const plan = buildTexturePlan(resolved);

  assert.ok(
    plan.checks.some(
      (check) => check.id === "texture.grooming-without-opacity" && check.severity === "error",
    ),
  );
  assert.ok(plan.checks.some((check) => check.id === "texture.family-without-detail"));
});

test("texture plans render as Markdown", () => {
  const registry = createDefaultRegistry();
  const resolved = registry.resolve({
    class: "character",
    category: "humanoid",
    style: "realistic",
    platform: "pc",
    quality: "hero",
  });
  const markdown = renderTexturePlan(buildTexturePlan(resolved));
  assert.match(markdown, /# Texture plan/);
  assert.match(markdown, /## Maps/);
  assert.match(markdown, /## Detail stack/);
  assert.match(markdown, /## Grooming/);
  assert.match(markdown, /## Checks/);
});
