import test from "node:test";
import assert from "node:assert/strict";
import {
  generateWorld,
  renderWorld,
  worldToObj,
} from "../dist/index.js";

const options = {
  seed: "test-realm",
  name: "Test Realm",
  style: "hybrid",
  regions: 2,
  settlementsPerRegion: 2,
  danger: 0.5,
  magic: 0.5,
};

test("world generation is deterministic", () => {
  const a = generateWorld(options);
  const b = generateWorld(options);
  assert.deepEqual(a, b);
});

test("different seeds create different worlds", () => {
  const a = generateWorld({ ...options, name: undefined, seed: "seed-a" });
  const b = generateWorld({ ...options, name: undefined, seed: "seed-b" });
  assert.notEqual(a.name, b.name);
  assert.notDeepEqual(
    a.regions.map((region) => region.settlements.map((settlement) => settlement.name)),
    b.regions.map((region) => region.settlements.map((settlement) => settlement.name)),
  );
});

test("world counts and summaries are consistent", () => {
  const world = generateWorld(options);
  assert.equal(world.regions.length, 2);
  assert.equal(world.summary.settlements, 4);
  assert.equal(world.summary.buildings, world.regions.flatMap((r) => r.settlements).flatMap((s) => s.buildings).length);
  assert.equal(world.summary.npcs, world.regions.flatMap((r) => r.settlements).flatMap((s) => s.npcs).length);
  assert.equal(world.summary.quests, world.regions.flatMap((r) => r.settlements).flatMap((s) => s.quests).length);
  assert.equal(world.streaming.cells.length, world.summary.streamingCells);
  assert.ok(world.summary.buildings > 0);
  assert.ok(world.summary.npcs > 0);
  assert.ok(world.summary.quests > 0);
  for (const region of world.regions) {
    assert.equal(region.settlements.length, 2);
    for (const settlement of region.settlements) {
      assert.ok(settlement.buildings.length > 0);
      assert.ok(settlement.npcs.length > 0);
      assert.ok(settlement.quests.length > 0);
      assert.ok(settlement.position.every(Number.isFinite));
    }
  }
});

test("asset hooks keep their lattice kinds", () => {
  const world = generateWorld(options);
  for (const region of world.regions) {
    for (const settlement of region.settlements) {
      for (const building of settlement.buildings) {
        assert.equal(building.lattice.class, "architecture");
      }
      for (const npc of settlement.npcs) {
        assert.equal(npc.lattice.class, "character");
      }
      for (const fauna of settlement.fauna) {
        assert.equal(fauna.lattice.class, "creature");
      }
      for (const prop of settlement.props) {
        assert.ok(["prop", "vegetation"].includes(prop.lattice.class));
      }
    }
  }
});

test("style changes the render budget, not the world kind", () => {
  const wow = generateWorld({ ...options, style: "wow" });
  const got = generateWorld({ ...options, style: "got" });
  assert.equal(wow.style, "wow");
  assert.equal(got.style, "got");
  assert.ok(wow.streaming.budget.triangles < got.streaming.budget.triangles);
  assert.equal(wow.regions.length, got.regions.length);
});

test("OBJ export produces valid indexed geometry", () => {
  const world = generateWorld({ ...options, regions: 1, settlementsPerRegion: 1 });
  const { obj, mtl } = worldToObj(world, "test.mtl");
  assert.match(obj, /^mtllib test\.mtl$/m);
  assert.match(obj, /^v /m);
  assert.match(obj, /^f /m);
  assert.match(obj, /^usemtl /m);
  assert.match(obj, /^o /m);
  assert.match(mtl, /^newmtl /m);

  const vertexCount = obj.split("\n").filter((line) => line.startsWith("v ")).length;
  const faces = obj.split("\n").filter((line) => line.startsWith("f "));
  assert.ok(vertexCount > 0);
  assert.ok(faces.length > 0);
  for (const face of faces) {
    for (const index of face.slice(2).split(" ").map(Number)) {
      assert.ok(Number.isInteger(index));
      assert.ok(index >= 1 && index <= vertexCount);
    }
  }
  for (const line of obj.split("\n").filter((entry) => entry.startsWith("v "))) {
    for (const value of line.slice(2).split(" ").map(Number)) {
      assert.ok(Number.isFinite(value));
    }
  }
});

test("world rendering contains region and settlement sections", () => {
  const world = generateWorld(options);
  const markdown = renderWorld(world);
  assert.match(markdown, /^# Test Realm/m);
  assert.match(markdown, /## Summary/);
  assert.match(markdown, /### Settlements/);
  assert.match(markdown, /Quest hooks:/);
  assert.match(markdown, /## Render budget/);
});
