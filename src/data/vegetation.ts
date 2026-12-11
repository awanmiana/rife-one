import type { LatticeCell } from "../types.js";
import { append, min, rec, set } from "./helpers.js";

export const vegetationCells: readonly LatticeCell[] = [
  {
    id: "domain.vegetation",
    layer: "domain",
    name: "Vegetation domain",
    summary:
      "Foliage and plants. Usually unrigged, wind-animated and LOD-heavy, with impostors at distance.",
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
    selector: { classes: ["vegetation"] },
    tags: ["domain", "vegetation", "foliage"],
    facets: ["geometry", "surface", "motion", "runtime", "presentation", "provenance"],
    constraints: [
      set("meta.assetClass", "vegetation"),
      set("naming.prefix", "SM_"),
      set("geometry.pivot.origin", "base_center"),
      set("rig.required", false),
      set("animation.required", false),
      set("animation.wind.enabled", true),
      set("physics.collision.enabled", false),
      min("runtime.lod.count", 3),
      min("surface.texelDensity", 64),
      rec("runtime.lod.impostor", true),
      append("review.gates", ["wind", "lod", "overdraw"]),
    ],
    tasks: [
      {
        id: "vegetation-blockout",
        stage: "blockout",
        title: "Vegetation blockout",
        details:
          "Lock silhouette, height, canopy width and reference scale before leaves.",
        facets: ["geometry"],
      },
      {
        id: "vegetation-foliage",
        stage: "model",
        title: "Foliage cards and clusters",
        dependsOn: ["vegetation-blockout"],
        details:
          "Author leaf clusters, cards or mesh leaves. Keep overdraw and alpha complexity under control.",
        facets: ["geometry", "surface"],
      },
      {
        id: "vegetation-wind",
        stage: "animate",
        title: "Wind setup",
        dependsOn: ["vegetation-foliage"],
        details:
          "Paint wind weights, author pivot motion and test gentle, medium and storm settings.",
        facets: ["motion"],
      },
      {
        id: "vegetation-impostor",
        stage: "optimize",
        title: "Impostor LOD",
        dependsOn: ["vegetation-foliage"],
        details:
          "Render impostor atlas, configure cross-fade and check colour match against LOD0.",
        facets: ["runtime"],
      },
      {
        id: "vegetation-integrate",
        stage: "integrate",
        title: "Vegetation integration",
        dependsOn: ["vegetation-impostor", "vegetation-wind"],
        details:
          "Export with wind data, register in the foliage system and verify density and culling.",
        facets: ["pipeline"],
      },
    ],
  },
  {
    id: "vegetation.tree",
    layer: "archetype",
    name: "Tree",
    summary:
      "Trunk, branches, canopy, wind, seasonal variants, impostor LOD and collision.",
    extends: ["domain.vegetation"],
    selector: {
      classes: ["vegetation"],
      categories: ["tree", "conifer", "broadleaf"],
    },
    tags: ["archetype", "tree"],
    facets: ["geometry", "motion", "physics", "runtime"],
    constraints: [
      set("vegetation.context", "tree"),
      append("surface.material.families", ["bark", "foliage"]),
      set("vegetation.trunk", true),
      set("vegetation.branches", true),
      set("vegetation.canopy", true),
      min("vegetation.seasons", 2),
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "capsule"),
      set("physics.collision.layer", "static_world"),
      set("physics.rigidbody.dynamic", false),
      set("physics.rigidbody.mass", 0),
      min("runtime.lod.count", 4),
      append("review.gates", ["collision", "impostor-match"]),
    ],
    tasks: [
      {
        id: "tree-trunk",
        stage: "model",
        title: "Trunk and branch structure",
        dependsOn: ["vegetation-blockout"],
        details:
          "Model trunk taper, branch hierarchy and bark detail. Keep a clean pivot at the base.",
        facets: ["geometry"],
      },
      {
        id: "tree-collision",
        stage: "optimize",
        title: "Tree collision",
        dependsOn: ["tree-trunk"],
        details:
          "Author a simple capsule or cylinder proxy around the trunk. Canopy collision is optional.",
        facets: ["physics"],
      },
    ],
  },
  {
    id: "vegetation.shrub",
    layer: "archetype",
    name: "Shrub",
    summary:
      "Low bush with clustered foliage, wind, variants and no collision by default.",
    extends: ["domain.vegetation"],
    selector: {
      classes: ["vegetation"],
      categories: ["shrub", "bush"],
    },
    tags: ["archetype", "shrub"],
    facets: ["geometry", "motion", "runtime"],
    constraints: [
      set("vegetation.context", "shrub"),
      append("surface.material.families", ["foliage"]),
      min("vegetation.variants", 2),
      min("runtime.lod.count", 3),
      set("physics.collision.enabled", false),
      append("review.gates", ["variant-family"]),
    ],
    tasks: [
      {
        id: "shrub-variants",
        stage: "model",
        title: "Shrub variant family",
        dependsOn: ["vegetation-foliage"],
        details:
          "Author at least two silhouette variants sharing materials and wind weights.",
        facets: ["geometry"],
      },
    ],
  },
  {
    id: "vegetation.grass",
    layer: "archetype",
    name: "Grass and groundcover",
    summary:
      "Dense cards or mesh blades built for instancing, with wind and aggressive LODs.",
    extends: ["domain.vegetation"],
    selector: {
      classes: ["vegetation"],
      categories: ["grass", "groundcover"],
    },
    tags: ["archetype", "grass", "groundcover"],
    facets: ["geometry", "surface", "motion", "runtime"],
    constraints: [
      set("vegetation.context", "grass"),
      append("surface.material.families", ["foliage"]),
      min("vegetation.variants", 3),
      min("runtime.lod.count", 2),
      set("runtime.instancing.required", true),
      set("surface.material.doubleSided", true),
      set("surface.material.alphaTest", true),
      append("review.gates", ["overdraw", "instancing"]),
    ],
    tasks: [
      {
        id: "grass-clumps",
        stage: "model",
        title: "Grass clumps",
        dependsOn: ["vegetation-foliage"],
        details:
          "Author clump cards with alpha-tested masks. Keep pivot at the base and normals bent upward.",
        facets: ["geometry"],
      },
      {
        id: "grass-overdraw",
        stage: "optimize",
        title: "Overdraw check",
        dependsOn: ["grass-clumps"],
        details:
          "Profile a dense patch at target resolution. Reduce card count and alpha complexity until within budget.",
        facets: ["runtime"],
      },
    ],
  },
];
