import type { LatticeCell } from "../types.js";
import { append, def, max, min, range, rec, recommend, set } from "./helpers.js";

/**
 * Stratum 4: profiles.
 *
 * Style, platform and quality are orthogonal dials. Numeric limits compose with
 * min/max, so the tightest budget wins instead of the last cell overwriting it.
 */
export const profileCells: readonly LatticeCell[] = [
  {
    id: "profile.style.stylized",
    layer: "profile",
    name: "Stylized",
    summary:
      "Readable shapes, exaggerated proportions, limited texture resolution and a strong graphic silhouette.",
    selector: { styles: ["stylized"] },
    tags: ["profile", "style", "stylized"],
    facets: ["geometry", "surface", "motion"],
    constraints: [
      set("meta.style", "stylized"),
      range("geometry.proportions.headUnits", 4, 7),
      set("surface.stylization", "high"),
      max("surface.texture.resolution", 2048),
      max("surface.texelDensity", 512),
      max("geometry.budget.triangles", 80000),
      max("surface.material.slots", 4),
      min("animation.exaggeration", 1),
      recommend("presentation.styleGuide", "link the style guide used for this asset"),
    ],
    tasks: [
      {
        id: "style-shape-pass",
        stage: "model",
        title: "Stylized shape pass",
        details:
          "Push primary and secondary shapes, simplify tertiary detail and check silhouette at thumbnail size.",
        facets: ["geometry"],
      },
    ],
  },
  {
    id: "profile.style.semi-real",
    layer: "profile",
    name: "Semi-real",
    summary:
      "Grounded proportions with selective exaggeration. A middle ground between readability and realism.",
    selector: { styles: ["semi-real", "semireal", "semi_real"] },
    tags: ["profile", "style", "semi-real"],
    facets: ["geometry", "surface"],
    constraints: [
      set("meta.style", "semi-real"),
      range("geometry.proportions.headUnits", 6, 8),
      max("surface.texture.resolution", 4096),
      max("surface.texelDensity", 1024),
      max("geometry.budget.triangles", 250000),
      max("surface.material.slots", 6),
    ],
  },
  {
    id: "profile.style.realistic",
    layer: "profile",
    name: "Realistic",
    summary:
      "Anatomical proportions, dense facial rig, higher texel density and physically plausible skin and hair.",
    selector: { styles: ["realistic", "real"] },
    tags: ["profile", "style", "realistic"],
    facets: ["geometry", "surface", "rig"],
    constraints: [
      set("meta.style", "realistic"),
      range("geometry.proportions.headUnits", 7, 8.5),
      max("surface.texture.resolution", 8192),
      min("surface.texelDensity", 256),
      min("rig.face.blendshapes", 52),
      rec("surface.maps.displacement", true),
      set("surface.skin.subsurface", true),
      rec("surface.hair.strands", true),
      max("geometry.budget.triangles", 1000000),
    ],
    tasks: [
      {
        id: "reference-pass",
        stage: "brief",
        title: "Reference and anatomy pass",
        details:
          "Collect photographic references, block anatomy landmarks and define the likeness target.",
        facets: ["geometry"],
      },
      {
        id: "face-detail",
        stage: "surface",
        title: "Facial detail pass",
        details:
          "Add pore, wrinkle, lip and eye detail. Keep the face riggable and the blendshapes clean.",
        dependsOn: ["face-rig"],
        facets: ["surface", "rig"],
      },
    ],
  },
  {
    id: "profile.style.hyperreal",
    layer: "profile",
    name: "Hyperreal",
    summary:
      "Scan-grade detail, very high texel density and microdetail. Intended for cinematics or hero close-ups.",
    selector: { styles: ["hyperreal", "hyper-real"] },
    tags: ["profile", "style", "hyperreal"],
    facets: ["surface", "geometry"],
    constraints: [
      set("meta.style", "hyperreal"),
      range("geometry.proportions.headUnits", 7.5, 8.5),
      min("surface.texelDensity", 512),
      max("surface.texture.resolution", 8192),
      min("rig.face.blendshapes", 52),
      rec("geometry.scanData", true),
      rec("surface.microdetail", true),
      max("geometry.budget.triangles", 3000000),
    ],
    tasks: [
      {
        id: "microdetail-pass",
        stage: "surface",
        title: "Microdetail pass",
        details:
          "Layer pore, fabric, scratch and dust detail. Check energy at 1:1 and at gameplay distance.",
        facets: ["surface"],
      },
    ],
  },
  {
    id: "profile.platform.mobile",
    layer: "profile",
    name: "Mobile platform",
    summary:
      "Tight triangle, texture, material, bone and memory budgets. Aggressive LODs and ASTC textures.",
    selector: { platforms: ["mobile", "android", "ios"] },
    tags: ["profile", "platform", "mobile"],
    facets: ["runtime", "surface", "rig"],
    constraints: [
      max("geometry.budget.triangles", 45000),
      max("surface.texture.resolution", 2048),
      max("runtime.materials", 2),
      max("runtime.drawCalls", 2),
      max("rig.skin.maxInfluences", 4),
      max("runtime.bones", 120),
      max("runtime.textureMemoryMB", 64),
      min("runtime.lod.count", 3),
      max("animation.fps", 30),
      set("surface.texture.compression", "astc"),
      min("runtime.targetFps", 30),
    ],
    tasks: [
      {
        id: "mobile-audit",
        stage: "optimize",
        title: "Mobile budget audit",
        details:
          "Verify triangles, materials, bones, texture memory and overdraw on the lowest supported device.",
        dependsOn: ["profile-budget"],
        facets: ["runtime"],
      },
    ],
  },
  {
    id: "profile.platform.pc",
    layer: "profile",
    name: "PC platform",
    summary:
      "Desktop-class budget with room for higher texture density, more materials and longer LOD chains.",
    selector: { platforms: ["pc", "desktop", "mac"] },
    tags: ["profile", "platform", "pc"],
    facets: ["runtime"],
    constraints: [
      max("geometry.budget.triangles", 250000),
      max("surface.texture.resolution", 4096),
      max("runtime.materials", 8),
      max("runtime.drawCalls", 8),
      max("runtime.bones", 256),
      max("runtime.textureMemoryMB", 512),
      min("runtime.lod.count", 3),
      set("surface.texture.compression", "ktx2"),
      min("runtime.targetFps", 60),
    ],
  },
  {
    id: "profile.platform.console",
    layer: "profile",
    name: "Console platform",
    summary:
      "High-end living-room target: large budgets, BC7 textures and a 60 fps floor.",
    selector: { platforms: ["console", "playstation", "xbox"] },
    tags: ["profile", "platform", "console"],
    facets: ["runtime"],
    constraints: [
      max("geometry.budget.triangles", 300000),
      max("surface.texture.resolution", 4096),
      max("runtime.materials", 8),
      max("runtime.drawCalls", 8),
      max("runtime.bones", 256),
      max("runtime.textureMemoryMB", 768),
      min("runtime.lod.count", 3),
      set("surface.texture.compression", "bc7"),
      min("runtime.targetFps", 60),
    ],
  },
  {
    id: "profile.platform.vr",
    layer: "profile",
    name: "VR platform",
    summary:
      "Stereo rendering punishes draw calls and overdraw. High frame rate, low latency, modest budgets.",
    selector: { platforms: ["vr", "quest", "xr"] },
    tags: ["profile", "platform", "vr"],
    facets: ["runtime", "surface"],
    constraints: [
      max("geometry.budget.triangles", 100000),
      max("surface.texture.resolution", 2048),
      max("runtime.materials", 4),
      max("runtime.drawCalls", 4),
      max("runtime.bones", 128),
      max("runtime.textureMemoryMB", 256),
      min("runtime.lod.count", 3),
      min("runtime.targetFps", 72),
      set("surface.texture.compression", "astc"),
    ],
    tasks: [
      {
        id: "vr-comfort",
        stage: "review",
        title: "VR comfort check",
        details:
          "Check scale in headset, stereo convergence, motion sickness, frame time and controller reach.",
        facets: ["presentation", "runtime"],
      },
    ],
  },
  {
    id: "profile.platform.web",
    layer: "profile",
    name: "Web platform",
    summary:
      "Download size and GPU memory dominate. Few materials, KTX2 textures and short LOD chains.",
    selector: { platforms: ["web", "browser", "wasm"] },
    tags: ["profile", "platform", "web"],
    facets: ["runtime", "surface"],
    constraints: [
      max("geometry.budget.triangles", 80000),
      max("surface.texture.resolution", 2048),
      max("runtime.materials", 2),
      max("runtime.drawCalls", 3),
      max("runtime.bones", 100),
      max("runtime.textureMemoryMB", 128),
      min("runtime.lod.count", 2),
      set("surface.texture.compression", "ktx2"),
      min("runtime.targetFps", 30),
    ],
    tasks: [
      {
        id: "web-budget",
        stage: "optimize",
        title: "Web budget check",
        details:
          "Measure download size, GPU memory, draw calls and frame time in the target browser.",
        dependsOn: ["profile-budget"],
        facets: ["runtime"],
      },
    ],
  },
  {
    id: "profile.quality.prototype",
    layer: "profile",
    name: "Prototype quality",
    summary:
      "Fast iteration: one LOD, low texture resolution and a smoke-test review.",
    selector: { qualities: ["prototype", "draft"] },
    tags: ["profile", "quality", "prototype"],
    facets: ["runtime", "presentation"],
    constraints: [
      max("runtime.lod.count", 1),
      max("surface.texelDensity", 256),
      max("surface.texture.resolution", 1024),
      set("review.level", "smoke"),
      def("surface.maps.ao", false),
    ],
  },
  {
    id: "profile.quality.game",
    layer: "profile",
    name: "Game quality",
    summary:
      "The default shipping target: three LODs, balanced texel density and a full gameplay review.",
    selector: { qualities: ["game", "shipping"] },
    tags: ["profile", "quality", "game"],
    facets: ["runtime", "surface"],
    constraints: [
      min("runtime.lod.count", 3),
      min("surface.texelDensity", 256),
      max("surface.texelDensity", 1024),
      append("review.gates", ["gameplay-distance"]),
    ],
    tasks: [
      {
        id: "game-audit",
        stage: "review",
        title: "Gameplay-distance audit",
        details:
          "Inspect the asset at gameplay camera distance, in fog and in motion. Verify readability and material breakup.",
        dependsOn: ["material-setup"],
        facets: ["presentation"],
      },
    ],
  },
  {
    id: "profile.quality.hero",
    layer: "profile",
    name: "Hero quality",
    summary:
      "Close-up quality: more LODs, higher texel density and a complete presentation set.",
    selector: { qualities: ["hero", "closeup", "close-up"] },
    tags: ["profile", "quality", "hero"],
    facets: ["surface", "presentation", "runtime"],
    constraints: [
      min("runtime.lod.count", 4),
      min("surface.texelDensity", 512),
      max("surface.material.slots", 8),
      set("presentation.turntable", true),
      append("review.gates", ["close-up"]),
    ],
    tasks: [
      {
        id: "hero-audit",
        stage: "review",
        title: "Hero close-up audit",
        details:
          "Review at 1:1 and macro distance. Check silhouette, materials, eyes, hands and any focal points.",
        dependsOn: ["material-setup"],
        facets: ["presentation"],
      },
    ],
  },
  {
    id: "profile.quality.cinematic",
    layer: "profile",
    name: "Cinematic quality",
    summary:
      "Offline or cutscene quality: one LOD, extreme texel density and a frame-level review.",
    selector: { qualities: ["cinematic", "offline", "cutscene"] },
    tags: ["profile", "quality", "cinematic"],
    facets: ["surface", "runtime", "presentation"],
    constraints: [
      max("runtime.lod.count", 1),
      min("surface.texelDensity", 1024),
      max("geometry.budget.triangles", 5000000),
      min("animation.fps", 30),
      set("review.level", "frame"),
    ],
  },
];
