import type { VariationContext } from "../types.js";
import {
  CLOTH_COLORS,
  DYED_HAIR_COLORS,
  EYE_COLORS,
  EYE_SHAPES,
  FABRIC_TYPES,
  FACIAL_HAIR_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  METAL_COLORS,
  EMISSIVE_COLORS,
  SKIN_TONES,
  TEMPERAMENTS,
  WARDROBE_STYLES,
} from "../palettes.js";
import {
  chance,
  clamp,
  familiesOf,
  optional,
  pick,
  put,
  putColor,
  putInt,
  putNumber,
  round,
  span,
  weighted,
} from "./common.js";

const FACE_PARAMETERS: readonly [string, number, number][] = [
  ["length", 0.35, 0.75],
  ["jawWidth", 0.25, 0.8],
  ["chinLength", 0.2, 0.8],
  ["chinWidth", 0.2, 0.75],
  ["cheekboneHeight", 0.25, 0.8],
  ["cheekboneWidth", 0.25, 0.8],
  ["eyeSpacing", 0.35, 0.65],
  ["eyeSize", 0.25, 0.75],
  ["eyeTilt", -0.4, 0.4],
  ["browThickness", 0.2, 0.8],
  ["browHeight", 0.3, 0.7],
  ["noseWidth", 0.2, 0.75],
  ["noseLength", 0.25, 0.75],
  ["noseTip", 0.2, 0.8],
  ["lipUpper", 0.2, 0.75],
  ["lipLower", 0.25, 0.8],
  ["mouthWidth", 0.25, 0.7],
  ["earSize", 0.3, 0.8],
  ["earTilt", -0.3, 0.3],
  ["neckWidth", 0.3, 0.7],
];

const BODY_BUILDS = ["slim", "athletic", "curvy", "stocky", "willowy", "broad"];
const PRESENTATIONS = ["feminine", "masculine", "androgynous", "neutral"];
const IRIS_PATTERNS = ["radial", "collarette", "freckled", "ringed"];

export function generateCharacter(ctx: VariationContext): void {
  const archetype = ctx.archetype.toLowerCase();
  const category = ctx.category.toLowerCase();
  if (
    archetype.includes("mechanical") ||
    archetype.includes("robot") ||
    archetype.includes("android") ||
    category.includes("robot") ||
    category.includes("android") ||
    category.includes("mechanical")
  ) {
    mechanicalCharacter(ctx);
    return;
  }
  humanoidCharacter(ctx);
}

function humanoidCharacter(ctx: VariationContext): void {
  const age = putInt(ctx, "identity.age", 18, 68, "apparent human age");
  const presentation = pick(ctx, PRESENTATIONS);
  put(ctx, "identity.presentation", presentation);
  put(ctx, "identity.temperament", pick(ctx, TEMPERAMENTS));

  const skin = pick(ctx, SKIN_TONES);
  putColor(ctx, "skin.tone", skin.value, "appearance.skin.tone");
  put(ctx, "appearance.skin.melanin", skin.melanin, "melanin 0..1, not an ethnicity label");
  put(ctx, "appearance.skin.undertone", skin.undertone);
  putNumber(ctx, "appearance.skin.roughness", 0.35, 0.62);
  putNumber(ctx, "appearance.skin.sss", 0.3, 0.8);
  putNumber(ctx, "appearance.skin.oiliness", 0.25, 0.8);
  putNumber(ctx, "appearance.skin.texture", 0.3, 0.8);
  put(
    ctx,
    "appearance.skin.wrinkleAmount",
    round(clamp((age - 25) / 50 + span(ctx, 0, 0.15), 0, 1)),
  );
  const freckles = optional(ctx, 0.35) ? round(span(ctx, 0.1, 0.85)) : 0;
  put(ctx, "appearance.skin.freckles", freckles);

  const gray = clamp(((age - 30) / 45) * span(ctx, 0.2, 1), 0, 1);
  const hairColor = chance(ctx, 0.22)
    ? pick(ctx, DYED_HAIR_COLORS)
    : pick(ctx, HAIR_COLORS);
  putColor(ctx, "hair.color", hairColor, "appearance.hair.color");
  put(ctx, "appearance.hair.gray", round(gray));
  put(ctx, "appearance.hair.style", pick(ctx, HAIR_STYLES));
  putNumber(ctx, "appearance.hair.length", 0, 1);
  putNumber(ctx, "appearance.hair.density", 0.3, 0.95);
  putNumber(ctx, "appearance.hair.curl", 0, 1);
  putNumber(ctx, "appearance.hair.frizz", 0, 0.45);
  if (optional(ctx, 0.4)) {
    put(ctx, "appearance.hair.facialStyle", pick(ctx, FACIAL_HAIR_STYLES));
  } else {
    put(ctx, "appearance.hair.facialStyle", "clean");
  }

  const eyeColor = weighted(
    ctx,
    EYE_COLORS.map((entry) => ({ value: entry.value, weight: entry.weight })),
  );
  putColor(ctx, "eyes.color", eyeColor, "appearance.eyes.color");
  put(ctx, "appearance.eyes.shape", pick(ctx, EYE_SHAPES));
  put(ctx, "appearance.eyes.irisPattern", pick(ctx, IRIS_PATTERNS));
  putNumber(ctx, "appearance.eyes.catchlight", 0.4, 0.95);

  for (const [name, min, max] of FACE_PARAMETERS) {
    putNumber(ctx, `identity.face.${name}`, min, max);
  }
  putNumber(ctx, "identity.face.asymmetry", 0, 0.12);
  putNumber(ctx, "identity.face.symmetryBias", -1, 1);

  putInt(ctx, "identity.body.heightCm", 150, 205);
  put(ctx, "identity.body.build", pick(ctx, BODY_BUILDS));
  putNumber(ctx, "identity.body.shoulderWidth", 0.3, 0.8);
  putNumber(ctx, "identity.body.hipWidth", 0.3, 0.8);
  putNumber(ctx, "identity.body.limbLength", 0.35, 0.7);
  putNumber(ctx, "identity.body.muscle", 0.2, 0.8);
  putNumber(ctx, "identity.body.bodyFat", 0.15, 0.7);
  putNumber(ctx, "identity.body.handSize", 0.3, 0.7);
  putNumber(ctx, "identity.body.footSize", 0.3, 0.7);

  const wardrobe = ctx.random.shuffle(CLOTH_COLORS).slice(0, 3) as [string, string, string];
  putColor(ctx, "wardrobe.primary", wardrobe[0], "appearance.wardrobe.primary");
  putColor(ctx, "wardrobe.secondary", wardrobe[1], "appearance.wardrobe.secondary");
  putColor(ctx, "wardrobe.accent", wardrobe[2], "appearance.wardrobe.accent");
  put(ctx, "appearance.wardrobe.palette", wardrobe);
  put(ctx, "appearance.wardrobe.style", pick(ctx, WARDROBE_STYLES));
  put(ctx, "appearance.wardrobe.fabric", pick(ctx, FABRIC_TYPES));
  putNumber(ctx, "appearance.wardrobe.wear", 0, 0.65);

  const families = familiesOf(ctx);
  if (families.has("cloth")) {
    ctx.writer.material("cloth", {
      color: wardrobe[0],
      roughness: round(span(ctx, 0.55, 0.9)),
      pattern: pick(ctx, ["plain", "twill", "knit", "denim", "satin"]),
      wear: round(span(ctx, 0, 0.6)),
    });
  }
  if (families.has("skin")) {
    ctx.writer.material("skin", {
      color: skin.value,
      roughness: round(span(ctx, 0.35, 0.62)),
      pattern: "pores",
    });
  }
  if (families.has("hair")) {
    ctx.writer.material("hair", {
      color: hairColor,
      roughness: round(span(ctx, 0.25, 0.55)),
      pattern: "anisotropic",
    });
  }

  if (freckles > 0) {
    ctx.writer.mark("freckles");
  }
  if (optional(ctx, 0.25)) {
    ctx.writer.mark("mole");
    put(ctx, "appearance.marks.mole", pick(ctx, ["cheek", "jaw", "shoulder", "neck"]));
  }
  if (optional(ctx, 0.18)) {
    ctx.writer.mark("scar");
    put(ctx, "appearance.marks.scar", pick(ctx, ["brow", "lip", "hand", "arm", "chin"]));
    putNumber(ctx, "appearance.marks.scarIntensity", 0.2, 0.8);
  }
  if (optional(ctx, 0.2)) {
    ctx.writer.mark("tattoo");
    put(ctx, "appearance.tattoo.motif", pick(ctx, ["botanical", "geometric", "script", "animal", "abstract"]));
    putNumber(ctx, "appearance.tattoo.coverage", 0.05, 0.45);
  }
  if (optional(ctx, 0.06)) {
    ctx.writer.mark("vitiligo");
    putNumber(ctx, "appearance.skin.vitiligo", 0.1, 0.5);
  }
  if (optional(ctx, 0.22)) {
    ctx.writer.mark("glasses");
    put(ctx, "appearance.accessories.glasses", pick(ctx, ["round", "square", "aviator", "cat_eye"]));
  }
  if (optional(ctx, 0.18)) {
    ctx.writer.mark("earrings");
  }
  if (optional(ctx, 0.15)) {
    ctx.writer.mark("piercings");
    put(ctx, "appearance.accessories.piercings", pick(ctx, ["nose", "brow", "lip", "ears"]));
  }
  if (optional(ctx, 0.12)) {
    ctx.writer.mark("hat");
    put(ctx, "appearance.accessories.hat", pick(ctx, ["cap", "beanie", "wide_brim", "hood"]));
  }
}

function mechanicalCharacter(ctx: VariationContext): void {
  const metals = ctx.random.shuffle(METAL_COLORS);
  const primary = metals[0] as string;
  const secondary = metals[1] as string;
  const accent = metals[2] as string;
  const emissive = pick(ctx, EMISSIVE_COLORS);

  put(ctx, "identity.family", "mechanical");
  put(ctx, "identity.temperament", pick(ctx, TEMPERAMENTS));
  putColor(ctx, "metal.primary", primary, "appearance.metal.primary");
  putColor(ctx, "metal.secondary", secondary, "appearance.metal.secondary");
  putColor(ctx, "metal.accent", accent, "appearance.metal.accent");
  putColor(ctx, "emissive", emissive, "appearance.emissive.color");
  put(ctx, "appearance.finish", pick(ctx, ["brushed", "polished", "cast", "painted", "galvanized"]));
  put(ctx, "appearance.condition", pick(ctx, ["factory_new", "field_used", "battered", "restored"]));
  putNumber(ctx, "appearance.wear", 0, 0.85);
  putNumber(ctx, "appearance.rust", 0, 0.6);
  putNumber(ctx, "appearance.dirt", 0, 0.5);
  put(ctx, "appearance.panelLines", true);
  put(ctx, "appearance.decalMotif", pick(ctx, ["none", "unit_markings", "hazard_stripes", "serial", "tribal"]));
  putNumber(ctx, "appearance.emissiveIntensity", 0.2, 1);

  ctx.writer.material("metal", {
    color: primary,
    roughness: round(span(ctx, 0.2, 0.65)),
    metalness: 1,
    pattern: pick(ctx, ["brushed", "scratched", "pitted", "clean"]),
    wear: round(span(ctx, 0, 0.8)),
  });
  ctx.writer.material("emissive", { color: emissive, roughness: 0.2 });
  ctx.writer.mark("panel_lines");
  if (optional(ctx, 0.4)) ctx.writer.mark("rust");
  if (optional(ctx, 0.3)) ctx.writer.mark("decals");
}
