import type { LatticeCell } from "../types.js";
import { append, min, set } from "./helpers.js";

export const vehicleCells: readonly LatticeCell[] = [
  {
    id: "domain.vehicle",
    layer: "domain",
    name: "Vehicle domain",
    summary:
      "A mechanical, drivable or pilotable asset. Rigged for moving parts, animated for controls and physicalised for mass and collision.",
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
    selector: { classes: ["vehicle"] },
    tags: ["domain", "vehicle"],
    facets: ["geometry", "surface", "rig", "motion", "physics", "runtime", "provenance"],
    constraints: [
      set("meta.assetClass", "vehicle"),
      set("naming.prefix", "SK_"),
      set("geometry.pivot.origin", "ground_center"),
      set("geometry.topology.watertight", true),
      set("geometry.topology.manifold", true),
      set("rig.required", true),
      set("rig.type", "mechanical"),
      set("animation.required", true),
      set("animation.set", ["idle", "drive", "turn", "brake"]),
      set("animation.events", ["engine_start", "brake", "impact"]),
      set("physics.collision.enabled", true),
      set("physics.collision.shape", "convex_hull"),
      set("physics.collision.layer", "vehicle"),
      set("physics.rigidbody.mass", 1200),
      min("rig.skeleton.bones", 8),
      min("runtime.lod.count", 3),
      append("review.gates", ["rig", "animation", "physics"]),
    ],
    tasks: [
      {
        id: "vehicle-blockout",
        stage: "blockout",
        title: "Vehicle blockout",
        details:
          "Lock wheelbase, track, ride height, cockpit eye line and silhouette against a character reference.",
        facets: ["geometry"],
      },
      {
        id: "vehicle-chassis",
        stage: "model",
        title: "Chassis and body",
        dependsOn: ["vehicle-blockout"],
        details:
          "Model the body, panels, lights, grille and interior shell. Keep shut lines and wheel arches clean.",
        facets: ["geometry", "surface"],
      },
      {
        id: "vehicle-rig",
        stage: "rig",
        title: "Vehicle rig",
        dependsOn: ["vehicle-chassis", "rig-build"],
        details:
          "Rig wheels, suspension, steering, doors and moving parts with correct pivots and travel.",
        facets: ["rig"],
      },
      {
        id: "vehicle-damage",
        stage: "model",
        title: "Damage states",
        dependsOn: ["vehicle-chassis"],
        details:
          "Author damage variants, detached parts and broken glass. Keep the same pivots and materials.",
        facets: ["geometry"],
      },
      {
        id: "vehicle-physics",
        stage: "optimize",
        title: "Vehicle physics proxy",
        dependsOn: ["vehicle-chassis", "collision-pass"],
        details:
          "Build the collision hull, configure mass, centre of mass and wheel colliders, then test at speed.",
        facets: ["physics"],
      },
    ],
  },
  {
    id: "vehicle.ground",
    layer: "archetype",
    name: "Ground vehicle",
    summary:
      "Car, truck or motorcycle with wheels, suspension, steering, lights and a cockpit.",
    extends: ["domain.vehicle"],
    selector: {
      classes: ["vehicle"],
      categories: ["ground", "car", "truck", "motorcycle"],
    },
    tags: ["archetype", "ground", "wheeled"],
    facets: ["rig", "motion", "physics"],
    constraints: [
      set("vehicle.context", "ground"),
      append("surface.material.families", ["metal", "glass", "leather"]),
      min("vehicle.wheels", 2),
      set("vehicle.suspension", true),
      set("vehicle.steering", true),
      min("vehicle.seats", 1),
      set("vehicle.lights.required", true),
      append("animation.set", ["wheel_spin", "steer", "suspension"]),
      set("physics.rigidbody.mass", 1400),
      append("review.gates", ["wheel-contact", "cockpit"]),
    ],
    tasks: [
      {
        id: "wheel-suspension",
        stage: "rig",
        title: "Wheels and suspension",
        dependsOn: ["vehicle-rig"],
        details:
          "Align wheel pivots, suspension travel, steering axis and brake discs. Test full lock and compression.",
        facets: ["rig"],
      },
      {
        id: "vehicle-cockpit",
        stage: "model",
        title: "Cockpit and controls",
        dependsOn: ["vehicle-chassis"],
        details:
          "Author seats, steering wheel, dashboard, pedals and mirrors at player scale.",
        facets: ["geometry", "presentation"],
      },
      {
        id: "vehicle-lights",
        stage: "surface",
        title: "Light and emissive setup",
        dependsOn: ["vehicle-chassis"],
        details:
          "Author headlights, tail lights, indicators and interior emissives with correct bloom behaviour.",
        facets: ["surface"],
      },
    ],
  },
  {
    id: "vehicle.air",
    layer: "archetype",
    name: "Air vehicle",
    summary:
      "Aircraft or helicopter with wings/rotors, flight controls, landing gear and cockpit.",
    extends: ["domain.vehicle"],
    selector: {
      classes: ["vehicle"],
      categories: ["air", "aircraft", "plane", "helicopter"],
    },
    tags: ["archetype", "air"],
    facets: ["rig", "motion", "physics"],
    constraints: [
      set("vehicle.context", "air"),
      append("surface.material.families", ["metal", "glass"]),
      set("vehicle.wings", true),
      set("vehicle.landingGear", true),
      set("vehicle.thrust", true),
      min("vehicle.seats", 1),
      append("animation.set", ["gear_up", "gear_down", "flap", "bank"]),
      set("physics.rigidbody.mass", 6000),
      append("review.gates", ["flight-controls", "gear"]),
    ],
    tasks: [
      {
        id: "flight-rig",
        stage: "rig",
        title: "Flight control rig",
        dependsOn: ["vehicle-rig"],
        details:
          "Rig ailerons, elevators, rudder, flaps and rotor controls with correct directions and limits.",
        facets: ["rig"],
      },
      {
        id: "landing-gear",
        stage: "rig",
        title: "Landing gear",
        dependsOn: ["vehicle-rig"],
        details:
          "Rig gear extension, doors and wheel contact. Verify no interpenetration through the full cycle.",
        facets: ["rig"],
      },
    ],
  },
  {
    id: "vehicle.mech",
    layer: "archetype",
    name: "Mech vehicle",
    summary:
      "Walked or piloted mech with articulated legs, weapon mounts, cockpit and heat states.",
    extends: ["domain.vehicle"],
    selector: {
      classes: ["vehicle"],
      categories: ["mech", "walker", "robot_vehicle"],
    },
    tags: ["archetype", "mech", "walker"],
    facets: ["rig", "motion", "physics"],
    constraints: [
      set("vehicle.context", "mech"),
      append("surface.material.families", ["metal", "glass", "emissive"]),
      min("rig.skeleton.bones", 40),
      set("vehicle.cockpit", true),
      set("vehicle.weaponMount", true),
      set("vehicle.heat.enabled", true),
      append("animation.set", ["walk_cycle", "aim", "fire", "overheat"]),
      set("physics.rigidbody.mass", 9000),
      append("review.gates", ["joint-limits", "weapon-mount"]),
    ],
    tasks: [
      {
        id: "mech-rig",
        stage: "rig",
        title: "Mech leg and arm rig",
        dependsOn: ["vehicle-rig"],
        details:
          "Build IK legs, arm chains and torso twist. Test extreme poses and ground contact.",
        facets: ["rig"],
      },
      {
        id: "weapon-mount",
        stage: "integrate",
        title: "Weapon mount",
        dependsOn: ["mech-rig"],
        details:
          "Place weapon sockets, recoil travel and muzzle effects. Verify aim constraints.",
        facets: ["rig", "pipeline"],
      },
      {
        id: "heat-setup",
        stage: "surface",
        title: "Heat and damage setup",
        dependsOn: ["vehicle-chassis"],
        details:
          "Author emissive heat masks, vent effects and damage states driven by runtime parameters.",
        facets: ["surface", "runtime"],
      },
    ],
  },
];
