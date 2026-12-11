import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTexturePlan,
  createDefaultRegistry,
  renderVariations,
  withVariation,
} from "../dist/index.js";

const characterRequest = {
  class: "character",
  category: "humanoid",
  style: "realistic",
  platform: "pc",
  quality: "hero",
  preset: "preset.character.hero_realistic",
};

test("variation is deterministic for the same seed", () => {
  const registry = createDefaultRegistry();
  const [a] = registry.vary(characterRequest, { seed: "npc-abc" });
  const [b] = registry.vary(characterRequest, { seed: "npc-abc" });
  assert.equal(a.signature, b.signature);
  assert.deepEqual(a.traits, b.traits);
  assert.deepEqual(a.colors, b.colors);
});

test("different seeds produce distinct identities", () => {
  const registry = createDefaultRegistry();
  const variants = Array.from({ length: 24 }, (_, index) =>
    registry.vary(characterRequest, { seed: `npc-${index}` })[0],
  );
  assert.ok(new Set(variants.map((variant) => variant.signature)).size > 20);
  assert.ok(new Set(variants.map((variant) => variant.traits["appearance.skin.tone"])).size > 3);
  assert.ok(new Set(variants.map((variant) => variant.traits["identity.face.jawWidth"])).size > 5);
});

test("variation preserves kind, archetype and material families", () => {
  const registry = createDefaultRegistry();
  const base = registry.resolve(characterRequest);
  const variant = registry.vary(characterRequest, { seed: "preserve-01" })[0];
  const reResolved = registry.resolve({
    ...characterRequest,
    overrides: [...(characterRequest.overrides ?? []), ...variant.overrides],
  });

  assert.equal(reResolved.flat["meta.assetClass"], base.flat["meta.assetClass"]);
  assert.equal(reResolved.flat["meta.category"], base.flat["meta.category"]);
  assert.deepEqual(
    reResolved.flat["surface.material.families"],
    base.flat["surface.material.families"],
  );
  assert.deepEqual(
    reResolved.cells.filter((cell) => cell.layer === "archetype").map((cell) => cell.id).sort(),
    base.cells.filter((cell) => cell.layer === "archetype").map((cell) => cell.id).sort(),
  );
  assert.equal(
    variant.diagnostics.filter((diagnostic) => diagnostic.severity === "error").length,
    0,
  );
});

test("variation only writes identity and appearance namespaces", () => {
  const registry = createDefaultRegistry();
  const variant = registry.vary(characterRequest, { seed: "namespace-01" })[0];
  const allowed =
    /^(identity|appearance|surface\.variation|material\.variation|presentation\.palette)\./;
  for (const override of variant.overrides) {
    assert.match(override.path, allowed);
  }
  assert.ok(!variant.overrides.some((override) => override.path.startsWith("meta.")));
  assert.ok(!variant.overrides.some((override) => override.path.startsWith("rig.")));
});

test("locks and forced traits are respected", () => {
  const registry = createDefaultRegistry();
  const locked = registry.vary(characterRequest, {
    seed: "lock-01",
    locks: ["appearance.hair.color"],
  })[0];
  assert.ok(
    !locked.overrides.some((override) => override.path === "appearance.hair.color"),
  );
  assert.ok(locked.diagnostics.some((diagnostic) => diagnostic.code === "variation.locked"));

  const forced = registry.vary(characterRequest, {
    seed: "force-01",
    overrides: { "appearance.hair.color": "#123456" },
  })[0];
  assert.equal(forced.traits["appearance.hair.color"], "#123456");
});

test("request literals are locked unless variation explicitly forces them", () => {
  const registry = createDefaultRegistry();
  const request = {
    ...characterRequest,
    overrides: [{ path: "identity.age", op: "set", value: 30 }],
  };
  const variant = registry.vary(request, { seed: "request-lock" })[0];
  assert.equal(variant.traits["identity.age"], undefined);
  assert.equal(registry.resolve(withVariation(request, variant)).flat["identity.age"], 30);

  const forced = registry.vary(request, {
    seed: "request-lock",
    overrides: { "identity.age": 44 },
  })[0];
  assert.equal(forced.traits["identity.age"], 44);
});

test("kind-specific generators use the right material vocabulary", () => {
  const registry = createDefaultRegistry();
  const quadruped = registry.vary({ class: "creature", category: "quadruped" }, {
    seed: "fur-01",
  })[0];
  assert.ok(quadruped.traits["appearance.fur.length"] !== undefined);

  const avian = registry.vary({ class: "creature", category: "avian" }, {
    seed: "feather-01",
  })[0];
  assert.ok(avian.traits["appearance.feathers.length"] !== undefined);

  const aquatic = registry.vary({ class: "creature", category: "aquatic" }, {
    seed: "scale-01",
  })[0];
  assert.ok(aquatic.traits["appearance.scales.size"] !== undefined);

  const weapon = registry.vary({ class: "prop", category: "weapon" }, {
    seed: "weapon-01",
  })[0];
  assert.ok(weapon.materials.metal);
  assert.equal(weapon.traits["appearance.fur.length"], undefined);
});

test("environment variation produces a coherent palette and weather", () => {
  const registry = createDefaultRegistry();
  const variant = registry.vary({ class: "environment", category: "exterior" }, {
    seed: "biome-01",
  })[0];
  assert.ok(variant.colors.sky);
  assert.ok(variant.colors.foliage);
  assert.ok(typeof variant.traits["appearance.season"] === "string");
  assert.ok(typeof variant.traits["appearance.weather"] === "string");
  assert.ok(
    variant.overrides.every((override) => !override.path.startsWith("environment.context")),
  );
});

test("a variant can be fed back into resolution and texture planning", () => {
  const registry = createDefaultRegistry();
  const variant = registry.vary(characterRequest, { seed: "roundtrip-01" })[0];
  const resolved = registry.resolve(withVariation(characterRequest, variant));
  const plan = buildTexturePlan(resolved);

  assert.equal(
    resolved.flat["appearance.hair.color"],
    variant.traits["appearance.hair.color"],
  );
  assert.ok(plan.families.includes("skin"));
  assert.ok(plan.maps.some((map) => map.map === "opacity"));
});

test("every asset class keeps its kind under variation", () => {
  const registry = createDefaultRegistry();
  const requests = [
    { class: "character", category: "humanoid" },
    { class: "creature", category: "quadruped" },
    { class: "prop", category: "weapon" },
    { class: "environment", category: "exterior" },
    { class: "architecture", category: "building" },
    { class: "vehicle", category: "ground" },
    { class: "vegetation", category: "tree" },
    { class: "vfx", category: "particle" },
  ];
  for (const request of requests) {
    const variants = registry.vary(request, { seed: `kind-${request.class}`, count: 2 });
    assert.equal(variants.length, 2);
    for (const variant of variants) {
      assert.equal(variant.kind, request.class);
      assert.ok(
        !variant.diagnostics.some((diagnostic) => diagnostic.code === "variation.changed-kind"),
        `${request.class} changed kind`,
      );
    }
  }
});

test("variation rendering includes identity sections", () => {
  const registry = createDefaultRegistry();
  const variants = registry.vary(characterRequest, { seed: "render-01", count: 2 });
  const markdown = renderVariations(variants);
  assert.match(markdown, /# Identity variations/);
  assert.match(markdown, /## 1 ·/);
  assert.match(markdown, /### Colours/);
  assert.match(markdown, /### Traits/);
});
