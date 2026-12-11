import type {
  AssetClass,
  Constraint,
  Diagnostic,
  LatticeRequest,
  ResolvedLattice,
} from "../types.js";

export interface MaterialVariation {
  color?: string;
  roughness?: number;
  metalness?: number;
  pattern?: string;
  wear?: number;
  [key: string]: unknown;
}

export interface IdentityVariation {
  index: number;
  seed: string;
  signature: string;
  kind: AssetClass;
  archetype: string;
  label: string;
  traits: Record<string, unknown>;
  colors: Record<string, string>;
  materials: Record<string, MaterialVariation>;
  marks: string[];
  overrides: Constraint[];
  lockedPaths: string[];
  diagnostics: Diagnostic[];
}

export interface VariationOptions {
  seed?: string | number;
  count?: number;
  /** 0 = barely vary, 1 = full authored spread. Defaults to 1. */
  intensity?: number;
  /** Extra identity paths that must not be varied. */
  locks?: readonly string[];
  /** Force identity paths to specific values. */
  overrides?: Readonly<Record<string, unknown>>;
  /** Registry-level verification defaults to true; standalone generation ignores it. */
  verify?: boolean;
}

export interface VariationReport {
  request: LatticeRequest;
  kind: AssetClass;
  variants: IdentityVariation[];
}

export interface VariationContext {
  resolved: ResolvedLattice;
  random: import("./prng.js").Random;
  intensity: number;
  category: string;
  archetype: string;
  writer: import("./writer.js").VariationWriter;
}
