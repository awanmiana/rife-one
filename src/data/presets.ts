import type { LatticeCell } from "../types.js";
import { append, max, min, rec, set } from "./helpers.js";

/**
 * Stratum 5: presets.
 *
 * A preset is a ready-made recipe. It extends an archetype and adds the last
 * 10-20% of intent that a team would otherwise repeat by hand.
 */
export const presetCells: readonly LatticeCell[] = [
  {
    id: "preset.character.stylized_npc",
    layer: "preset",
    name: "Stylized NPC",
    summary:
      "A mid-distance stylized humanoid NPC with a compact texture set, three LODs and dialogue/emote support.",
    extends: ["character.humanoid"],
    tags: ["preset", "npc", "stylized", "gameplay"],
    facets: ["surface", "motion", "runtime", "rig"],
    constraints: [
      set("character.role", "npc"),
      min("rig.face.blendshapes", 20),
      max("surface.texture.resolution", 1024),
      min("runtime.lod.count", 3),
      append("animation.set", ["emote_wave", "emote_talk"]),
      append("animation.events", ["voice", "emote"]),
      append("review.gates", ["npc-readability"]),
    ],
    tasks: [
      {
        id: "npc-integration",
        stage: "integrate",
        title: "NPC integration",
        dependsOn: ["locomotion-set"],
        details:
          "Hook the NPC into the dialogue system, verify idle variants, barks and crowd spacing.",
        facets: ["pipeline", "motion"],
      },
      {
        id: "dialogue-sockets",
        stage: "integrate",
        title: "Dialogue and attachment sockets",
        dependsOn: ["face-rig"],
        details:
          "Place eye, mouth, head and hand attachment sockets. Verify dialogue camera framing.",
        facets: ["rig", "pipeline"],
      },
    ],
  },
  {
    id: "preset.character.hero_realistic",
    layer: "preset",
    name: "Realistic hero character",
    summary:
      "A close-up hero with a full facial rig, high texel density, four LODs and a presentation set.",
    extends: ["character.humanoid"],
    tags: ["preset", "hero", "realistic", "close-up"],
    facets: ["surface", "rig", "motion", "presentation"],
    constraints: [
      set("character.role", "hero"),
      min("rig.face.blendshapes", 52),
      min("surface.texelDensity", 512),
      min("runtime.lod.count", 4),
      set("presentation.turntable", true),
      rec("surface.hair.strands", true),
      append("animation.set", ["combat_combo", "cinematic_idle"]),
      append("review.gates", ["hero", "likeness"]),
    ],
    tasks: [
      {
        id: "hero-character-review",
        stage: "review",
        title: "Hero character review",
        dependsOn: ["face-rig", "locomotion-set"],
        details:
          "Review likeness, eyes, hands, cloth intersections, deformation and animation at close-up distance.",
        facets: ["presentation", "rig", "motion"],
      },
    ],
  },
  {
    id: "preset.prop.scifi_weapon",
    layer: "preset",
    name: "Sci-fi weapon",
    summary:
      "A four-material energy weapon with emissive VFX, charge/overheat clips and a clean socket set.",
    extends: ["prop.weapon"],
    tags: ["preset", "weapon", "sci-fi"],
    facets: ["surface", "motion", "pipeline"],
    constraints: [
      max("surface.material.slots", 4),
      set("surface.emissive.enabled", true),
      append("animation.set", ["charge", "overheat"]),
      append("review.gates", ["emissive", "weapon-vfx"]),
    ],
    tasks: [
      {
        id: "weapon-vfx",
        stage: "integrate",
        title: "Weapon VFX hookup",
        dependsOn: ["muzzle-fx"],
        details:
          "Attach muzzle flash, heat glow, charge particles and shell ejection. Verify at all fire rates.",
        facets: ["pipeline", "surface"],
      },
    ],
  },
  {
    id: "preset.environment.stylized_biome",
    layer: "preset",
    name: "Stylized biome",
    summary:
      "A readable outdoor biome with a limited palette, three foliage variants, impostors and clear weather.",
    extends: ["environment.exterior"],
    tags: ["preset", "biome", "stylized"],
    facets: ["surface", "runtime", "presentation"],
    constraints: [
      set("environment.palette", "stylized"),
      min("environment.foliage.variants", 3),
      set("environment.weather", "clear"),
      rec("environment.foliage.impostors", true),
      append("review.gates", ["palette"]),
    ],
    tasks: [
      {
        id: "palette-pass",
        stage: "surface",
        title: "Palette and value pass",
        dependsOn: ["biome-pass"],
        details:
          "Limit the palette, group values by depth layer and check readability in fog and at night.",
        facets: ["surface"],
      },
    ],
  },
  {
    id: "preset.architecture.modular_dungeon",
    layer: "preset",
    name: "Modular dungeon",
    summary:
      "A 4 m grid dungeon kit with twenty-plus modules, a shared trim sheet, occlusion and navmesh.",
    extends: ["architecture.modular_kit"],
    tags: ["preset", "dungeon", "modular"],
    facets: ["geometry", "pipeline", "runtime"],
    constraints: [
      set("geometry.grid.module", 4),
      min("architecture.kit.modules", 20),
      append("review.gates", ["dungeon-flow"]),
    ],
    tasks: [
      {
        id: "dungeon-assembly",
        stage: "integrate",
        title: "Dungeon assembly",
        dependsOn: ["architecture-assembly-test"],
        details:
          "Build a playable loop from the kit. Check combat spaces, door chokepoints, verticality and navmesh.",
        facets: ["geometry", "runtime"],
      },
    ],
  },
  {
    id: "preset.vehicle.arcade_car",
    layer: "preset",
    name: "Arcade car",
    summary:
      "A forgiving arcade handling setup with damage states, drift/boost clips and a 120k triangle ceiling.",
    extends: ["vehicle.ground"],
    tags: ["preset", "vehicle", "arcade"],
    facets: ["physics", "motion", "runtime"],
    constraints: [
      set("vehicle.handling", "arcade"),
      min("vehicle.damageStates", 3),
      max("geometry.budget.triangles", 120000),
      append("animation.set", ["drift", "boost"]),
    ],
    tasks: [
      {
        id: "arcade-handling",
        stage: "integrate",
        title: "Arcade handling tune",
        dependsOn: ["vehicle-physics"],
        details:
          "Tune grip, drift, boost and crash response. Verify at keyboard and gamepad input.",
        facets: ["physics"],
      },
    ],
  },
  {
    id: "preset.vegetation.stylized_tree",
    layer: "preset",
    name: "Stylized tree",
    summary:
      "A four-season stylized tree with strong wind, a 30k triangle ceiling and a matched impostor.",
    extends: ["vegetation.tree"],
    tags: ["preset", "tree", "stylized"],
    facets: ["geometry", "motion", "runtime"],
    constraints: [
      min("vegetation.seasons", 4),
      set("vegetation.wind.profile", "stylized"),
      max("geometry.budget.triangles", 30000),
    ],
    tasks: [
      {
        id: "seasonal-variants",
        stage: "model",
        title: "Seasonal variants",
        dependsOn: ["tree-trunk"],
        details:
          "Author spring, summer, autumn and winter material variants. Keep pivots and collision identical.",
        facets: ["geometry", "surface"],
      },
    ],
  },
];
