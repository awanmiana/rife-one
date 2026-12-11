import type { VariationContext } from "../types.js";
import { EMISSIVE_COLORS } from "../palettes.js";
import {
  familiesOf,
  optional,
  pick,
  put,
  putColor,
  putNumber,
  round,
  span,
} from "./common.js";

export function generateVfx(ctx: VariationContext): void {
  const families = familiesOf(ctx);
  const primary = pick(ctx, EMISSIVE_COLORS);
  const secondary = pick(
    ctx,
    EMISSIVE_COLORS.filter((color) => color !== primary),
  );

  putColor(ctx, "vfx.primary", primary, "appearance.vfx.primaryColor");
  putColor(ctx, "vfx.secondary", secondary, "appearance.vfx.secondaryColor");
  put(ctx, "appearance.vfx.colorRamp", pick(ctx, ["heat", "plasma", "smoke", "magic", "electric", "dust", "blood"]));
  put(ctx, "appearance.vfx.emitterShape", pick(ctx, ["point", "sphere", "cone", "box", "ring", "mesh_surface"]));
  putNumber(ctx, "appearance.vfx.intensity", 0.1, 1);
  putNumber(ctx, "appearance.vfx.saturation", 0.2, 1);
  putNumber(ctx, "appearance.vfx.speed", 0.1, 1);
  putNumber(ctx, "appearance.vfx.scale", 0.2, 1.5);
  putNumber(ctx, "appearance.vfx.lifetime", 0.1, 1);
  putNumber(ctx, "appearance.vfx.turbulence", 0, 1);
  putNumber(ctx, "appearance.vfx.flicker", 0, 1);
  putNumber(ctx, "appearance.vfx.blendBias", 0, 1);

  if (families.has("emissive")) {
    ctx.writer.material("emissive", {
      color: primary,
      roughness: round(span(ctx, 0.05, 0.4)),
    });
  }

  if (optional(ctx, 0.4)) ctx.writer.mark("hue_shift");
  if (optional(ctx, 0.3)) ctx.writer.mark("secondary_burst");
  if (optional(ctx, 0.25)) ctx.writer.mark("smoke_trail");
}
