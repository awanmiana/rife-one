import type { LatticeCell } from "../types.js";
import { append, max, min, oneOf, rec, set } from "./helpers.js";

export const propCells: readonly LatticeCell[] = [
  {
    id: "domain.prop",
    layer: "domain",
    name: "Prop domain",
    summary:
      "A single object: weapon, tool, furniture, pickup or set dressing. Not rigged or animated unless a deeper cell says so.",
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
    selector: { classes: ["prop"] },
    tags: ["domain", "prop"],
    facets: ["geometry", "surface", "runtime", "physics", "presentation", "provenance"],
    constraints: [
      set("meta.assetClass", "prop"),
      set("naming.prefix", "SM_"),
      set("geometry.pivot.origin", "interaction_anchor"),
      set("rig.required", false),
      set("animation.required", false),
      set("physics.collision.enabled", false),
      min("runtime.lod.count", 2),
      max("geometry.budget.triangles", 150000),
      append("review.gates", ["silhouette", "pivot", "collision"]),
    ],
    tasks: [
      {
        id: "prop-blockout",
        stage: "blockout",
        title: "Prop blockout",
        details:
          "Lock silhouette, real-world scale, grip/interaction points and the pivot before detailing.",
        facets: ["geometry"],
      },
      {
        id: "prop-model",
        stage: "model",
        title: "Prop model",
        dependsOn: ["prop-blockout", "retopology"],
        details:
          "Build the final mesh with weighted normals where appropriate. Keep the silhouette clean from gameplay distance.",
        facets: ["geometry"],
      },
      {
        id: "prop-uv",
        stage: "model",
        title: "Prop UV and texture set",
        dependsOn: ["prop-model", "uv-unwrap"],
        details:
          "Unwrap for texel density, pack, bake and author the material set.",
        facets: ["geometry", "surface"],
      },
      {
        id: "prop-lod",
        stage: "optimize",
        title: "Prop LOD and collision",
        dependsOn: ["prop-model"],
        details:
          "Generate LODs and simple collision. Keep the pivot and sockets identical across LODs.",
        facets: ["runtime", "physics"],
      },
      {
        id: "prop-integrate",
        stage: "integrate",
        title: "Prop integration",
        dependsOn: ["prop-uv", "prop-lod"],
        details:
          "Export, name, register sockets and verify placement in the target scene.",
        facets: ["pipeline"],
      },
    ],
  },
  {
    id: "prop.gameplay",
    layer: "archetype",
    name: "Gameplay prop",
    summary:
      "Interactive prop with collision, sockets and variants. It must behave, not only look good.",
    extends: ["domain.prop"],
    selector: {
      classes: ["prop"],
      categories: ["gameplay", "pickup", "tool", "interactive"],
    },
    tags: ["archetype", "gameplay", "interactive"],
    facets: ["physics", "runtime", "pipeline"],
    constraints: [
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "convex_hull"),
      set("physics.collision.layer", "prop"),
      set("physics.rigidbody.mass", 2),
      append("surface.material.families", ["metal"]),
      set("sockets.required", ["interaction"]),
      set("metadata.interaction", true),
      min("prop.variants", 1),
      rec("physics.collision.convex", true),
      append("review.gates", ["interaction", "sockets"]),
    ],
    tasks: [
      {
        id: "socket-pass",
        stage: "integrate",
        title: "Socket and interaction pass",
        dependsOn: ["prop-integrate"],
        details:
          "Name and place interaction, attachment and effect sockets. Test pickup, drop and use.",
        facets: ["pipeline", "physics"],
      },
    ],
  },
  {
    id: "prop.weapon",
    layer: "archetype",
    name: "Weapon prop",
    summary:
      "A held weapon with grip/muzzle/ammo sockets, a mechanical rig and equip/fire/reload clips.",
    extends: ["prop.gameplay"],
    selector: {
      classes: ["prop"],
      categories: ["weapon", "gun", "sword", "blade", "tool.weapon"],
    },
    tags: ["archetype", "weapon"],
    priority: 10,
    facets: ["rig", "motion", "surface", "physics"],
    constraints: [
      set("rig.required", true),
      set("rig.type", "mechanical"),
      append("surface.material.families", ["glass", "emissive"]),
      set("animation.required", true),
      set("animation.set", ["equip", "fire", "reload"]),
      set("animation.events", ["muzzle_flash", "shell_eject", "mag_in", "mag_out"]),
      append("sockets.required", ["grip", "muzzle", "ammo"]),
      set("physics.rigidbody.mass", 4),
      set("surface.emissive.enabled", true),
      min("surface.material.slots", 2),
      append("review.gates", ["weapon-handling", "muzzle"]),
    ],
    tasks: [
      {
        id: "weapon-rig",
        stage: "rig",
        title: "Weapon mechanical rig",
        dependsOn: ["rig-build"],
        details:
          "Rig bolt, trigger, magazine, slide and moving parts. Keep travel ranges and socket alignment exact.",
        facets: ["rig"],
      },
      {
        id: "muzzle-fx",
        stage: "integrate",
        title: "Muzzle and shell sockets",
        dependsOn: ["socket-pass"],
        details:
          "Align muzzle flash, shell ejection and magazine sockets. Verify effects at all fire rates.",
        facets: ["pipeline"],
      },
      {
        id: "weapon-anim",
        stage: "animate",
        title: "Equip, fire and reload",
        dependsOn: ["weapon-rig"],
        details:
          "Author the weapon clips with events at the exact frames used by gameplay.",
        facets: ["motion"],
      },
    ],
  },
  {
    id: "prop.hero",
    layer: "archetype",
    name: "Hero prop",
    summary:
      "A close-up prop that carries story weight: higher texel density, more materials and a presentation set.",
    extends: ["domain.prop"],
    selector: {
      classes: ["prop"],
      categories: ["hero", "artifact", "collectible"],
    },
    tags: ["archetype", "hero", "close-up"],
    facets: ["surface", "presentation", "runtime"],
    constraints: [
      min("surface.texelDensity", 512),
      append("surface.material.families", ["metal", "wood", "leather"]),
      min("surface.material.slots", 3),
      min("runtime.lod.count", 4),
      set("presentation.turntable", true),
      set("presentation.materialPreview", true),
      append("review.gates", ["close-up", "presentation"]),
    ],
    tasks: [
      {
        id: "hero-detail",
        stage: "surface",
        title: "Hero prop detail",
        dependsOn: ["prop-uv"],
        details:
          "Add micro-detail, edge wear, decals and a second material pass. Inspect at thumbnail and macro distance.",
        facets: ["surface"],
      },
      {
        id: "hero-presentation",
        stage: "review",
        title: "Hero presentation",
        dependsOn: ["hero-detail"],
        details:
          "Render turntable, material flats and a beauty shot with neutral lighting.",
        facets: ["presentation"],
      },
    ],
  },
  {
    id: "prop.furniture",
    layer: "archetype",
    name: "Furniture prop",
    summary:
      "Modular set-dressing furniture with a floor pivot, box collision and variant family.",
    extends: ["domain.prop"],
    selector: {
      classes: ["prop"],
      categories: ["furniture", "set_dressing", "modular_prop"],
    },
    tags: ["archetype", "furniture", "modular"],
    facets: ["geometry", "physics", "presentation"],
    constraints: [
      set("geometry.pivot.origin", "floor_center"),
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "box"),
      set("physics.collision.layer", "static_world"),
      set("physics.rigidbody.dynamic", false),
      set("physics.rigidbody.mass", 30),
      append("surface.material.families", ["wood", "cloth", "metal"]),
      oneOf("geometry.grid.module", [0.25, 0.5, 1]),
      min("prop.variants", 3),
      append("review.gates", ["modular-fit"]),
    ],
    tasks: [
      {
        id: "furniture-variants",
        stage: "model",
        title: "Furniture variant family",
        dependsOn: ["prop-model"],
        details:
          "Author the base mesh plus at least three variants sharing materials and sockets.",
        facets: ["geometry"],
      },
    ],
  },
];
