import type { VariationContext } from "../types.js";
import {
  CLOTH_COLORS,
  EMISSIVE_COLORS,
  METAL_COLORS,
  STONE_TONES,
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
} from "./common.js";

export function generateArchitecture(ctx: VariationContext): void {
  const families = familiesOf(ctx);
  const context = String(ctx.resolved.flat["architecture.context"] ?? ctx.category).toLowerCase();

  put(ctx, "identity.architecture.era", pick(ctx, ["medieval", "industrial", "colonial", "gothic", "modern", "brutalist", "sci-fi"]));
  put(ctx, "identity.architecture.condition", pick(ctx, ["pristine", "maintained", "weathered", "ruined", "restored"]));
  putInt(ctx, "appearance.ageYears", 0, 400);
  putNumber(ctx, "appearance.weathering", 0, 0.95);
  putNumber(ctx, "appearance.grime", 0, 0.85);

  const stone = pick(ctx, STONE_TONES);
  const wood = pick(ctx, WOOD_TONES);
  const metal = pick(ctx, METAL_COLORS);
  const glow = pick(ctx, EMISSIVE_COLORS);

  putColor(ctx, "architecture.stone", stone, "appearance.architecture.stoneColor");
  putColor(ctx, "architecture.wood", wood, "appearance.architecture.woodColor");
  putColor(ctx, "architecture.metal", metal, "appearance.architecture.metalColor");
  putColor(ctx, "architecture.glow", glow, "appearance.architecture.windowGlow");
  putColor(ctx, "architecture.signage", pick(ctx, EMISSIVE_COLORS), "appearance.architecture.signageColor");

  if (context.includes("interior") || context.includes("room") || context.includes("dungeon")) {
    putColor(ctx, "interior.wall", pick(ctx, STONE_TONES), "appearance.interior.wallColor");
    putColor(ctx, "interior.floor", pick(ctx, WOOD_TONES), "appearance.interior.floorColor");
    putColor(ctx, "interior.ceiling", pick(ctx, STONE_TONES), "appearance.interior.ceilingColor");
    putColor(ctx, "interior.fabric", pick(ctx, CLOTH_COLORS), "appearance.interior.fabricColor");
    putNumber(ctx, "appearance.interior.lightTemperature", 1800, 6500);
    putNumber(ctx, "appearance.interior.occupancy", 0, 1);
    putNumber(ctx, "appearance.interior.dust", 0, 0.8);
  } else if (context.includes("modular") || context.includes("kit")) {
    putColor(ctx, "kit.trim", pick(ctx, WOOD_TONES), "appearance.kit.trimColor");
    putColor(ctx, "kit.stone", pick(ctx, STONE_TONES), "appearance.kit.stoneColor");
    put(ctx, "appearance.kit.style", pick(ctx, ["classical", "industrial", "gothic", "brutalist", "fantasy"]));
    putNumber(ctx, "appearance.kit.grime", 0, 0.75);
  } else {
    putColor(ctx, "building.facade", pick(ctx, STONE_TONES), "appearance.building.facadeColor");
    putColor(ctx, "building.roof", pick(ctx, ["#3a3a38", "#5a3a2a", "#6a5a4a", "#2a3a4a"]), "appearance.building.roofColor");
    putColor(ctx, "building.trim", pick(ctx, WOOD_TONES), "appearance.building.trimColor");
    put(ctx, "appearance.building.doorStyle", pick(ctx, ["paneled", "arched", "industrial", "glass", "reinforced", "ornate"]));
    put(ctx, "appearance.building.windowStyle", pick(ctx, ["sash", "casement", "arched", "gothic", "industrial", "bay"]));
    putNumber(ctx, "appearance.building.windowGlow", 0, 1);
  }

  if (families.has("stone")) {
    ctx.writer.material("stone", {
      color: stone,
      roughness: round(span(ctx, 0.45, 0.85)),
      pattern: pick(ctx, ["granite", "marble", "slate", "sandstone"]),
    });
  }
  if (families.has("wood")) {
    ctx.writer.material("wood", {
      color: wood,
      roughness: round(span(ctx, 0.4, 0.8)),
      pattern: pick(ctx, ["oak", "walnut", "pine", "painted"]),
    });
  }
  if (families.has("metal")) {
    ctx.writer.material("metal", {
      color: metal,
      roughness: round(span(ctx, 0.2, 0.65)),
      metalness: 1,
      pattern: pick(ctx, ["brushed", "cast", "painted", "rusty"]),
    });
  }
  if (families.has("glass")) {
    ctx.writer.material("glass", {
      color: pick(ctx, ["#c8d8e0", "#d8e0d0", "#e0d8c8", "#a0b0b8"]),
      roughness: round(span(ctx, 0.02, 0.22)),
    });
  }

  if (optional(ctx, 0.4)) ctx.writer.mark("moss");
  if (optional(ctx, 0.3)) ctx.writer.mark("soot");
  if (optional(ctx, 0.35)) ctx.writer.mark("peeling_paint");
  if (optional(ctx, 0.25)) ctx.writer.mark("graffiti");
}
