import type { Envelope, ResolvedLattice } from "./types.js";
import { asArray, isPlainObject } from "./util.js";

export interface DetailLayer {
  id: string;
  family: string;
  band: string;
  target: string;
  blend: string;
  opacity: number;
  mask?: string;
  source: string;
  notes?: string;
}

export interface TextureMapPlan {
  map: string;
  colorSpace: "srgb" | "linear";
  channels?: string;
  packedInto?: string;
  required: boolean;
  source: string;
}

export interface GroomingPlan {
  kinds: string[];
  modes: Record<string, string | undefined>;
  strandMaps: string[];
  notes: string[];
}

export interface TextureCheck {
  id: string;
  severity: "error" | "warning" | "info";
  message: string;
  family?: string;
  path?: string;
}

export interface TexturePlan {
  families: string[];
  resolution: {
    value?: number;
    max?: number;
    allowed?: readonly unknown[];
  };
  texelDensity: {
    min?: number;
    max?: number;
  };
  maps: TextureMapPlan[];
  layers: DetailLayer[];
  grooming?: GroomingPlan;
  shaderModels: string[];
  checks: TextureCheck[];
  summary: string;
}

const SRGB_MAPS = new Set(["baseColor", "emissive", "sss", "iris", "foam"]);
const CHANNELS: Record<string, string> = {
  baseColor: "RGB",
  normal: "RGB",
  roughness: "G (ORM)",
  metallic: "B (ORM)",
  ao: "R (ORM)",
  height: "G",
  opacity: "A",
  anisotropy: "RG",
  flow: "RG",
  direction: "RG",
  sss: "RGB",
  thickness: "G",
  curvature: "R",
  mask: "R",
  emissive: "RGB",
  splat: "RGBA",
  foam: "R",
  depth: "R",
  smudge: "R",
  cornea: "R",
  tearline: "R",
  iris: "RGB",
  id: "RGB",
  sheen: "R",
  length: "R",
};
const PACKED_INTO: Record<string, string> = {
  roughness: "ORM",
  metallic: "ORM",
  ao: "ORM",
};
const FAMILY_ALIASES: Record<string, string> = {
  claws: "keratin",
  beak: "keratin",
  horns: "keratin",
  scales: "keratin",
};

function strings(value: unknown): string[] {
  return asArray(value).filter((item): item is string => typeof item === "string");
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function numberValue(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function envelope(resolved: ResolvedLattice, path: string): Envelope | undefined {
  return resolved.envelopes[path];
}

function recipeFamily(family: string): string {
  return FAMILY_ALIASES[family] ?? family;
}

function readLayers(
  value: unknown,
  checks: TextureCheck[],
): DetailLayer[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    checks.push({
      id: "texture.detail-stack-not-array",
      severity: "error",
      message: "surface.detail.stack must be an array of detail layers.",
      path: "surface.detail.stack",
    });
    return [];
  }

  const layers: DetailLayer[] = [];
  const seen = new Set<string>();
  value.forEach((raw, index) => {
    if (!isPlainObject(raw)) {
      checks.push({
        id: "texture.detail-layer-invalid",
        severity: "error",
        message: `Detail layer ${index} is not an object.`,
        path: "surface.detail.stack",
      });
      return;
    }
    const id = stringValue(raw.id) ?? `layer.${index}`;
    const layer: DetailLayer = {
      id,
      family: stringValue(raw.family) ?? "unknown",
      band: stringValue(raw.band) ?? "unknown",
      target: stringValue(raw.target) ?? "unknown",
      blend: stringValue(raw.blend) ?? "normal",
      opacity: numberValue(raw.opacity) ?? 1,
      mask: stringValue(raw.mask),
      source: stringValue(raw.source) ?? "unknown",
      notes: stringValue(raw.notes),
    };
    if (seen.has(id)) {
      checks.push({
        id: "texture.duplicate-layer",
        severity: "warning",
        message: `Detail layer id "${id}" is used more than once.`,
        family: layer.family,
      });
    }
    seen.add(id);
    if (!["macro", "meso", "micro"].includes(layer.band)) {
      checks.push({
        id: "texture.unknown-band",
        severity: "warning",
        message: `Detail layer "${id}" has unknown frequency band "${layer.band}".`,
        family: layer.family,
      });
    }
    if (layer.opacity < 0 || layer.opacity > 1) {
      checks.push({
        id: "texture.opacity-out-of-range",
        severity: "error",
        message: `Detail layer "${id}" opacity must be between 0 and 1.`,
        family: layer.family,
      });
    }
    layers.push(layer);
  });
  return layers;
}

function buildMaps(
  required: string[],
  channelPacking: string | undefined,
): TextureMapPlan[] {
  const unique = [...new Set(required)];
  return unique.map((map) => ({
    map,
    colorSpace: SRGB_MAPS.has(map) ? "srgb" : "linear",
    channels: CHANNELS[map],
    packedInto: channelPacking === "ORM" ? PACKED_INTO[map] : undefined,
    required: true,
    source: ["normal", "height", "ao", "curvature", "thickness"].includes(map)
      ? "bake"
      : ["opacity", "flow", "direction", "mask", "id"].includes(map)
        ? "author"
        : "author_or_bake",
  }));
}

function buildGrooming(
  families: string[],
  flat: Record<string, unknown>,
  maps: TextureMapPlan[],
): GroomingPlan | undefined {
  const kinds = families.filter((family) => ["hair", "fur", "feathers"].includes(family));
  if (kinds.length === 0) return undefined;

  const modes: Record<string, string | undefined> = {};
  for (const kind of kinds) {
    modes[kind] = stringValue(flat[`surface.${kind}.mode`]);
  }

  const strandMaps = [
    ...new Set(
      maps
        .map((map) => map.map)
        .filter((map) => ["opacity", "anisotropy", "flow", "direction", "length"].includes(map)),
    ),
  ];

  const notes: string[] = [];
  if (kinds.includes("hair")) {
    notes.push(
      "Keep the anisotropy tangent aligned to the strand. Test rim light and alpha coverage.",
    );
  }
  if (kinds.includes("fur")) {
    notes.push(
      "Separate undercoat and guard hairs, paint a body flow map and check shell LOD popping.",
    );
  }
  if (kinds.includes("feathers")) {
    notes.push(
      "Lay feathers by wing region, align anisotropy to the barb and match opacity at LOD transitions.",
    );
  }

  return { kinds, modes, strandMaps, notes };
}

function assess(
  plan: Omit<TexturePlan, "checks" | "summary">,
  flat: Record<string, unknown>,
  platform: string | undefined,
): TextureCheck[] {
  const checks: TextureCheck[] = [];
  const add = (
    id: string,
    severity: TextureCheck["severity"],
    message: string,
    family?: string,
    path?: string,
  ): void => {
    checks.push({ id, severity, message, family, path });
  };

  const { families, maps, layers, grooming, shaderModels, resolution, texelDensity } = plan;
  const mapNames = new Set(maps.map((map) => map.map));

  for (const family of families) {
    const recipe = recipeFamily(family);
    if (!layers.some((layer) => layer.family === recipe)) {
      add(
        "texture.family-without-detail",
        "warning",
        `Material family "${family}" has no detail layers. Add a recipe or remove it from surface.material.families.`,
        family,
      );
    }
  }

  if (families.includes("skin") && !mapNames.has("sss")) {
    add("texture.skin-without-sss", "error", "Skin needs a subsurface map and profile.", "skin");
  }
  for (const family of ["hair", "fur", "feathers"]) {
    if (families.includes(family) && !mapNames.has("opacity")) {
      add(
        "texture.grooming-without-opacity",
        "error",
        `${family} needs an opacity map for strand or card coverage.`,
        family,
      );
    }
  }

  if (grooming && grooming.strandMaps.length === 0) {
    add(
      "texture.grooming-without-strand-maps",
      "warning",
      "Grooming is present but no strand maps are required.",
    );
  }

  if (families.length > 0 && !layers.some((layer) => layer.band === "micro")) {
    add(
      "texture.no-micro-detail",
      "warning",
      "No micro detail layer. Realism usually needs at least one high-frequency layer.",
    );
  }

  if (mapNames.has("normal") && flat["geometry.tangents.present"] !== true) {
    add(
      "texture.normal-without-tangents",
      "warning",
      "Normal maps are required but tangents are not present.",
      undefined,
      "geometry.tangents.present",
    );
  }

  if (
    platform &&
    ["mobile", "vr", "web"].includes(platform) &&
    (resolution.max ?? resolution.value ?? 0) > 2048
  ) {
    add(
      "texture.resolution-over-platform",
      "warning",
      `Texture resolution exceeds 2048 on ${platform}.`,
      undefined,
      "surface.texture.resolution",
    );
  }

  if (texelDensity.min !== undefined && texelDensity.min < 128) {
    add(
      "texture.low-texel-density",
      "warning",
      `Texel density minimum ${texelDensity.min} is below 128 px/m.`,
      undefined,
      "surface.texelDensity",
    );
  }

  if (shaderModels.some((model) => model.includes("anisotropic")) && !mapNames.has("anisotropy")) {
    add(
      "texture.anisotropy-without-map",
      "warning",
      "An anisotropic shader is used without an anisotropy map.",
    );
  }

  if (families.length > 0 && maps.length === 0) {
    add("texture.no-maps", "warning", "Materials are declared but no texture maps are required.");
  }

  if (mapNames.has("roughness") || mapNames.has("metallic") || mapNames.has("ao")) {
    for (const map of ["roughness", "metallic", "ao"]) {
      if (!mapNames.has(map)) {
        add(
          "texture.incomplete-orm",
          "warning",
          `ORM packing is requested but "${map}" is missing.`,
        );
      }
    }
  }

  if (resolution.max !== undefined && resolution.allowed && resolution.allowed.length > 0) {
    if (!resolution.allowed.some((allowed) => allowed === resolution.max)) {
      add(
        "texture.resolution-max-not-allowed",
        "warning",
        `Resolution max ${resolution.max} is not in the allowed set.`,
        undefined,
        "surface.texture.resolution",
      );
    }
  }

  return checks;
}

export function buildTexturePlan(resolved: ResolvedLattice): TexturePlan {
  const { flat } = resolved;
  const families = [...new Set(strings(flat["surface.material.families"]))];
  const mapsRequired = strings(flat["surface.maps.required"]);
  const channelPacking = stringValue(flat["surface.export.channelPacking"]);
  const maps = buildMaps(mapsRequired, channelPacking);
  const layerChecks: TextureCheck[] = [];
  const bandRank: Record<string, number> = { macro: 0, meso: 1, micro: 2 };
  const layers = readLayers(flat["surface.detail.stack"], layerChecks).sort(
    (a, b) =>
      (bandRank[a.band] ?? 9) - (bandRank[b.band] ?? 9) ||
      a.family.localeCompare(b.family) ||
      a.id.localeCompare(b.id),
  );
  const grooming = buildGrooming(families, flat, maps);
  const shaderModels = [...new Set(strings(flat["surface.shader.models"]))];

  const resolutionEnvelope = envelope(resolved, "surface.texture.resolution");
  const texelEnvelope = envelope(resolved, "surface.texelDensity");
  const allowedResolution = resolutionEnvelope?.allowed?.filter(
    (value) =>
      typeof value !== "number" ||
      resolutionEnvelope.max === undefined ||
      value <= resolutionEnvelope.max,
  );

  const base = {
    families,
    resolution: {
      value: numberValue(flat["surface.texture.resolution"]),
      max: resolutionEnvelope?.max,
      allowed: allowedResolution,
    },
    texelDensity: {
      min: texelEnvelope?.min,
      max: texelEnvelope?.max,
    },
    maps,
    layers,
    grooming,
    shaderModels,
  };

  const checks = [...layerChecks, ...assess(base, flat, resolved.request.platform)];
  return {
    ...base,
    checks,
    summary:
      `${families.length} material families, ${maps.length} maps, ${layers.length} detail layers` +
      (grooming ? `, ${grooming.kinds.join("/")} grooming` : "") +
      ".",
  };
}

function formatValue(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function renderTexturePlan(plan: TexturePlan): string {
  const lines: string[] = [];
  lines.push("# Texture plan");
  lines.push("");
  lines.push(plan.summary);
  lines.push("");

  lines.push("## Target");
  lines.push("");
  lines.push(`- Material families: ${plan.families.length ? plan.families.map((f) => `\`${f}\``).join(", ") : "none"}`);
  const resolution = [
    plan.resolution.value !== undefined ? `value ${plan.resolution.value}` : undefined,
    plan.resolution.max !== undefined ? `max ${plan.resolution.max}` : undefined,
    plan.resolution.allowed ? `allowed ${plan.resolution.allowed.map(formatValue).join(", ")}` : undefined,
  ].filter(Boolean);
  lines.push(`- Texture resolution: ${resolution.length ? resolution.join("; ") : "open"}`);
  const density = [
    plan.texelDensity.min !== undefined ? `min ${plan.texelDensity.min}` : undefined,
    plan.texelDensity.max !== undefined ? `max ${plan.texelDensity.max}` : undefined,
  ].filter(Boolean);
  lines.push(`- Texel density: ${density.length ? density.join("; ") : "open"} px/m`);
  lines.push(
    `- Shader models: ${plan.shaderModels.length ? plan.shaderModels.map((model) => `\`${model}\``).join(", ") : "none"}`,
  );
  lines.push("");

  lines.push("## Maps");
  lines.push("");
  if (plan.maps.length === 0) {
    lines.push("No maps required.");
  } else {
    lines.push("| Map | Colour space | Channels | Packed into | Source |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const map of plan.maps) {
      lines.push(
        `| \`${map.map}\` | ${map.colorSpace} | ${map.channels ?? "-"} | ${map.packedInto ?? "-"} | ${map.source} |`,
      );
    }
  }
  lines.push("");

  lines.push("## Detail stack");
  lines.push("");
  if (plan.layers.length === 0) {
    lines.push("No detail layers.");
  } else {
    const families = [...new Set(plan.layers.map((layer) => layer.family))].sort();
    for (const family of families) {
      lines.push(`### ${family}`);
      lines.push("");
      lines.push("| Layer | Band | Target | Blend | Opacity | Mask | Source |");
      lines.push("| --- | --- | --- | --- | ---: | --- | --- |");
      for (const layer of plan.layers.filter((item) => item.family === family)) {
        lines.push(
          `| \`${layer.id}\` | ${layer.band} | ${layer.target} | ${layer.blend} | ${layer.opacity} | ${layer.mask ?? "-"} | ${layer.source} |`,
        );
      }
      lines.push("");
    }
  }

  if (plan.grooming) {
    lines.push("## Grooming");
    lines.push("");
    lines.push(`- Kinds: ${plan.grooming.kinds.map((kind) => `\`${kind}\``).join(", ")}`);
    for (const [kind, mode] of Object.entries(plan.grooming.modes)) {
      lines.push(`- ${kind} mode: ${mode ?? "open"}`);
    }
    lines.push(
      `- Strand maps: ${plan.grooming.strandMaps.length ? plan.grooming.strandMaps.map((map) => `\`${map}\``).join(", ") : "none"}`,
    );
    for (const note of plan.grooming.notes) lines.push(`- ${note}`);
    lines.push("");
  }

  lines.push("## Checks");
  lines.push("");
  if (plan.checks.length === 0) {
    lines.push("No texture checks.");
  } else {
    for (const check of plan.checks) {
      lines.push(
        `- **${check.severity}** \`${check.id}\`: ${check.message}` +
          (check.family ? ` _(${check.family})_` : "") +
          (check.path ? ` _(${check.path})_` : ""),
      );
    }
  }
  lines.push("");

  return lines.join("\n");
}
