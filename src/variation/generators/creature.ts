import type { VariationContext } from "../types.js";
import { CREATURE_PALETTES, EYE_COLORS, PATTERNS, TEMPERAMENTS } from "../palettes.js";
import {
  chance,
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

const SIZE_CLASSES = ["small", "medium", "large", "titan"] as const;
const SIZE_LENGTH: Record<(typeof SIZE_CLASSES)[number], [number, number]> = {
  small: [20, 80],
  medium: [80, 200],
  large: [200, 400],
  titan: [400, 800],
};

export function generateCreature(ctx: VariationContext): void {
  const families = new Set(
    Array.isArray(ctx.resolved.flat["surface.material.families"])
      ? (ctx.resolved.flat["surface.material.families"] as string[])
      : [],
  );
  const palette = pick(ctx, CREATURE_PALETTES);
  const sizeClass = weighted(ctx, [
    { value: "small", weight: 2 },
    { value: "medium", weight: 4 },
    { value: "large", weight: 3 },
    { value: "titan", weight: 1 },
  ]) as (typeof SIZE_CLASSES)[number];
  const [minLength, maxLength] = SIZE_LENGTH[sizeClass];

  put(ctx, "identity.creature.sizeClass", sizeClass);
  putInt(ctx, "identity.creature.bodyLengthCm", minLength, maxLength);
  put(ctx, "identity.creature.diet", pick(ctx, ["herbivore", "omnivore", "carnivore"]));
  put(ctx, "identity.creature.activityCycle", pick(ctx, ["diurnal", "nocturnal", "crepuscular"]));
  put(ctx, "identity.creature.social", pick(ctx, ["solitary", "pair", "pack", "herd", "swarm"]));
  put(ctx, "identity.temperament", pick(ctx, TEMPERAMENTS));

  putColor(ctx, "creature.primary", palette.primary, "appearance.colors.primary");
  putColor(ctx, "creature.secondary", palette.secondary, "appearance.colors.secondary");
  putColor(ctx, "creature.accent", palette.accent, "appearance.colors.accent");
  const eyeColor = chance(ctx, 0.7)
    ? palette.eye
    : weighted(
        ctx,
        EYE_COLORS.map((entry) => ({ value: entry.value, weight: entry.weight })),
      );
  putColor(ctx, "creature.eye", eyeColor, "appearance.colors.eye");
  put(ctx, "appearance.pattern", pick(ctx, PATTERNS));
  putNumber(ctx, "appearance.patternContrast", 0, 0.8);
  putNumber(ctx, "appearance.patternScale", 0.2, 1);

  if (families.has("fur")) {
    putNumber(ctx, "appearance.fur.length", 0.1, 1);
    putNumber(ctx, "appearance.fur.density", 0.35, 0.95);
    putNumber(ctx, "appearance.fur.guardLength", 0.1, 0.8);
    putColor(ctx, "fur.undercoat", palette.secondary, "appearance.fur.undercoatColor");
    ctx.writer.material("fur", {
      color: palette.primary,
      roughness: round(span(ctx, 0.45, 0.8)),
      pattern: pick(ctx, PATTERNS),
    });
  }

  if (families.has("feathers")) {
    putNumber(ctx, "appearance.feathers.length", 0.2, 1);
    putNumber(ctx, "appearance.feathers.iridescence", 0, 0.7);
    put(ctx, "appearance.feathers.crest", pick(ctx, ["none", "crown", "plume", "spike"]));
    putColor(ctx, "feathers.crest", palette.accent, "appearance.feathers.crestColor");
    putNumber(ctx, "appearance.wingspanCm", 40, 1200);
    ctx.writer.material("feathers", {
      color: palette.primary,
      roughness: round(span(ctx, 0.3, 0.65)),
      pattern: pick(ctx, PATTERNS),
    });
  }

  if (families.has("scales")) {
    putNumber(ctx, "appearance.scales.size", 0.1, 0.8);
    putNumber(ctx, "appearance.scales.iridescence", 0, 0.8);
    putColor(ctx, "scales.belly", palette.secondary, "appearance.scales.bellyColor");
    ctx.writer.material("keratin", {
      color: palette.primary,
      roughness: round(span(ctx, 0.2, 0.6)),
      pattern: pick(ctx, PATTERNS),
    });
  }

  if (families.has("horns") || families.has("claws") || families.has("beak")) {
    put(ctx, "appearance.keratin.shape", pick(ctx, ["curved", "straight", "branched", "spiral", "ridged"]));
    putColor(ctx, "keratin", palette.accent, "appearance.keratin.color");
    putNumber(ctx, "appearance.keratin.wear", 0, 0.7);
  }

  if (optional(ctx, 0.22)) {
    ctx.writer.mark("bioluminescence");
    putColor(ctx, "creature.glow", pick(ctx, ["#5ad8ff", "#5affa8", "#d85aff", "#ffd05a"]), "appearance.glow.color");
    putNumber(ctx, "appearance.glow.intensity", 0.1, 0.9);
  }
  if (optional(ctx, 0.35)) {
    ctx.writer.mark("scars");
    putNumber(ctx, "appearance.marks.scarIntensity", 0.1, 0.7);
  }
  if (optional(ctx, 0.2)) {
    ctx.writer.mark("asymmetric_markings");
  }
}
