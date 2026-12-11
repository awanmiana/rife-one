import type { LatticeCell } from "../types.js";
import { cond, def, max, min, oneOf, rec, recommend, set } from "./helpers.js";

/**
 * Stratum 3: facets.
 *
 * Facets cut across asset classes. They elaborate the axioms and, importantly,
 * are mostly conditional: the rig facet does nothing until something deeper
 * says the asset is rigged.
 */
export const facetCells: readonly LatticeCell[] = [
  {
    id: "facet.geometry",
    layer: "facet",
    name: "Geometry facet",
    summary:
      "Topology, shading, UV ownership and LOD source rules that apply to every mesh.",
    selector: { all: true },
    facets: ["geometry"],
    tags: ["facet", "geometry"],
    constraints: [
      set("geometry.topology.quadsPreferred", true),
      set("geometry.topology.triangulateAtExport", true),
      set("geometry.shading.normalsWeighted", "by_smoothing_group"),
      rec("geometry.uv.texelDensityUniform", true),
      set("geometry.lod.source", "LOD0"),
      set("geometry.collision.fromRender", false),
      def("geometry.pivot.origin", "asset_center"),
    ],
  },
  {
    id: "facet.surface",
    layer: "facet",
    name: "Surface facet",
    summary:
      "Texel density, channel use, shader complexity and the material hand-off.",
    selector: { all: true },
    facets: ["surface"],
    tags: ["facet", "surface", "material"],
    constraints: [
      min("surface.texelDensity", 128, "Pixels per metre at the target resolution."),
      oneOf("surface.shader.complexity", ["low", "medium", "high"]),
      rec("surface.maps.ao", true),
      rec("surface.material.atlasPreferred", true),
      set("surface.texture.compression", "ktx2"),
      max("surface.material.slots", 8),
      recommend("surface.material.naming", "M_<asset>_<part>"),
    ],
    tasks: [
      {
        id: "material-setup",
        stage: "surface",
        title: "Material setup",
        details:
          "Create one material per logical surface, assign the packed texture set and check colour space, transparency and double-sided flags.",
        dependsOn: ["texture-bake"],
        facets: ["surface"],
      },
    ],
  },
  {
    id: "facet.rig",
    layer: "facet",
    name: "Rig facet",
    summary:
      "Conditional skeleton, skinning and control rules. It only activates when a deeper cell asks for a rig.",
    selector: { all: true },
    facets: ["rig"],
    tags: ["facet", "rig", "skinning"],
    constraints: [
      def("rig.required", false),
      def("rig.deformable", false),
      def("rig.type", "none"),
      {
        path: "rig.skeleton.bindPose",
        op: "oneOf",
        value: ["A-pose", "T-pose"],
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.skin.maxInfluences",
        op: "max",
        value: 4,
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.skin.weights.normalized",
        op: "set",
        value: true,
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.skin.weights.unassigned",
        op: "max",
        value: 0,
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.skin.weights.sumTolerance",
        op: "max",
        value: 0.001,
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.controls.ik",
        op: "recommended",
        value: true,
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.export.deformBonesOnly",
        op: "set",
        value: true,
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.root.origin",
        op: "set",
        value: "ground",
        when: cond("rig.required", "eq", true),
      },
      {
        path: "rig.pose.rest",
        op: "set",
        value: "bind_pose",
        when: cond("rig.required", "eq", true),
      },
    ],
    tasks: [
      {
        id: "rig-build",
        stage: "rig",
        title: "Build and skin the rig",
        when: cond("rig.required", "eq", true),
        details:
          "Create the skeleton, controls and bind pose. Skin with at most four influences per vertex and zero unassigned vertices.",
        dependsOn: ["retopology"],
        facets: ["rig"],
      },
      {
        id: "weight-check",
        stage: "rig",
        title: "Validate skin weights",
        when: cond("rig.required", "eq", true),
        details:
          "Check normalisation, influence count, unassigned vertices and deformation under extreme poses.",
        dependsOn: ["rig-build"],
        facets: ["rig"],
      },
    ],
  },
  {
    id: "facet.motion",
    layer: "facet",
    name: "Motion facet",
    summary:
      "Conditional animation rules: frame rate, root motion, loops, events and retargeting.",
    selector: { all: true },
    facets: ["motion"],
    tags: ["facet", "animation", "motion"],
    constraints: [
      def("animation.required", false),
      {
        path: "animation.fps",
        op: "set",
        value: 30,
        when: cond("animation.required", "eq", true),
      },
      {
        path: "animation.rootMotion",
        op: "set",
        value: "in_place_with_root_track",
        when: cond("animation.required", "eq", true),
      },
      {
        path: "animation.loop.policy",
        op: "set",
        value: "first_last_frame_match",
        when: cond("animation.required", "eq", true),
      },
      {
        path: "animation.events",
        op: "required",
        when: cond("animation.required", "eq", true),
      },
      {
        path: "animation.compression",
        op: "set",
        value: "keyframe_reduction",
        when: cond("animation.required", "eq", true),
      },
      {
        path: "animation.retarget.enabled",
        op: "set",
        value: true,
        when: cond("animation.required", "eq", true),
      },
      {
        path: "animation.nla",
        op: "recommended",
        value: true,
        when: cond("animation.required", "eq", true),
      },
      {
        path: "animation.clipCount",
        op: "min",
        value: 1,
        when: cond("animation.required", "eq", true),
      },
    ],
    tasks: [
      {
        id: "animation-pass",
        stage: "animate",
        title: "Author animation set",
        when: cond("animation.required", "eq", true),
        details:
          "Animate every clip in the resolved set, keep root motion on a separate track and mark loop points.",
        dependsOn: ["retopology"],
        facets: ["motion"],
      },
      {
        id: "loop-event-check",
        stage: "animate",
        title: "Check loops and animation events",
        when: cond("animation.required", "eq", true),
        details:
          "First and last frames must match on looping clips. Footsteps, hit windows and gameplay events must be present and named.",
        dependsOn: ["animation-pass"],
        facets: ["motion"],
      },
    ],
  },
  {
    id: "facet.physics",
    layer: "facet",
    name: "Physics facet",
    summary:
      "Collision is opt-in. When enabled it requires closed geometry, a layer, a shape and a mass.",
    selector: { all: true },
    facets: ["physics"],
    tags: ["facet", "physics", "collision"],
    constraints: [
      def("physics.collision.enabled", false),
      oneOf("physics.collision.shape", ["box", "capsule", "sphere", "convex_hull", "trimesh"]),
      def("physics.rigidbody.dynamic", true),
      min("physics.rigidbody.mass", 0),
      {
        path: "physics.collision.layer",
        op: "required",
        when: cond("physics.collision.enabled", "eq", true),
      },
      {
        path: "physics.collision.visible",
        op: "set",
        value: false,
        when: cond("physics.collision.enabled", "eq", true),
      },
      {
        path: "physics.collision.convex",
        op: "recommended",
        value: true,
        when: cond("physics.collision.enabled", "eq", true),
      },
    ],
    crossRules: [
      {
        id: "physics.dynamic-trimesh",
        when: [
          cond("physics.collision.enabled", "eq", true),
          cond("physics.collision.shape", "eq", "trimesh"),
          cond("physics.rigidbody.dynamic", "eq", true),
        ],
        forbid: ["physics.rigidbody.dynamic"],
        message:
          "Dynamic rigid bodies must not use triangle-mesh collision. Use a convex hull, box, capsule or sphere.",
      },
    ],
    tasks: [
      {
        id: "collision-author",
        stage: "optimize",
        title: "Author collision proxies",
        when: cond("physics.collision.enabled", "eq", true),
        details:
          "Create simple collision shapes on a dedicated layer, set mass and friction, and verify the asset cannot tunnel at target speed.",
        dependsOn: ["retopology"],
        facets: ["physics"],
      },
    ],
  },
  {
    id: "facet.runtime",
    layer: "facet",
    name: "Runtime facet",
    summary:
      "LOD thresholds, skinning limits, material and memory budgets for real-time use.",
    selector: { all: true },
    facets: ["runtime"],
    tags: ["facet", "runtime", "performance"],
    constraints: [
      min("runtime.lod.count", 1),
      set("runtime.lod.screenSizes", [1, 0.5, 0.25, 0.1]),
      max("runtime.materials", 8),
      max("runtime.drawCalls", 8),
      max("runtime.bones", 256),
      max("runtime.textureMemoryMB", 512),
      min("runtime.targetFps", 30),
      set("runtime.animation.compression", "gpu_friendly"),
      {
        path: "runtime.skinned",
        op: "set",
        value: true,
        when: cond("rig.required", "eq", true),
      },
      rec("runtime.profiling.capture", true, "Attach a frame capture to the asset record."),
    ],
  },
  {
    id: "facet.presentation",
    layer: "facet",
    name: "Presentation facet",
    summary:
      "The asset is also a document: thumbnail, turntable, material preview and neutral lighting.",
    selector: { all: true },
    facets: ["presentation"],
    tags: ["facet", "presentation", "preview"],
    constraints: [
      rec("presentation.thumbnail", true),
      rec("presentation.turntable", true),
      rec("presentation.materialPreview", true),
      set("presentation.background", "neutral"),
      set("presentation.renderer", "pbr_neutral_studio"),
    ],
    tasks: [
      {
        id: "presentation-render",
        stage: "review",
        title: "Render presentation set",
        details:
          "Render a neutral turntable, a beauty shot, a material flat-lay and a 512 px thumbnail.",
        dependsOn: ["material-setup"],
        facets: ["presentation"],
        optional: true,
      },
    ],
  },
  {
    id: "facet.provenance",
    layer: "facet",
    name: "Provenance facet",
    summary:
      "Origin, generator, prompt lineage, human review and licence. AI work is allowed, undisclosed AI work is not.",
    selector: { all: true },
    facets: ["provenance"],
    tags: ["facet", "provenance", "licensing", "ai"],
    constraints: [
      oneOf("provenance.origin", ["human", "ai", "hybrid"]),
      recommend("provenance.license", "rights for the output asset"),
      {
        path: "provenance.aiDisclosure",
        op: "required",
        when: [cond("provenance.origin", "exists"), cond("provenance.origin", "neq", "human")],
      },
      {
        path: "provenance.generator",
        op: "required",
        when: [
          cond("provenance.origin", "exists"),
          cond("provenance.origin", "in", ["ai", "hybrid"]),
        ],
      },
      {
        path: "provenance.prompt",
        op: "required",
        when: cond("provenance.origin", "eq", "ai"),
      },
      {
        path: "provenance.humanReview",
        op: "required",
        when: [
          cond("provenance.origin", "exists"),
          cond("provenance.origin", "in", ["ai", "hybrid"]),
        ],
      },
    ],
    crossRules: [
      {
        id: "provenance.ai-needs-review",
        when: cond("provenance.origin", "in", ["ai", "hybrid"]),
        require: ["provenance.generator", "provenance.humanReview"],
        message:
          "AI-assisted assets need a recorded generator and a named human reviewer before release.",
      },
    ],
    tasks: [
      {
        id: "provenance-audit",
        stage: "review",
        title: "Audit provenance",
        details:
          "Check origin, generator, prompt/reference lineage, human review, licence and checksum. Confirm the output licence covers commercial use.",
        facets: ["provenance"],
      },
    ],
  },
];
