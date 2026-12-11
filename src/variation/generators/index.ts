import type { AssetClass } from "../../types.js";
import type { VariationContext } from "../types.js";
import { generateArchitecture } from "./architecture.js";
import { generateCharacter } from "./character.js";
import { generateCreature } from "./creature.js";
import { generateEnvironment } from "./environment.js";
import { generateProp } from "./prop.js";
import { generateVehicle } from "./vehicle.js";
import { generateVegetation } from "./vegetation.js";
import { generateVfx } from "./vfx.js";

export const GENERATORS: Record<AssetClass, (ctx: VariationContext) => void> = {
  character: generateCharacter,
  creature: generateCreature,
  prop: generateProp,
  environment: generateEnvironment,
  architecture: generateArchitecture,
  vehicle: generateVehicle,
  vegetation: generateVegetation,
  vfx: generateVfx,
};
