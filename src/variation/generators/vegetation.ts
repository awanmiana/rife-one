import type { VariationContext } from "../types.js";
import { WOOD_TONES } from "../palettes.js";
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

export function generateVegetation(ctx: VariationContext): void {
  const families = familiesOf(ctx);
  const context = String(ctx.resolved.flat["vegetation.context"] ?? ctx.category).toLowerCase();

  const bark = pick(ctx, WOOD_TONES);
  const leaf = pick(ctx, ["#2a4a1a", "#3a5a2a", "#4a6a2a", "#6a7a3a", "#8a6a2a", "#1a3a2a", "#5a4a2a"]);
  const leafSecondary = pick(ctx, ["#6a8a3a", "#8a9a4a", "#3a6a3a", "#a08a3a", "#4a7a5a"]);
  const flower = pick(ctx, ["#d85a7a", "#e8d05a", "#d88a3a", "#8a5ad8", "#e8e0d0", "#5ad8a8"]);

  putColor(ctx, "vegetation.bark", bark, "appearance.vegetation.barkColor");
  putColor(ctx, "vegetation.leaf", leaf, "appearance.vegetation.leafColor");
  putColor(ctx, "vegetation.leafSecondary", leafSecondary, "appearance.vegetation.leafSecondaryColor");
  putColor(ctx, "vegetation.flower", flower, "appearance.vegetation.flowerColor");
  put(ctx, "appearance.vegetation.season", pick(ctx, ["spring", "summer", "autumn", "winter"]));
  put(ctx, "appearance.vegetation.health", pick(ctx, ["thriving", "healthy", "stressed", "dying", "dead"]));
  putNumber(ctx, "appearance.vegetation.density", 0.2, 1);
  putNumber(ctx, "appearance.vegetation.autumn", 0, 1);
  putNumber(ctx, "appearance.vegetation.windPhase", 0, Math.PI * 2);
  putNumber(ctx, "appearance.vegetation.windStrength", 0.1, 1);
  putInt(ctx, "appearance.vegetation.ageYears", 1, 500);

  if (context.includes("tree")) {
    putNumber(ctx, "appearance.vegetation.trunkRadius", 0.1, 1);
    putNumber(ctx, "appearance.vegetation.branchAngle", 0.2, 0.9);
    put(ctx, "appearance.vegetation.canopyShape", pick(ctx, ["round", "conical", "umbrella", "weeping", "irregular"]));
    putNumber(ctx, "appearance.vegetation.canopyDensity", 0.3, 1);
  } else if (context.includes("shrub")) {
    put(ctx, "appearance.vegetation.form", pick(ctx, ["rounded", "sprawling", "upright", "cushion"]));
    putNumber(ctx, "appearance.vegetation.flowerDensity", 0, 0.8);
  } else if (context.includes("grass")) {
    putNumber(ctx, "appearance.vegetation.bladeLength", 0.1, 1);
    putNumber(ctx, "appearance.vegetation.bladeWidth", 0.05, 0.6);
    put(ctx, "appearance.vegetation.tipColor", pick(ctx, ["#8a9a4a", "#c0b05a", "#5a7a3a"]));
    putNumber(ctx, "appearance.vegetation.flowerChance", 0, 0.5);
  }

  if (families.has("bark")) {
    ctx.writer.material("bark", {
      color: bark,
      roughness: round(span(ctx, 0.55, 0.95)),
      pattern: pick(ctx, ["furrowed", "plated", "smooth", "peeling"]),
    });
  }
  if (families.has("foliage")) {
    ctx.writer.material("foliage", {
      color: leaf,
      roughness: round(span(ctx, 0.4, 0.8)),
      pattern: pick(ctx, ["broadleaf", "conifer", "grass", "fern"]),
    });
  }

  if (optional(ctx, 0.35)) ctx.writer.mark("moss");
  if (optional(ctx, 0.25)) ctx.writer.mark("lichen");
  if (optional(ctx, 0.3)) ctx.writer.mark("flowers");
  if (optional(ctx, 0.2)) ctx.writer.mark("broken_branches");
}
