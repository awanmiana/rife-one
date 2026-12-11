import type { LatticeCell } from "../types.js";
import { append, max, min, oneOf, rec, set } from "./helpers.js";

export const vfxCells: readonly LatticeCell[] = [
  {
    id: "domain.vfx",
    layer: "domain",
    name: "VFX domain",
    summary:
      "Real-time effects: particles, trails, impacts and ambient motion. Timing and overdraw are the core budgets.",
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
    selector: { classes: ["vfx"] },
    tags: ["domain", "vfx", "effects"],
    facets: ["geometry", "surface", "motion", "runtime", "presentation", "provenance"],
    constraints: [
      set("meta.assetClass", "vfx"),
      set("naming.prefix", "VFX_"),
      set("rig.required", false),
      set("animation.required", true),
      set("animation.set", ["loop", "burst", "trail"]),
      set("animation.events", ["spawn", "impact", "dissipate"]),
      set("physics.collision.enabled", false),
      min("runtime.lod.count", 1),
      append("review.gates", ["timing", "overdraw"]),
    ],
    tasks: [
      {
        id: "vfx-blockout",
        stage: "blockout",
        title: "VFX blockout",
        details:
          "Lock timing, scale, colour script and emitter placement before polish.",
        facets: ["motion"],
      },
      {
        id: "vfx-sim",
        stage: "model",
        title: "VFX simulation and materials",
        dependsOn: ["vfx-blockout"],
        details:
          "Author particle simulation, flipbooks, meshes and additive/alpha materials.",
        facets: ["geometry", "surface"],
      },
      {
        id: "vfx-optimize",
        stage: "optimize",
        title: "VFX overdraw and pooling",
        dependsOn: ["vfx-sim"],
        details:
          "Measure overdraw, particle counts and fill rate. Configure pooling and LOD/culling.",
        facets: ["runtime"],
      },
    ],
  },
  {
    id: "vfx.particle",
    layer: "archetype",
    name: "Particle effect",
    summary:
      "Emitter-driven effect with a declared simulation model, particle budget and blend mode.",
    extends: ["domain.vfx"],
    selector: {
      classes: ["vfx"],
      categories: ["particle", "impact", "trail", "ambient"],
    },
    tags: ["archetype", "particle"],
    facets: ["motion", "runtime", "surface"],
    constraints: [
      set("vfx.context", "particle"),
      oneOf("vfx.simulation", ["gpu_particles", "cpu_particles", "mesh_flipbook", "hybrid"]),
      oneOf("vfx.blendMode", ["additive", "alpha", "premultiplied", "distortion"]),
      max("vfx.maxParticles", 2000),
      min("vfx.duration", 0.1),
      rec("vfx.pooling.enabled", true),
      max("vfx.overdraw", 8),
      append("review.gates", ["particle-budget"]),
    ],
    tasks: [
      {
        id: "particle-timing",
        stage: "animate",
        title: "Particle timing pass",
        dependsOn: ["vfx-sim"],
        details:
          "Tune spawn, lifetime, velocity, colour over life and dissipation against gameplay timing.",
        facets: ["motion"],
      },
      {
        id: "particle-budget-check",
        stage: "optimize",
        title: "Particle budget check",
        dependsOn: ["vfx-optimize"],
        details:
          "Verify particle count, overdraw and material instructions on the lowest target device.",
        facets: ["runtime"],
      },
    ],
  },
];
