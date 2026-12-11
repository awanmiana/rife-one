import type { LatticeCell } from "../types.js";
import { append, min, oneOf, rec, set } from "./helpers.js";

export const creatureCells: readonly LatticeCell[] = [
  {
    id: "domain.creature",
    layer: "domain",
    name: "Creature domain",
    summary:
      "A non-human organic or fantastic being. Always rigged and animated, usually with non-human gait and attack clips.",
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
    selector: { classes: ["creature"] },
    tags: ["domain", "creature"],
    facets: ["geometry", "surface", "rig", "motion", "physics", "runtime", "provenance"],
    constraints: [
      set("meta.assetClass", "creature"),
      set("naming.prefix", "SK_"),
      set("geometry.pivot.origin", "ground_contact"),
      set("geometry.topology.watertight", true),
      set("geometry.topology.manifold", true),
      set("rig.required", true),
      set("rig.deformable", true),
      set("rig.type", "skeletal"),
      set("animation.required", true),
      set("animation.set", ["idle", "walk", "run", "attack", "death"]),
      set("animation.events", ["footstep", "attack", "hit", "death"]),
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "capsule"),
      set("physics.collision.layer", "creature"),
      set("physics.rigidbody.mass", 120),
      min("rig.skeleton.bones", 25),
      append("review.gates", ["rig", "animation", "gait"]),
    ],
    tasks: [
      {
        id: "creature-blockout",
        stage: "blockout",
        title: "Creature blockout",
        details:
          "Lock body plan, limb proportions, centre of mass and scale against a human reference.",
        facets: ["geometry"],
      },
      {
        id: "creature-sculpt",
        stage: "model",
        title: "Creature sculpt",
        dependsOn: ["creature-blockout"],
        details:
          "Sculpt anatomy and secondary forms. Keep joints and deformation zones clean.",
        facets: ["geometry"],
      },
      {
        id: "creature-game-mesh",
        stage: "model",
        title: "Creature game mesh",
        dependsOn: ["creature-sculpt", "retopology"],
        details:
          "Retopologise for the gait, unwrap and pack. Face and mouth need extra loops if they deform.",
        facets: ["geometry"],
      },
      {
        id: "creature-skin",
        stage: "rig",
        title: "Skin the creature",
        dependsOn: ["rig-build", "creature-game-mesh"],
        details:
          "Bind the rig and test extreme poses for every limb, tail, wing and jaw.",
        facets: ["rig"],
      },
      {
        id: "creature-anim",
        stage: "animate",
        title: "Creature animation set",
        dependsOn: ["animation-pass"],
        details:
          "Author idle, locomotion, attack and death. Match foot contacts and root speed.",
        facets: ["motion"],
      },
    ],
  },
  {
    id: "creature.quadruped",
    layer: "archetype",
    name: "Quadruped creature",
    summary:
      "Four-legged animal or beast with a quadruped skeleton, tail chain and gait set.",
    extends: ["domain.creature"],
    selector: {
      classes: ["creature"],
      categories: ["quadruped", "animal", "beast*"],
    },
    tags: ["archetype", "quadruped"],
    facets: ["rig", "motion", "geometry"],
    constraints: [
      set("rig.skeleton.type", "quadruped"),
      append("surface.material.families", ["fur", "skin", "eyes", "claws"]),
      min("rig.skeleton.bones", 45),
      min("rig.face.blendshapes", 10),
      rec("rig.tail.required", true),
      append("animation.set", ["trot", "canter", "eat", "sleep"]),
      set("physics.collision.shape", "capsule"),
      append("review.gates", ["paw-contact", "gait"]),
    ],
    tasks: [
      {
        id: "quadruped-gait",
        stage: "animate",
        title: "Quadruped gait set",
        dependsOn: ["creature-anim"],
        details:
          "Author walk, trot and canter with correct footfall order and no foot sliding.",
        facets: ["motion"],
      },
      {
        id: "paw-contact",
        stage: "animate",
        title: "Paw contact pass",
        dependsOn: ["creature-skin"],
        details:
          "Check contact locks, pad deformation and ground penetration on uneven terrain.",
        facets: ["motion", "rig"],
      },
    ],
  },
  {
    id: "creature.avian",
    layer: "archetype",
    name: "Avian creature",
    summary:
      "Bird or winged creature with wing rig, flight clips and perching behaviour.",
    extends: ["domain.creature"],
    selector: {
      classes: ["creature"],
      categories: ["avian", "bird", "winged"],
    },
    tags: ["archetype", "avian", "wings"],
    facets: ["rig", "motion", "geometry"],
    constraints: [
      set("rig.skeleton.type", "avian"),
      append("surface.material.families", ["feathers", "skin", "eyes", "beak"]),
      min("rig.skeleton.bones", 30),
      rec("rig.wings.required", true),
      append("animation.set", ["flap", "glide", "perch", "takeoff", "land"]),
      set("physics.collision.shape", "sphere"),
      set("physics.rigidbody.mass", 5),
      append("review.gates", ["wing-deformation", "flight"]),
    ],
    tasks: [
      {
        id: "wing-rig",
        stage: "rig",
        title: "Wing rig",
        dependsOn: ["rig-build"],
        details:
          "Build the wing chain, feather controls and folding pose. Test full extension and tuck.",
        facets: ["rig"],
      },
      {
        id: "flight-set",
        stage: "animate",
        title: "Flight and perch set",
        dependsOn: ["creature-anim"],
        details:
          "Author flap, glide, takeoff, landing and perch. Keep root motion compatible with flight controllers.",
        facets: ["motion"],
      },
    ],
  },
  {
    id: "creature.aquatic",
    layer: "archetype",
    name: "Aquatic creature",
    summary:
      "Fish, marine mammal or aquatic beast with fin/spine rig and swim cycles.",
    extends: ["domain.creature"],
    selector: {
      classes: ["creature"],
      categories: ["aquatic", "fish", "marine"],
    },
    tags: ["archetype", "aquatic"],
    facets: ["rig", "motion", "geometry"],
    constraints: [
      set("rig.skeleton.type", "aquatic"),
      append("surface.material.families", ["scales", "skin", "eyes"]),
      min("rig.skeleton.bones", 25),
      rec("rig.fins.required", true),
      append("animation.set", ["swim", "turn", "dash", "idle_float"]),
      set("geometry.pivot.origin", "center_of_mass"),
      set("physics.collision.shape", "capsule"),
      set("physics.rigidbody.mass", 40),
      append("review.gates", ["fin-deformation", "swim"]),
    ],
    tasks: [
      {
        id: "fin-rig",
        stage: "rig",
        title: "Fin and spine rig",
        dependsOn: ["rig-build"],
        details:
          "Build the spine wave chain and fin controls. Check smooth deformation at full bend.",
        facets: ["rig"],
      },
      {
        id: "swim-set",
        stage: "animate",
        title: "Swim set",
        dependsOn: ["creature-anim"],
        details:
          "Author swim, turn, dash and float. Match tail phase to speed.",
        facets: ["motion"],
      },
    ],
  },
  {
    id: "creature.fantasy",
    layer: "archetype",
    name: "Fantasy creature",
    summary:
      "Dragon, monster or hybrid beast with custom skeleton, secondary motion and combat clips.",
    extends: ["domain.creature"],
    selector: {
      classes: ["creature"],
      categories: ["fantasy", "dragon", "monster*"],
    },
    tags: ["archetype", "fantasy", "monster"],
    facets: ["rig", "motion", "geometry", "surface"],
    constraints: [
      set("rig.skeleton.type", "custom"),
      append("surface.material.families", ["scales", "horns", "eyes"]),
      min("rig.skeleton.bones", 60),
      min("rig.face.blendshapes", 30),
      rec("rig.wings.required", true),
      append("animation.set", ["roar", "wing_flap", "tail_swipe", "bite"]),
      set("physics.collision.shape", "convex_hull"),
      set("physics.rigidbody.mass", 800),
      oneOf("surface.scales.pattern", ["plated", "hex", "smooth", "feathered"]),
      append("review.gates", ["secondary-motion", "combat-clips"]),
    ],
    tasks: [
      {
        id: "secondary-motion",
        stage: "rig",
        title: "Secondary motion rig",
        dependsOn: ["rig-build"],
        details:
          "Add tail, wing membrane, jaw and belly jiggle controls with clean limits.",
        facets: ["rig"],
      },
      {
        id: "breath-socket",
        stage: "integrate",
        title: "Mouth and breath sockets",
        dependsOn: ["creature-skin"],
        details:
          "Place jaw, eye, mouth and breath sockets. Verify attachment during roar and bite.",
        facets: ["rig", "pipeline"],
      },
    ],
  },
];
