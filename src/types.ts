/**
 * The vocabulary of the lattice.
 *
 * A cell is a small, composable statement of intent. Cells inherit from other
 * cells and contribute constraints, cross-rules and pipeline tasks. Resolution
 * walks the selected cells from generic to specific and folds their
 * contributions into one resolved specification.
 */

export const ASSET_CLASSES = [
  "character",
  "creature",
  "prop",
  "environment",
  "architecture",
  "vehicle",
  "vegetation",
  "vfx",
] as const;

export type AssetClass = (typeof ASSET_CLASSES)[number];

export const FACETS = [
  "identity",
  "geometry",
  "surface",
  "rig",
  "motion",
  "physics",
  "runtime",
  "presentation",
  "provenance",
  "pipeline",
] as const;

export type Facet = (typeof FACETS)[number];

/**
 * Strata, in application order. Axioms are the most generic; instances are the
 * most literal. Later strata win when two cells write the same literal path.
 */
export const LAYERS = [
  "axiom",
  "domain",
  "archetype",
  "facet",
  "profile",
  "preset",
  "instance",
] as const;

export type Layer = (typeof LAYERS)[number];

export const LAYER_RANK: Record<Layer, number> = {
  axiom: 0,
  domain: 1,
  archetype: 2,
  facet: 3,
  profile: 4,
  preset: 5,
  instance: 6,
};

export type Severity = "error" | "warning" | "info";

/**
 * Selects which requests a cell applies to. Omitting the selector makes a cell
 * abstract: it is only pulled in through `extends`, `include` or `preset`.
 */
export interface Selector {
  /** Match every request. Used by axioms and generic facets. */
  all?: boolean;
  classes?: readonly AssetClass[];
  /** Simple globs are supported, e.g. `humanoid*` or `environment.*`. */
  categories?: readonly string[];
  /** Every tag must be present. */
  tags?: readonly string[];
  /** At least one tag must be present. */
  anyTags?: readonly string[];
  /** None of these tags may be present. */
  excludeTags?: readonly string[];
  platforms?: readonly string[];
  styles?: readonly string[];
  qualities?: readonly string[];
}

export interface LatticeRequest {
  class: AssetClass;
  category?: string;
  tags?: readonly string[];
  platform?: string;
  style?: string;
  quality?: string;
  preset?: string;
  include?: readonly string[];
  exclude?: readonly string[];
  /**
   * Recommended constraints become defaults unless this is false.
   * Defaults to true.
   */
  includeRecommended?: boolean;
  /** Literal, instance-level overrides. Highest stratum. */
  overrides?: readonly Constraint[];
  /** Missing required values are errors in strict mode, warnings otherwise. */
  strict?: boolean;
}

export type ConstraintOp =
  | "set"
  | "default"
  | "min"
  | "max"
  | "oneOf"
  | "range"
  | "required"
  | "forbidden"
  | "recommended"
  | "append"
  | "merge"
  | "regex";

export type ConditionOp =
  | "exists"
  | "eq"
  | "neq"
  | "in"
  | "notIn"
  | "includes"
  | "truthy"
  | "falsy"
  | "gt"
  | "gte"
  | "lt"
  | "lte";

export interface Condition {
  path: string;
  op: ConditionOp;
  value?: unknown;
}

export interface Constraint {
  path: string;
  op: ConstraintOp;
  value?: unknown;
  severity?: Severity;
  reason?: string;
  /** Constraints are skipped when their conditions do not hold. */
  when?: Condition | readonly Condition[];
  /** Free-form source note. The owning cell is recorded automatically. */
  source?: string;
}

/**
 * A semantic rule that is easier to express over the final resolved tree than
 * as a per-path constraint.
 */
export interface CrossRule {
  id: string;
  when?: Condition | readonly Condition[];
  require?: readonly string[];
  forbid?: readonly string[];
  message: string;
  severity?: Severity;
}

export type TaskStage =
  | "brief"
  | "blockout"
  | "model"
  | "surface"
  | "rig"
  | "animate"
  | "optimize"
  | "integrate"
  | "review";

export interface PipelineTask {
  id: string;
  stage: TaskStage;
  title: string;
  details?: string;
  dependsOn?: readonly string[];
  facets?: readonly Facet[];
  optional?: boolean;
  when?: Condition | readonly Condition[];
}

export interface Reference {
  title: string;
  url?: string;
  note?: string;
}

export type CellStatus = "draft" | "stable" | "deprecated";

export interface LatticeCell {
  id: string;
  layer: Layer;
  name: string;
  summary: string;
  extends?: readonly string[];
  selector?: Selector;
  /** Higher priority is applied later inside the same stratum. */
  priority?: number;
  tags?: readonly string[];
  facets?: readonly Facet[];
  constraints?: readonly Constraint[];
  crossRules?: readonly CrossRule[];
  tasks?: readonly PipelineTask[];
  references?: readonly Reference[];
  version?: string;
  status?: CellStatus;
}

export interface Diagnostic {
  code: string;
  severity: Severity;
  message: string;
  path?: string;
  cellIds?: readonly string[];
}

export interface ProvenanceEntry {
  cellId: string;
  layer: Layer;
  priority: number;
  op: ConstraintOp;
  value?: unknown;
  reason?: string;
  /** The value this entry replaced, when it overwrote a literal. */
  previousValue?: unknown;
}

export interface ResolvedCell {
  id: string;
  layer: Layer;
  priority: number;
  specificity: number;
}

export interface AppliedConstraint {
  cellId: string;
  constraint: Constraint;
}

/** A constraint that did not produce a literal value, only an allowed range. */
export interface Envelope {
  min?: number;
  max?: number;
  allowed?: readonly unknown[];
  patterns?: readonly string[];
  required?: boolean;
  recommended?: boolean;
}

export interface ResolvedTask extends PipelineTask {
  cellId: string;
}

export interface ResolvedLattice {
  request: LatticeRequest;
  /** Nested, human-friendly view of `flat`. */
  spec: Record<string, unknown>;
  /** Canonical path -> literal value map. */
  flat: Record<string, unknown>;
  envelopes: Record<string, Envelope>;
  provenance: Record<string, readonly ProvenanceEntry[]>;
  cells: readonly ResolvedCell[];
  constraints: readonly AppliedConstraint[];
  tasks: readonly ResolvedTask[];
  taskOrder: readonly string[];
  budgets: Record<string, number>;
  recommendations: readonly string[];
  diagnostics: readonly Diagnostic[];
}

export interface SimilarityQuery {
  class?: AssetClass;
  category?: string;
  tags?: readonly string[];
  facets?: readonly Facet[];
  limit?: number;
}

export interface SimilarityMatch {
  cellId: string;
  name: string;
  layer: Layer;
  score: number;
  reasons: readonly string[];
}
