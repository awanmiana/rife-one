import type { LatticeCell } from "../types.js";
import { append, def, max, min, oneOf, range, rec, set } from "./helpers.js";

export const characterCells: readonly LatticeCell[] = [
  {
    id: "domain.character",
    layer: "domain",
    name: "Character domain",
    summary:
      "A deformable, animated, physically represented being. Characters are rigged by default and carry a locomotion set.",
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
    selector: { classes: ["character"] },
    tags: ["domain", "character"],
    facets: ["geometry", "surface", "rig", "motion", "physics", "runtime", "provenance"],
    constraints: [
      set("meta.assetClass", "character"),
      set("naming.prefix", "SK_"),
      set("geometry.pivot.origin", "between_feet"),
      set("geometry.silhouette.readable", true),
      set("geometry.topology.watertight", true),
      set("geometry.topology.manifold", true),
      set("rig.required", true),
      set("rig.deformable", true),
      set("rig.type", "skeletal"),
      set("animation.required", true),
      set("animation.set", ["idle", "walk", "run"]),
      set("animation.events", ["footstep", "hit", "death"]),
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "capsule"),
      set("physics.collision.layer", "character"),
      set("physics.rigidbody.mass", 70),
      set("surface.skin.shader", "subsurface_pbr"),
      min("rig.skeleton.bones", 20),
      append("review.gates", ["rig", "animation"]),
    ],
    tasks: [
      {
        id: "character-blockout",
        stage: "blockout",
        title: "Character blockout",
        details:
          "Lock silhouette, proportions, head-unit count and a grey-box scale reference before detail work.",
        facets: ["geometry"],
      },
      {
        id: "character-sculpt",
        stage: "model",
        title: "High-poly sculpt",
        dependsOn: ["character-blockout"],
        details:
          "Sculpt primary, secondary and tertiary forms. Keep the anatomy readable at the target camera distance.",
        facets: ["geometry"],
      },
      {
        id: "character-game-mesh",
        stage: "model",
        title: "Game mesh and UVs",
        dependsOn: ["character-sculpt", "retopology"],
        details:
          "Retopologise for deformation, keep edge flow around joints and the face, then unwrap and pack.",
        facets: ["geometry"],
      },
      {
        id: "character-skin",
        stage: "rig",
        title: "Skin the character",
        dependsOn: ["rig-build", "character-game-mesh"],
        details:
          "Bind the mesh, paint weights for extreme poses and verify shoulders, hips, knees, elbows and fingers.",
        facets: ["rig"],
      },
      {
        id: "character-locomotion",
        stage: "animate",
        title: "Locomotion set",
        dependsOn: ["animation-pass"],
        details:
          "Author idle, walk and run with matched root speed, loop points and footstep events.",
        facets: ["motion"],
      },
    ],
  },
  {
    id: "character.humanoid",
    layer: "archetype",
    name: "Humanoid character",
    summary:
      "A bipedal character with a humanoid skeleton, face rig, hands, wardrobe layers and a retargetable locomotion set.",
    extends: ["domain.character"],
    selector: {
      classes: ["character"],
      categories: ["humanoid", "humanoid.*", "npc*"],
    },
    tags: ["archetype", "humanoid", "biped"],
    facets: ["rig", "motion", "surface", "geometry"],
    constraints: [
      set("rig.skeleton.type", "humanoid"),
      append("surface.material.families", ["skin", "hair", "eyes", "cloth"]),
      oneOf("rig.skeleton.profile", ["ue5", "mixamo", "rigify", "custom"]),
      set("rig.face.required", true),
      min("rig.face.blendshapes", 20),
      min("rig.skeleton.fingersPerHand", 5),
      min("rig.skeleton.spineBones", 3),
      max("rig.skeleton.maxInfluences", 4),
      range("geometry.proportions.headUnits", 4, 9),
      min("geometry.wardrobe.layers", 1),
      set("surface.eyes.shader", "standard_pbr"),
      rec("surface.hair.strandCards", true),
      append("animation.set", [
        "jump",
        "turn_left",
        "turn_right",
        "hit",
        "death",
        "emote",
      ]),
      set("animation.retarget.humanoid", true),
      append("review.gates", ["face", "retarget"]),
    ],
    tasks: [
      {
        id: "humanoid-proportions",
        stage: "blockout",
        title: "Humanoid proportion pass",
        dependsOn: ["character-blockout"],
        details:
          "Check head units, shoulder-to-hip ratio, hand size and foot contact. Compare against the style profile.",
        facets: ["geometry"],
      },
      {
        id: "face-rig",
        stage: "rig",
        title: "Face rig and blendshapes",
        dependsOn: ["rig-build"],
        details:
          "Build the facial rig, ARKit-style blendshapes and jaw/eye controls. Verify neutral and extreme expressions.",
        facets: ["rig"],
      },
      {
        id: "wardrobe",
        stage: "model",
        title: "Wardrobe and layering",
        dependsOn: ["character-game-mesh"],
        details:
          "Author clothing layers, resolve intersections, skin each layer and plan modular swaps.",
        facets: ["geometry", "surface"],
      },
      {
        id: "retarget-check",
        stage: "animate",
        title: "Retarget check",
        dependsOn: ["animation-pass"],
        details:
          "Retarget the locomotion set onto the humanoid profile, check foot sliding and preserve animation events.",
        facets: ["motion", "rig"],
      },
      {
        id: "locomotion-set",
        stage: "animate",
        title: "Locomotion and combat set",
        dependsOn: ["retarget-check"],
        details:
          "Finish jump, turns, hit reactions, death and emote clips with transitions.",
        facets: ["motion"],
      },
    ],
  },
  {
    id: "character.mechanical",
    layer: "archetype",
    name: "Mechanical character",
    summary:
      "Robot, android or hard-surface character with mechanical joints, panel lines and a non-facial rig by default.",
    extends: ["domain.character"],
    selector: {
      classes: ["character"],
      categories: ["mechanical", "robot", "android", "mech*"],
    },
    tags: ["archetype", "mechanical", "hard-surface"],
    facets: ["geometry", "rig", "motion", "physics"],
    constraints: [
      set("rig.type", "mechanical"),
      append("surface.material.families", ["metal", "glass", "emissive"]),
      def("rig.face.required", false),
      set("geometry.topology.hardSurface", true),
      min("surface.material.slots", 2),
      append("animation.set", ["turn", "attack", "deploy"]),
      set("physics.collision.shape", "convex_hull"),
      set("physics.rigidbody.mass", 220),
      append("review.gates", ["hard-surface", "joints"]),
    ],
    tasks: [
      {
        id: "mech-joints",
        stage: "rig",
        title: "Mechanical joint pass",
        dependsOn: ["rig-build"],
        details:
          "Define hinge, ball and piston joints. Check travel limits and interpenetration through the full range.",
        facets: ["rig"],
      },
      {
        id: "panel-lines",
        stage: "model",
        title: "Panel lines and hard-surface detail",
        dependsOn: ["character-game-mesh"],
        details:
          "Cut panel lines, bevels and greebles. Keep weighted normals and avoid tiny triangles.",
        facets: ["geometry"],
      },
    ],
  },
];
