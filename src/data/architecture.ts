import type { LatticeCell } from "../types.js";
import { append, max, min, oneOf, rec, recommend, set } from "./helpers.js";

export const architectureCells: readonly LatticeCell[] = [
  {
    id: "domain.architecture",
    layer: "domain",
    name: "Architecture domain",
    summary:
      "Buildings and interior spaces: floor plans, facades, modular kits, collision, navigation and baked light.",
    extends: [
      "axiom.frame",
      "axiom.geometry",
      "axiom.surface",
      "axiom.naming",
      "axiom.metadata",
      "axiom.interchange",
      "axiom.runtime",
      "axiom.review",
    ],
    selector: { classes: ["architecture"] },
    tags: ["domain", "architecture"],
    facets: ["geometry", "surface", "physics", "runtime", "presentation", "provenance"],
    constraints: [
      set("meta.assetClass", "architecture"),
      set("naming.prefix", "SM_"),
      set("geometry.pivot.origin", "world_origin"),
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "trimesh"),
      set("physics.collision.layer", "static_world"),
      set("physics.rigidbody.dynamic", false),
      set("physics.rigidbody.mass", 0),
      set("runtime.navmesh.enabled", true),
      set("geometry.grid.module", 1),
      min("runtime.lod.count", 2),
      rec("lighting.baked", true),
      rec("runtime.streaming.enabled", true),
      append("review.gates", ["scale", "collision", "navigation", "lighting"]),
    ],
    tasks: [
      {
        id: "architecture-blockout",
        stage: "blockout",
        title: "Architecture blockout",
        details:
          "Lock floor plan, storey height, doorway widths, player scale and modular grid.",
        facets: ["geometry"],
      },
      {
        id: "facade-pass",
        stage: "model",
        title: "Facade pass",
        dependsOn: ["architecture-blockout"],
        details:
          "Build walls, windows, doors, trim and signage. Keep silhouettes readable from street level.",
        facets: ["geometry", "surface"],
      },
      {
        id: "architecture-interior",
        stage: "model",
        title: "Interior pass",
        dependsOn: ["architecture-blockout"],
        details:
          "Build rooms, stairs, corridors and portals. Verify sight lines and traversal.",
        facets: ["geometry"],
      },
      {
        id: "architecture-collision-nav",
        stage: "optimize",
        title: "Collision and navigation",
        dependsOn: ["architecture-blockout"],
        details:
          "Author collision, blocking volumes and navmesh. Check stairs, doors and ledges.",
        facets: ["physics", "runtime"],
      },
      {
        id: "architecture-lighting",
        stage: "surface",
        title: "Architecture lighting",
        dependsOn: ["facade-pass", "architecture-interior"],
        details:
          "Bake lighting, place probes and verify exterior/interior transitions.",
        facets: ["presentation"],
      },
    ],
  },
  {
    id: "architecture.building",
    layer: "archetype",
    name: "Building",
    summary:
      "An exterior/interior building with floors, facade features, roof, signage and traversable entrance.",
    extends: ["domain.architecture"],
    selector: {
      classes: ["architecture"],
      categories: ["building", "exterior", "facade", "landmark"],
    },
    tags: ["archetype", "building"],
    facets: ["geometry", "presentation", "runtime"],
    constraints: [
      set("architecture.context", "building"),
      append("surface.material.families", ["stone", "wood", "metal", "glass"]),
      min("architecture.building.floors", 1),
      recommend("architecture.building.entrance", "identify the main entrance module or socket"),
      min("architecture.building.doors", 1),
      min("architecture.building.windows", 1),
      set("architecture.roof.required", true),
      rec("architecture.signage.enabled", true),
      max("geometry.budget.triangles", 500000),
      append("review.gates", ["entrance", "roof"]),
    ],
    tasks: [
      {
        id: "building-roof",
        stage: "model",
        title: "Roof and silhouette",
        dependsOn: ["facade-pass"],
        details:
          "Author roof forms, gutters, chimneys and rooftop props. Check the skyline silhouette.",
        facets: ["geometry"],
      },
      {
        id: "building-signage",
        stage: "surface",
        title: "Signage and decals",
        dependsOn: ["facade-pass"],
        details:
          "Author signs, posters, decals and emissive elements with readable text at gameplay distance.",
        facets: ["surface"],
      },
      {
        id: "building-entrance-test",
        stage: "integrate",
        title: "Entrance traversal test",
        dependsOn: ["architecture-collision-nav"],
        details:
          "Walk every entrance, stair and doorway with the target character. Verify navmesh links.",
        facets: ["runtime", "physics"],
      },
    ],
  },
  {
    id: "architecture.modular_kit",
    layer: "archetype",
    name: "Architecture modular kit",
    summary:
      "Grid-locked walls, floors, stairs, doors and trim sharing a trim sheet and pivot convention.",
    extends: ["domain.architecture"],
    selector: {
      classes: ["architecture"],
      categories: ["modular_kit", "kit", "interior_kit"],
    },
    tags: ["archetype", "modular", "kit"],
    facets: ["geometry", "surface", "pipeline"],
    constraints: [
      set("architecture.context", "modular_kit"),
      append("surface.material.families", ["stone", "wood", "metal"]),
      oneOf("geometry.grid.module", [0.5, 1, 2, 4]),
      min("architecture.kit.modules", 12),
      recommend("architecture.kit.trimSheet", "name the shared trim sheet material"),
      set("architecture.kit.snapRule", "vertex_to_grid"),
      set("architecture.kit.pivotRule", "module_origin"),
      append("review.gates", ["snap", "trim-sheet"]),
    ],
    tasks: [
      {
        id: "architecture-kit-spec",
        stage: "brief",
        title: "Architecture kit specification",
        dependsOn: ["architecture-blockout"],
        details:
          "Define grid, storey height, module list, door/window sizes, trim budget and naming map.",
        facets: ["pipeline"],
      },
      {
        id: "architecture-trim-sheet",
        stage: "surface",
        title: "Architecture trim sheet",
        dependsOn: ["architecture-kit-spec"],
        details:
          "Author wall, floor, edge and trim materials on one atlas with consistent texel density.",
        facets: ["surface"],
      },
      {
        id: "architecture-assembly-test",
        stage: "integrate",
        title: "Assembly test",
        dependsOn: ["architecture-kit-spec"],
        details:
          "Build a two-storey test space from every module. Check snaps, gaps, z-fighting and pivot drift.",
        facets: ["geometry", "pipeline"],
      },
    ],
  },
  {
    id: "architecture.interior",
    layer: "archetype",
    name: "Interior space",
    summary:
      "Room-scale interior with portals, occlusion, dressing, baked light and navigation.",
    extends: ["domain.architecture"],
    selector: {
      classes: ["architecture"],
      categories: ["interior", "room", "dungeon", "indoor"],
    },
    tags: ["archetype", "interior"],
    facets: ["presentation", "runtime", "geometry"],
    constraints: [
      set("architecture.context", "interior"),
      append("surface.material.families", ["wood", "cloth", "metal", "glass"]),
      min("architecture.rooms.count", 1),
      set("runtime.occlusion.enabled", true),
      set("environment.portal.culling", true),
      set("lighting.baked", true),
      append("review.gates", ["occlusion", "navmesh"]),
    ],
    tasks: [
      {
        id: "interior-dressing",
        stage: "model",
        title: "Interior dressing",
        dependsOn: ["architecture-interior"],
        details:
          "Place furniture, set dressing, decals and story props without blocking traversal.",
        facets: ["geometry", "presentation"],
      },
      {
        id: "interior-bake",
        stage: "surface",
        title: "Interior light bake",
        dependsOn: ["interior-dressing"],
        details:
          "Bake lightmaps and reflection probes. Check exposure and contrast in every room.",
        facets: ["presentation"],
      },
    ],
  },
];
