export * from "./types.js";
export { LatticeRegistry } from "./registry.js";
export {
  conditionMatches,
  conditionsMatch,
  findSimilarCells,
  resolveLattice,
  selectorMatches,
  selectorSpecificity,
} from "./resolve.js";
export { renderMarkdown } from "./render.js";
export {
  buildTexturePlan,
  renderTexturePlan,
  type DetailLayer,
  type GroomingPlan,
  type TextureCheck,
  type TextureMapPlan,
  type TexturePlan,
} from "./texture.js";
export {
  generateVariation,
  generateVariations,
  renderVariations,
  withVariation,
} from "./variation/index.js";
export type {
  IdentityVariation,
  MaterialVariation,
  VariationOptions,
  VariationReport,
} from "./variation/types.js";
export * from "./world/index.js";
export * from "./language/index.js";
export * from "./data/index.js";

import { ALL_CELLS } from "./data/index.js";
import { LatticeRegistry } from "./registry.js";

/** The built-in 3D asset lattice, ready to resolve. */
export function createDefaultRegistry(): LatticeRegistry {
  return new LatticeRegistry(ALL_CELLS);
}
