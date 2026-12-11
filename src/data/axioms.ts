import type { LatticeCell } from "../types.js";
import { append, max, min, oneOf, rec, recommend, regex, set } from "./helpers.js";

/**
 * Stratum 0: axioms.
 *
 * These rules are true of every 3D asset that enters the lattice, from a
 * coffee cup to a hero character. They are intentionally shallow: universal
 * invariants, not style or genre opinions.
 */
export const axiomCells: readonly LatticeCell[] = [
  {
    id: "axiom.frame",
    layer: "axiom",
    name: "Canonical frame",
    summary:
      "One coordinate convention, one unit, applied transforms and a documented pivot for every asset.",
    selector: { all: true },
    facets: ["identity", "geometry"],
    tags: ["universal", "coordinates", "scale"],
    constraints: [
      set("meta.units", "m", "The lattice speaks metres."),
      set("meta.upAxis", "Y"),
      set("meta.forwardAxis", "Z"),
      set("meta.handedness", "right"),
      set("meta.axisConvention", "right-handed, +Y up, +Z forward"),
      set("geometry.transform.applied", true, "Scale and rotation must be baked."),
      set("geometry.transform.scale", [1, 1, 1]),
      set("geometry.transform.rotation", [0, 0, 0]),
      set("geometry.pivot.documented", true),
    ],
    tasks: [
      {
        id: "axis-scale-pivot",
        stage: "review",
        title: "Verify axis, scale and pivot",
        details:
          "Place the asset next to a 1 m reference cube. Confirm +Y up, +Z forward, a 1,1,1 transform and the pivot documented for its class.",
        facets: ["geometry", "identity"],
      },
    ],
  },
  {
    id: "axiom.geometry",
    layer: "axiom",
    name: "Geometry hygiene",
    summary:
      "Clean topology, present normals, explicit shading and UVs with enough padding to survive filtering.",
    selector: { all: true },
    facets: ["geometry"],
    tags: ["universal", "geometry", "topology", "uv"],
    constraints: [
      max("geometry.topology.degenerateFaces", 0),
      set("geometry.topology.ngons", "forbidden"),
      set("geometry.topology.hiddenFaces", "remove"),
      set("geometry.normals.present", true),
      set("geometry.normals.normalized", true),
      rec("geometry.tangents.present", true, "Required when normal maps are used."),
      min("geometry.uv.setCount", 1),
      set("geometry.uv.overlap", "forbidden_except_mirrored"),
      min("geometry.uv.paddingPx", 4),
      set("geometry.shading.smoothing", "explicit"),
      set("geometry.scale.uniform", true),
    ],
    tasks: [
      {
        id: "retopology",
        stage: "model",
        title: "Retopology and clean-up",
        details:
          "Remove hidden and degenerate faces, resolve n-gons, normalise normals and make shading edges explicit.",
        facets: ["geometry"],
      },
      {
        id: "uv-unwrap",
        stage: "model",
        title: "UV unwrap and pack",
        details:
          "Pack non-overlapping islands with at least 4 px padding at target resolution. Mirror overlap only when intentional.",
        dependsOn: ["retopology"],
        facets: ["geometry"],
      },
    ],
  },
  {
    id: "axiom.surface",
    layer: "axiom",
    name: "Surface contract",
    summary:
      "Metallic-roughness PBR, canonical channel packing, correct colour spaces and sane material limits.",
    selector: { all: true },
    facets: ["surface"],
    tags: ["universal", "pbr", "texture", "material"],
    constraints: [
      set("surface.pbr.workflow", "metallic-roughness"),
      set("surface.maps.baseColor.colorSpace", "srgb"),
      set("surface.maps.emissive.colorSpace", "srgb"),
      set("surface.maps.normal.colorSpace", "linear"),
      set("surface.maps.orm.colorSpace", "linear"),
      set("surface.maps.normal.format", "OpenGL"),
      set("surface.maps.channelPacking", "ORM"),
      set("surface.texture.mipmaps", true),
      set("surface.texture.powerOfTwo", true),
      set("surface.texture.filter", "trilinear_anisotropic"),
      set("surface.material.transparent", false),
      set("surface.material.doubleSided", false),
      oneOf("surface.texture.resolution", [256, 512, 1024, 2048, 4096, 8192]),
      max("surface.texture.resolution", 8192),
      max("surface.material.slots", 8),
    ],
    tasks: [
      {
        id: "texture-bake",
        stage: "surface",
        title: "Bake and author texture set",
        details:
          "Bake AO, curvature and normal detail, then author base colour, roughness, metalness, height and emissive. Keep channel packing consistent.",
        dependsOn: ["uv-unwrap"],
        facets: ["surface"],
      },
    ],
  },
  {
    id: "axiom.naming",
    layer: "axiom",
    name: "Naming and identity",
    summary:
      "Predictable prefixes and suffixes so assets, materials, textures, animations and LODs can be matched by machines.",
    selector: { all: true },
    facets: ["identity", "pipeline"],
    tags: ["universal", "naming", "pipeline"],
    constraints: [
      set("naming.convention", "prefix_snake_case"),
      set("naming.prefixPolicy", "SM_|SK_|M_|T_|A_|ENV_"),
      set("naming.lodSuffix", "_LODn"),
      set("naming.versionSuffix", "_vNN"),
      set("naming.textureSuffixes", ["_BC", "_N", "_ORM", "_E"]),
      set("naming.unique", true),
      regex("naming.assetId", "^[A-Za-z][A-Za-z0-9_]*$"),
    ],
    tasks: [
      {
        id: "naming-pass",
        stage: "integrate",
        title: "Naming and identity pass",
        details:
          "Check the asset, materials, textures, animations and LODs against the naming convention. Resolve collisions.",
        facets: ["identity", "pipeline"],
      },
    ],
  },
  {
    id: "axiom.metadata",
    layer: "axiom",
    name: "Metadata and provenance",
    summary:
      "Every asset carries identity, origin, licence, checksum and enough context to be audited later.",
    selector: { all: true },
    facets: ["provenance", "identity"],
    tags: ["universal", "metadata", "provenance", "licensing"],
    constraints: [
      recommend("metadata.assetId", "stable machine id"),
      recommend("metadata.name", "human readable name"),
      recommend("metadata.description", "one paragraph of intent"),
      recommend("metadata.author", "team or person"),
      recommend("metadata.license", "SPDX identifier or licence name"),
      oneOf("provenance.origin", ["human", "ai", "hybrid"]),
      recommend("provenance.license", "rights for the output asset"),
      recommend("provenance.checksum", "sha256 of the source bundle"),
      recommend("metadata.source", "repository, brief or reference"),
    ],
    tasks: [
      {
        id: "metadata-pass",
        stage: "integrate",
        title: "Metadata and provenance pass",
        details:
          "Fill identity, origin, generator, prompt/reference lineage, licence and checksum. AI-assisted work needs a human reviewer recorded.",
        facets: ["provenance", "identity"],
      },
    ],
  },
  {
    id: "axiom.interchange",
    layer: "axiom",
    name: "Interchange contract",
    summary:
      "glTF 2.0 is the canonical interchange format; collisions and animation travel as separate lanes.",
    selector: { all: true },
    facets: ["pipeline", "runtime"],
    tags: ["universal", "export", "gltf"],
    constraints: [
      set("interchange.canonical", "glTF-2.0"),
      set("interchange.binary", true),
      set("interchange.applyModifiers", true),
      set("interchange.includeVisible", true),
      set("interchange.animations", "when_present"),
      set("interchange.collisionLayer", "separate"),
      set("interchange.textureFormat", "png_or_ktx2"),
      rec("interchange.optimize", true, "Run the exporter optimiser before hand-off."),
    ],
    tasks: [
      {
        id: "export-glTF",
        stage: "integrate",
        title: "Export canonical glTF",
        details:
          "Export GLB with applied modifiers, separate collision objects, embedded or KTX2 textures and all animation clips.",
        dependsOn: ["naming-pass", "metadata-pass"],
        facets: ["pipeline", "runtime"],
      },
    ],
  },
  {
    id: "axiom.runtime",
    layer: "axiom",
    name: "Runtime envelope",
    summary:
      "Every asset declares a target profile: LODs, draw calls, materials, bones, memory and frame-rate floor.",
    selector: { all: true },
    facets: ["runtime"],
    tags: ["universal", "performance", "budget"],
    constraints: [
      min("runtime.lod.count", 1),
      set("runtime.lod.naming", "_LODn"),
      set("runtime.collision.separate", true),
      rec("runtime.budget.declared", true),
      max("runtime.materials", 8),
      max("runtime.drawCalls", 8),
      max("runtime.bones", 256),
      max("runtime.textureMemoryMB", 512),
      min("runtime.targetFps", 30),
      set("runtime.units", "meters"),
    ],
    tasks: [
      {
        id: "lod-pass",
        stage: "optimize",
        title: "Build LOD chain",
        details:
          "Generate LODs from LOD0, preserve silhouette and material assignment, and record screen-size thresholds.",
        dependsOn: ["retopology"],
        facets: ["runtime", "geometry"],
      },
      {
        id: "collision-pass",
        stage: "optimize",
        title: "Collision and physics proxies",
        details:
          "Author simple, separate collision geometry. Never ship render meshes as dynamic collision.",
        dependsOn: ["retopology"],
        facets: ["physics", "runtime"],
      },
      {
        id: "profile-budget",
        stage: "optimize",
        title: "Profile against the target envelope",
        details:
          "Measure triangles, draw calls, materials, bones, texture memory and frame time on the target device class.",
        dependsOn: ["lod-pass"],
        facets: ["runtime"],
      },
    ],
  },
  {
    id: "axiom.review",
    layer: "axiom",
    name: "Review gates",
    summary:
      "Nothing leaves the lattice without passing the shared review gates and the class-specific ones added deeper.",
    selector: { all: true },
    facets: ["pipeline", "presentation"],
    tags: ["universal", "review", "qa"],
    constraints: [
      set("review.required", true),
      append("review.gates", [
        "silhouette",
        "scale",
        "uv",
        "surface",
        "optimization",
        "provenance",
      ]),
    ],
    tasks: [
      {
        id: "final-review",
        stage: "review",
        title: "Final lattice review",
        details:
          "Resolve every error diagnostic, review warnings and sign off the asset against its resolved brief.",
        dependsOn: ["export-glTF", "profile-budget"],
        facets: ["pipeline", "presentation"],
      },
    ],
  },
];
