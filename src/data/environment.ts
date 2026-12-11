import type { LatticeCell } from "../types.js";
import { append, max, min, oneOf, rec, recommend, set } from "./helpers.js";

export const environmentCells: readonly LatticeCell[] = [
  {
    id: "domain.environment",
    layer: "domain",
    name: "Environment domain",
    summary:
      "A place: exterior biome, interior, modular kit or terrain. Scale, collision, navigation and streaming matter as much as looks.",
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
    selector: { classes: ["environment"] },
    tags: ["domain", "environment"],
    facets: ["geometry", "surface", "physics", "runtime", "presentation", "provenance"],
    constraints: [
      set("meta.assetClass", "environment"),
      set("naming.prefix", "ENV_"),
      set("geometry.pivot.origin", "world_origin"),
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "trimesh"),
      set("physics.collision.layer", "static_world"),
      set("physics.rigidbody.dynamic", false),
      set("physics.rigidbody.mass", 0),
      min("runtime.lod.count", 2),
      min("surface.texelDensity", 64),
      rec("lighting.baked", true),
      rec("runtime.streaming.enabled", true),
      set("geometry.grid.module", 1),
      append("review.gates", ["scale", "collision", "navigation"]),
    ],
    tasks: [
      {
        id: "environment-blockout",
        stage: "blockout",
        title: "Environment blockout",
        details:
          "Lock playable scale, sight lines, traversal routes and modular grid before art passes.",
        facets: ["geometry"],
      },
      {
        id: "environment-kitbash",
        stage: "model",
        title: "Environment kitbash",
        dependsOn: ["environment-blockout"],
        details:
          "Assemble modules and unique hero pieces. Keep material families and texel density coherent.",
        facets: ["geometry", "surface"],
      },
      {
        id: "environment-collision",
        stage: "optimize",
        title: "Environment collision",
        dependsOn: ["environment-blockout"],
        details:
          "Author static collision, blocking volumes and traversable edges. Keep render and collision separate.",
        facets: ["physics"],
      },
      {
        id: "environment-lighting",
        stage: "surface",
        title: "Environment lighting",
        dependsOn: ["environment-kitbash"],
        details:
          "Bake or author lighting, reflection captures and exposure. Check day, night and interior states.",
        facets: ["presentation"],
      },
      {
        id: "environment-streaming",
        stage: "integrate",
        title: "Streaming and HLOD",
        dependsOn: ["environment-kitbash"],
        details:
          "Partition the environment, build HLOD/impostors and verify load/unload without visible pops.",
        facets: ["runtime"],
      },
    ],
  },
  {
    id: "environment.exterior",
    layer: "archetype",
    name: "Exterior environment",
    summary:
      "Outdoor biome or landscape with terrain, foliage, wind, sky and distance LODs.",
    extends: ["domain.environment"],
    selector: {
      classes: ["environment"],
      categories: ["exterior", "biome", "landscape", "outdoor"],
    },
    tags: ["archetype", "exterior", "biome"],
    facets: ["geometry", "surface", "runtime", "presentation"],
    constraints: [
      set("environment.context", "exterior"),
      append("surface.material.families", ["terrain", "stone", "foliage", "water"]),
      min("environment.terrain.splatLayers", 3),
      set("animation.wind.enabled", true),
      set("runtime.streaming.enabled", true),
      rec("environment.hlod.enabled", true),
      rec("environment.foliage.impostors", true),
      oneOf("environment.weather", ["clear", "rain", "snow", "fog", "storm", "custom"]),
      append("review.gates", ["horizon", "streaming"]),
    ],
    tasks: [
      {
        id: "biome-pass",
        stage: "surface",
        title: "Biome and material pass",
        dependsOn: ["environment-kitbash"],
        details:
          "Lay out terrain materials, rock cliffs, water and ground clutter. Keep the palette readable at gameplay distance.",
        facets: ["surface"],
      },
      {
        id: "foliage-pass",
        stage: "model",
        title: "Foliage and wind pass",
        dependsOn: ["environment-kitbash"],
        details:
          "Scatter foliage, author wind and build impostor LODs. Verify density and overdraw.",
        facets: ["geometry", "motion"],
      },
    ],
  },
  {
    id: "environment.interior",
    layer: "archetype",
    name: "Interior environment",
    summary:
      "Indoor space with rooms, portals, occlusion, baked lighting and navigation.",
    extends: ["domain.environment"],
    selector: {
      classes: ["environment"],
      categories: ["interior", "room", "dungeon", "indoor"],
    },
    tags: ["archetype", "interior"],
    facets: ["geometry", "runtime", "presentation", "physics"],
    constraints: [
      set("environment.context", "interior"),
      append("surface.material.families", ["stone", "wood", "cloth", "metal"]),
      set("runtime.navmesh.enabled", true),
      set("lighting.baked", true),
      rec("runtime.occlusion.enabled", true),
      min("environment.rooms.count", 1),
      set("environment.portal.culling", true),
      append("review.gates", ["lighting", "navmesh", "occlusion"]),
    ],
    tasks: [
      {
        id: "room-kit",
        stage: "model",
        title: "Room kit",
        dependsOn: ["environment-kitbash"],
        details:
          "Build walls, floors, ceilings, trim and hero inserts. Keep portals and doorways on grid.",
        facets: ["geometry"],
      },
      {
        id: "lighting-bake",
        stage: "surface",
        title: "Interior lighting bake",
        dependsOn: ["room-kit"],
        details:
          "Author light setup, bake lightmaps, place reflection probes and check exposure in every room.",
        facets: ["presentation"],
      },
      {
        id: "navmesh-pass",
        stage: "integrate",
        title: "Navmesh pass",
        dependsOn: ["room-kit", "environment-collision"],
        details:
          "Generate navmesh, mark doors and ledges, and verify agents can traverse every intended route.",
        facets: ["runtime", "physics"],
      },
    ],
  },
  {
    id: "environment.modular_kit",
    layer: "archetype",
    name: "Modular environment kit",
    summary:
      "A snap-to-grid family of walls, floors, props and trim with shared materials and a trim sheet.",
    extends: ["domain.environment"],
    selector: {
      classes: ["environment"],
      categories: ["modular_kit", "kit", "modular"],
    },
    tags: ["archetype", "modular", "kit"],
    facets: ["geometry", "surface", "pipeline", "runtime"],
    constraints: [
      set("environment.context", "modular_kit"),
      append("surface.material.families", ["stone", "wood", "metal"]),
      oneOf("geometry.grid.module", [0.5, 1, 2, 4]),
      min("environment.kit.modules", 8),
      recommend("environment.kit.trimSheet", "name the shared trim sheet material"),
      set("environment.kit.snapRule", "vertex_to_grid"),
      set("environment.kit.pivotRule", "module_origin"),
      append("review.gates", ["snap", "trim-sheet"]),
    ],
    tasks: [
      {
        id: "kit-spec",
        stage: "brief",
        title: "Modular kit specification",
        dependsOn: ["environment-blockout"],
        details:
          "Define grid, module list, doorway/window sizes, trim sheet budget and naming map.",
        facets: ["pipeline", "geometry"],
      },
      {
        id: "trim-sheet",
        stage: "surface",
        title: "Trim sheet",
        dependsOn: ["kit-spec"],
        details:
          "Author one trim sheet covering walls, floors, edges and props. Keep texel density consistent.",
        facets: ["surface"],
      },
      {
        id: "snap-test",
        stage: "integrate",
        title: "Snap and assembly test",
        dependsOn: ["kit-spec"],
        details:
          "Assemble a test room from every module. Check gaps, z-fighting, pivot drift and material seams.",
        facets: ["geometry", "pipeline"],
      },
    ],
  },
  {
    id: "environment.terrain",
    layer: "archetype",
    name: "Terrain environment",
    summary:
      "Heightfield or mesh terrain with layered materials, erosion, collision and streaming.",
    extends: ["domain.environment"],
    selector: {
      classes: ["environment"],
      categories: ["terrain", "landscape"],
    },
    tags: ["archetype", "terrain"],
    facets: ["geometry", "surface", "physics", "runtime"],
    constraints: [
      set("environment.context", "terrain"),
      append("surface.material.families", ["terrain", "stone", "foliage"]),
      min("environment.terrain.splatLayers", 4),
      max("geometry.grid.resolution", 4033),
      set("physics.collision.shape", "trimesh"),
      set("runtime.navmesh.enabled", true),
      set("runtime.streaming.enabled", true),
      append("review.gates", ["erosion", "seams"]),
    ],
    tasks: [
      {
        id: "terrain-layers",
        stage: "surface",
        title: "Terrain layer authoring",
        dependsOn: ["environment-kitbash"],
        details:
          "Author splat layers, slope rules, cliff and sediment blending. Check tiling at multiple distances.",
        facets: ["surface"],
      },
      {
        id: "erosion-pass",
        stage: "model",
        title: "Erosion and detail pass",
        dependsOn: ["environment-blockout"],
        details:
          "Apply erosion, rock scatter and microdetail. Keep heightfield and collision in sync.",
        facets: ["geometry"],
      },
    ],
  },
];
