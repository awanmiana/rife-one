import type { VariationContext } from "../types.js";
import { BIOME_PALETTES, CLOTH_COLORS, EMISSIVE_COLORS, STONE_TONES, WOOD_TONES } from "../palettes.js";
import {
  familiesOf,
  optional,
  pick,
  put,
  putColor,
  putNumber,
  round,
  span,
  weighted,
} from "./common.js";

export function generateEnvironment(ctx: VariationContext): void {
  const families = familiesOf(ctx);
  const context = String(ctx.resolved.flat["environment.context"] ?? ctx.category).toLowerCase();
  const biome = pick(ctx, BIOME_PALETTES);
  put(ctx, "appearance.paletteName", biome.name);

  if (context.includes("interior") || context.includes("room") || context.includes("dungeon")) {
    putColor(ctx, "interior.wall", pick(ctx, STONE_TONES), "appearance.interior.wallColor");
    putColor(ctx, "interior.floor", pick(ctx, WOOD_TONES), "appearance.interior.floorColor");
    putColor(ctx, "interior.ceiling", pick(ctx, STONE_TONES), "appearance.interior.ceilingColor");
    putColor(ctx, "interior.trim", pick(ctx, WOOD_TONES), "appearance.interior.trimColor");
    putColor(ctx, "interior.light", pick(ctx, EMISSIVE_COLORS), "appearance.interior.lightColor");
    putNumber(ctx, "appearance.interior.lightTemperature", 1800, 6500);
    putNumber(ctx, "appearance.interior.dust", 0, 0.8);
    putNumber(ctx, "appearance.interior.decay", 0, 0.85);
    put(ctx, "appearance.interior.occupancy", pick(ctx, ["abandoned", "lived_in", "ceremonial", "industrial", "ruined"]));
  } else if (context.includes("modular") || context.includes("kit")) {
    putColor(ctx, "kit.primary", pick(ctx, STONE_TONES), "appearance.kit.primaryColor");
    putColor(ctx, "kit.secondary", pick(ctx, WOOD_TONES), "appearance.kit.secondaryColor");
    putColor(ctx, "kit.accent", pick(ctx, CLOTH_COLORS), "appearance.kit.accentColor");
    putNumber(ctx, "appearance.kit.grime", 0, 0.7);
    put(ctx, "appearance.kit.trimStyle", pick(ctx, ["classical", "industrial", "gothic", "brutalist", "fantasy"]));
  } else if (context.includes("terrain") || context.includes("landscape")) {
    putColor(ctx, "terrain.ground", biome.ground, "appearance.terrain.groundColor");
    putColor(ctx, "terrain.rock", biome.rock, "appearance.terrain.rockColor");
    putColor(ctx, "terrain.grass", biome.foliage, "appearance.terrain.grassColor");
    putColor(ctx, "terrain.accent", biome.accent, "appearance.terrain.accentColor");
    putNumber(ctx, "appearance.terrain.erosion", 0.1, 0.9);
    putNumber(ctx, "appearance.terrain.strataContrast", 0, 0.7);
  } else {
    putColor(ctx, "sky", biome.sky, "appearance.skyColor");
    putColor(ctx, "fog", biome.fog, "appearance.fogColor");
    putColor(ctx, "sun", biome.sun, "appearance.sunColor");
    putColor(ctx, "rock", biome.rock, "appearance.rockColor");
    putColor(ctx, "foliage", biome.foliage, "appearance.foliageColor");
    putColor(ctx, "water", biome.water, "appearance.waterColor");
    putColor(ctx, "ground", biome.ground, "appearance.groundColor");
    putColor(ctx, "accent", biome.accent, "appearance.accentColor");
  }

  const season = pick(ctx, ["spring", "summer", "autumn", "winter"] as const);
  put(ctx, "appearance.season", season);
  const weatherWeights =
    season === "winter"
      ? [
          { value: "snow", weight: 3 },
          { value: "overcast", weight: 2 },
          { value: "fog", weight: 2 },
          { value: "clear", weight: 1 },
          { value: "storm", weight: 1 },
          { value: "rain", weight: 0.5 },
        ]
      : season === "autumn"
        ? [
            { value: "rain", weight: 2 },
            { value: "fog", weight: 2 },
            { value: "overcast", weight: 2 },
            { value: "clear", weight: 2 },
            { value: "storm", weight: 1 },
            { value: "snow", weight: 0.2 },
          ]
        : season === "spring"
          ? [
              { value: "rain", weight: 2 },
              { value: "clear", weight: 2 },
              { value: "overcast", weight: 1 },
              { value: "fog", weight: 1 },
              { value: "storm", weight: 0.5 },
            ]
          : [
              { value: "clear", weight: 3 },
              { value: "storm", weight: 1.5 },
              { value: "overcast", weight: 1 },
              { value: "rain", weight: 1 },
              { value: "fog", weight: 0.5 },
            ];
  const weather = weighted(ctx, weatherWeights);
  put(ctx, "appearance.weather", weather);
  put(ctx, "appearance.timeOfDay", pick(ctx, ["dawn", "morning", "noon", "afternoon", "dusk", "night"]));
  const wetBase = weather === "rain" || weather === "storm" ? 0.35 : weather === "snow" ? 0.1 : 0;
  const snowBase = weather === "snow" ? 0.45 : season === "winter" ? 0.25 : 0;
  put(
    ctx,
    "appearance.wetness",
    round(Math.min(1, wetBase + (optional(ctx, 0.7) ? span(ctx, 0, 0.45) : 0))),
  );
  put(
    ctx,
    "appearance.snowCover",
    round(Math.min(1, snowBase + (optional(ctx, 0.7) ? span(ctx, 0, 0.35) : 0))),
  );
  put(ctx, "appearance.moss", optional(ctx, 0.5) ? round(span(ctx, 0, 0.8)) : 0);
  put(ctx, "appearance.dust", optional(ctx, 0.5) ? round(span(ctx, 0, 0.8)) : 0);
  putNumber(ctx, "appearance.saturation", 0.5, 1.2);
  putNumber(ctx, "appearance.contrast", 0.5, 1.2);

  if (families.has("terrain")) {
    ctx.writer.material("terrain", {
      color: biome.ground,
      roughness: round(span(ctx, 0.6, 0.95)),
      pattern: pick(ctx, ["splat", "eroded", "grassy", "rocky"]),
    });
  }
  if (families.has("stone")) {
    ctx.writer.material("stone", {
      color: biome.rock,
      roughness: round(span(ctx, 0.45, 0.85)),
      pattern: pick(ctx, ["granite", "marble", "slate", "sandstone"]),
    });
  }
  if (families.has("foliage")) {
    ctx.writer.material("foliage", {
      color: biome.foliage,
      roughness: round(span(ctx, 0.4, 0.8)),
      pattern: pick(ctx, ["broadleaf", "conifer", "grass", "fern"]),
    });
  }
  if (families.has("water")) {
    ctx.writer.material("water", {
      color: biome.water,
      roughness: round(span(ctx, 0.02, 0.2)),
    });
  }
  if (families.has("wood")) {
    ctx.writer.material("wood", {
      color: pick(ctx, WOOD_TONES),
      roughness: round(span(ctx, 0.4, 0.8)),
      pattern: "grain",
    });
  }

  if (optional(ctx, 0.4)) ctx.writer.mark("moss");
  if (optional(ctx, 0.3)) ctx.writer.mark("snow");
  if (optional(ctx, 0.35)) ctx.writer.mark("wet_surfaces");
}
