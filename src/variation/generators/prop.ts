import type { VariationContext } from "../types.js";
import {
  CLOTH_COLORS,
  EMISSIVE_COLORS,
  LEATHER_TONES,
  METAL_COLORS,
  WOOD_TONES,
} from "../palettes.js";
import {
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

export function generateProp(ctx: VariationContext): void {
  const families = familiesOf(ctx);
  const category = ctx.category.toLowerCase();
  const archetype = ctx.archetype.toLowerCase();
  const condition = weighted(ctx, [
    { value: "pristine", weight: 1 },
    { value: "used", weight: 3 },
    { value: "worn", weight: 3 },
    { value: "battered", weight: 1.5 },
    { value: "restored", weight: 1 },
  ]);

  put(ctx, "appearance.condition", condition);
  putInt(ctx, "appearance.ageYears", 0, 80);
  putNumber(ctx, "appearance.wear", 0, 0.85);
  putNumber(ctx, "appearance.dirt", 0, 0.7);
  putNumber(ctx, "appearance.rust", 0, 0.65);
  put(ctx, "identity.serial", `LAT-${ctx.random.int(1000, 9999)}`);
  put(ctx, "appearance.paint.finish", pick(ctx, ["matte", "satin", "gloss", "metallic", "pearlescent"]));
  put(ctx, "appearance.decalMotif", pick(ctx, ["none", "unit", "hazard", "floral", "geometric", "serial"]));

  const metal = pick(ctx, METAL_COLORS);
  const cloth = pick(ctx, CLOTH_COLORS);
  const accent = pick(ctx, EMISSIVE_COLORS);
  putColor(ctx, "prop.primary", metal, "appearance.colors.primary");
  putColor(ctx, "prop.secondary", cloth, "appearance.colors.secondary");
  putColor(ctx, "prop.accent", accent, "appearance.colors.accent");

  if (
    category.includes("weapon") ||
    archetype.includes("weapon") ||
    category.includes("gun") ||
    category.includes("sword")
  ) {
    putColor(ctx, "weapon.grip", pick(ctx, CLOTH_COLORS), "appearance.weapon.gripColor");
    put(ctx, "appearance.weapon.camo", pick(ctx, ["none", "woodland", "desert", "urban", "sci-fi", "hunter"]));
    putColor(ctx, "weapon.emissive", accent, "appearance.weapon.emissiveColor");
    put(ctx, "appearance.weapon.magazineVariant", pick(ctx, ["standard", "extended", "drum", "energy_cell"]));
    put(ctx, "appearance.weapon.barrelFinish", pick(ctx, ["blued", "chrome", "ceramic", "parkerized"]));
  } else if (category.includes("furniture") || archetype.includes("furniture")) {
    const wood = pick(ctx, WOOD_TONES);
    const upholstery = pick(ctx, CLOTH_COLORS);
    putColor(ctx, "furniture.wood", wood, "appearance.furniture.woodTone");
    putColor(ctx, "furniture.upholstery", upholstery, "appearance.furniture.upholsteryColor");
    put(ctx, "appearance.furniture.upholsteryPattern", pick(ctx, ["plain", "stripe", "floral", "geometric", "tufted"]));
    put(ctx, "appearance.furniture.metalFinish", pick(ctx, ["brass", "steel", "blackened", "copper"]));
  } else if (category.includes("hero") || archetype.includes("hero")) {
    put(ctx, "appearance.artifact.inlay", pick(ctx, ["gold", "silver", "bone", "crystal", "copper"]));
    putColor(ctx, "artifact.glow", accent, "appearance.artifact.glowColor");
    put(ctx, "appearance.artifact.engraving", pick(ctx, ["none", "runes", "botanical", "geometric", "story"]));
    putNumber(ctx, "appearance.artifact.patina", 0, 0.7);
  }

  if (families.has("metal")) {
    ctx.writer.material("metal", {
      color: metal,
      roughness: round(span(ctx, 0.15, 0.6)),
      metalness: 1,
      pattern: pick(ctx, ["brushed", "scratched", "pitted", "clean"]),
      wear: round(span(ctx, 0, 0.8)),
    });
  }
  if (families.has("wood")) {
    ctx.writer.material("wood", {
      color: pick(ctx, WOOD_TONES),
      roughness: round(span(ctx, 0.4, 0.8)),
      pattern: "grain",
    });
  }
  if (families.has("leather")) {
    ctx.writer.material("leather", {
      color: pick(ctx, LEATHER_TONES),
      roughness: round(span(ctx, 0.3, 0.7)),
      pattern: pick(ctx, ["pebbled", "smooth", "suede", "patent"]),
    });
  }
  if (families.has("cloth")) {
    ctx.writer.material("cloth", {
      color: cloth,
      roughness: round(span(ctx, 0.55, 0.9)),
      pattern: pick(ctx, ["plain", "twill", "knit", "denim", "satin"]),
    });
  }
  if (families.has("glass")) {
    ctx.writer.material("glass", {
      color: pick(ctx, ["#d8e8f0", "#c8d8d0", "#e8e0d0", "#8a9aa0"]),
      roughness: round(span(ctx, 0.02, 0.2)),
    });
  }
  if (families.has("emissive")) {
    ctx.writer.material("emissive", {
      color: accent,
      roughness: 0.2,
    });
  }

  if (optional(ctx, 0.45)) ctx.writer.mark("scratches");
  if (optional(ctx, 0.25)) ctx.writer.mark("rust");
  if (optional(ctx, 0.35)) ctx.writer.mark("decals");
  if (optional(ctx, 0.2)) ctx.writer.mark("chipped_paint");
}
