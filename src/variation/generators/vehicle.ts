import type { VariationContext } from "../types.js";
import {
  EMISSIVE_COLORS,
  LEATHER_TONES,
  METAL_COLORS,
  VEHICLE_PAINTS,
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

export function generateVehicle(ctx: VariationContext): void {
  const families = familiesOf(ctx);
  const context = String(ctx.resolved.flat["vehicle.context"] ?? ctx.category).toLowerCase();

  const paint = pick(ctx, VEHICLE_PAINTS);
  const accent = pick(ctx, VEHICLE_PAINTS.filter((color) => color !== paint));
  const metal = pick(ctx, METAL_COLORS);
  const light = pick(ctx, EMISSIVE_COLORS);

  put(ctx, "identity.vehicle.condition", pick(ctx, ["factory_new", "well_kept", "used", "worn", "salvaged", "custom"]));
  putInt(ctx, "appearance.ageYears", 0, 60);
  putNumber(ctx, "appearance.wear", 0, 0.85);
  putNumber(ctx, "appearance.dirt", 0, 0.8);
  putNumber(ctx, "appearance.rust", 0, 0.6);
  putColor(ctx, "vehicle.paint", paint, "appearance.vehicle.paintColor");
  putColor(ctx, "vehicle.accent", accent, "appearance.vehicle.accentColor");
  putColor(ctx, "vehicle.metal", metal, "appearance.vehicle.metalColor");
  putColor(ctx, "vehicle.light", light, "appearance.vehicle.lightColor");
  put(ctx, "appearance.vehicle.finish", pick(ctx, ["matte", "satin", "gloss", "metallic", "pearlescent", "weathered"]));
  put(ctx, "appearance.vehicle.decal", pick(ctx, ["none", "racing", "military", "commercial", "unit", "tribal"]));
  put(ctx, "appearance.vehicle.livery", pick(ctx, ["solid", "two_tone", "stripe", "camo", "gradient", "patina"]));
  putNumber(ctx, "appearance.vehicle.pinstripeWidth", 0, 0.2);

  if (context.includes("ground")) {
    putColor(ctx, "vehicle.interior", pick(ctx, LEATHER_TONES), "appearance.vehicle.interiorColor");
    putColor(ctx, "vehicle.wheels", pick(ctx, METAL_COLORS), "appearance.vehicle.wheelColor");
    put(ctx, "appearance.vehicle.wheelStyle", pick(ctx, ["steel", "alloy", "spoke", "offroad", "hubcap"]));
    put(ctx, "appearance.vehicle.glassTint", pick(ctx, ["clear", "light", "dark", "mirrored"]));
  } else if (context.includes("air")) {
    put(ctx, "appearance.vehicle.roundel", pick(ctx, ["none", "star", "stripe", "tail_number", "warning"]));
    putNumber(ctx, "appearance.vehicle.warningContrast", 0.2, 0.9);
  } else if (context.includes("mech")) {
    put(ctx, "appearance.vehicle.camo", pick(ctx, ["none", "woodland", "desert", "urban", "arctic", "sci-fi"]));
    putColor(ctx, "vehicle.heatGlow", pick(ctx, EMISSIVE_COLORS), "appearance.vehicle.heatGlow");
    putNumber(ctx, "appearance.vehicle.heatIntensity", 0.1, 0.9);
  }

  if (families.has("metal")) {
    ctx.writer.material("metal", {
      color: paint,
      roughness: round(span(ctx, 0.15, 0.6)),
      metalness: 1,
      pattern: pick(ctx, ["brushed", "painted", "scratched", "clean"]),
      wear: round(span(ctx, 0, 0.85)),
    });
  }
  if (families.has("glass")) {
    ctx.writer.material("glass", {
      color: pick(ctx, ["#a8c0c8", "#c8d8d8", "#d8d0c0"]),
      roughness: round(span(ctx, 0.02, 0.16)),
    });
  }
  if (families.has("leather")) {
    ctx.writer.material("leather", {
      color: pick(ctx, LEATHER_TONES),
      roughness: round(span(ctx, 0.35, 0.75)),
      pattern: pick(ctx, ["pebbled", "smooth", "suede"]),
    });
  }
  if (families.has("emissive")) {
    ctx.writer.material("emissive", {
      color: light,
      roughness: 0.2,
    });
  }

  if (optional(ctx, 0.5)) ctx.writer.mark("scratches");
  if (optional(ctx, 0.3)) ctx.writer.mark("rust");
  if (optional(ctx, 0.35)) ctx.writer.mark("decals");
  if (optional(ctx, 0.25)) ctx.writer.mark("mud");
}
