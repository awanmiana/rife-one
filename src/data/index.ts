import type { LatticeCell } from "../types.js";
import { architectureCells } from "./architecture.js";
import { axiomCells } from "./axioms.js";
import { characterCells } from "./character.js";
import { creatureCells } from "./creature.js";
import { environmentCells } from "./environment.js";
import { facetCells } from "./facets.js";
import { presetCells } from "./presets.js";
import { profileCells } from "./profiles.js";
import { propCells } from "./prop.js";
import { textureCells } from "./texturing.js";
import { vegetationCells } from "./vegetation.js";
import { vehicleCells } from "./vehicle.js";
import { vfxCells } from "./vfx.js";

export const ALL_CELLS: readonly LatticeCell[] = [
  ...axiomCells,
  ...facetCells,
  ...textureCells,
  ...profileCells,
  ...characterCells,
  ...creatureCells,
  ...propCells,
  ...environmentCells,
  ...architectureCells,
  ...vehicleCells,
  ...vegetationCells,
  ...vfxCells,
  ...presetCells,
];

export {
  architectureCells,
  axiomCells,
  characterCells,
  creatureCells,
  environmentCells,
  facetCells,
  presetCells,
  profileCells,
  propCells,
  textureCells,
  vegetationCells,
  vehicleCells,
  vfxCells,
};
