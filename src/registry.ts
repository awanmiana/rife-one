import { findSimilarCells, resolveLattice } from "./resolve.js";
import { generateVariations } from "./variation/index.js";
import type { IdentityVariation, VariationOptions } from "./variation/types.js";
import {
  LAYER_RANK,
  type AssetClass,
  type Diagnostic,
  type LatticeCell,
  type LatticeRequest,
  type Layer,
  type ResolvedLattice,
  type SimilarityMatch,
  type SimilarityQuery,
} from "./types.js";

function structureSignature(resolved: ResolvedLattice): string {
  return JSON.stringify({
    class: resolved.flat["meta.assetClass"],
    category: resolved.flat["meta.category"],
    archetypes: resolved.cells
      .filter((cell) => cell.layer === "archetype")
      .map((cell) => cell.id)
      .sort(),
    families: resolved.flat["surface.material.families"],
    rig: resolved.flat["rig.skeleton.type"],
    collision: resolved.flat["physics.collision.shape"],
  });
}

export class LatticeRegistry {
  readonly cells: readonly LatticeCell[];
  private readonly byId: Map<string, LatticeCell>;

  constructor(cells: readonly LatticeCell[]) {
    this.cells = [...cells];
    this.byId = new Map(cells.map((cell) => [cell.id, cell]));
  }

  get(id: string): LatticeCell | undefined {
    return this.byId.get(id);
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  list(filter: { layer?: Layer; class?: AssetClass } = {}): LatticeCell[] {
    return this.cells.filter((cell) => {
      if (filter.layer && cell.layer !== filter.layer) return false;
      if (filter.class && !cell.selector?.classes?.includes(filter.class)) return false;
      return true;
    });
  }

  validate(): Diagnostic[] {
    const diagnostics: Diagnostic[] = [];
    const seen = new Set<string>();
    const byId = new Map<string, LatticeCell>();

    for (const cell of this.cells) {
      if (seen.has(cell.id)) {
        diagnostics.push({
          code: "registry.duplicate_id",
          severity: "error",
          message: `Duplicate cell id "${cell.id}".`,
          cellIds: [cell.id],
        });
      }
      seen.add(cell.id);
      byId.set(cell.id, cell);
    }

    for (const cell of this.cells) {
      for (const parentId of cell.extends ?? []) {
        const parent = byId.get(parentId);
        if (!parent) {
          diagnostics.push({
            code: "registry.missing_parent",
            severity: "error",
            message: `Cell "${cell.id}" extends missing cell "${parentId}".`,
            cellIds: [cell.id, parentId],
          });
          continue;
        }
        if (LAYER_RANK[parent.layer] > LAYER_RANK[cell.layer]) {
          diagnostics.push({
            code: "registry.parent_deeper_than_child",
            severity: "warning",
            message: `Cell "${cell.id}" (${cell.layer}) extends "${parent.id}" (${parent.layer}); the parent is applied later.`,
            cellIds: [cell.id, parent.id],
          });
        }
      }

      for (const constraint of cell.constraints ?? []) {
        if (!constraint.path) {
          diagnostics.push({
            code: "registry.empty_constraint_path",
            severity: "error",
            message: `Cell "${cell.id}" has a constraint without a path.`,
            cellIds: [cell.id],
          });
        }
        if (
          ["min", "max"].includes(constraint.op) &&
          typeof constraint.value !== "number"
        ) {
          diagnostics.push({
            code: "registry.invalid_constraint_value",
            severity: "error",
            message: `Cell "${cell.id}" uses ${constraint.op} on "${constraint.path}" without a number.`,
            path: constraint.path,
            cellIds: [cell.id],
          });
        }
        if (constraint.op === "oneOf" && !Array.isArray(constraint.value)) {
          diagnostics.push({
            code: "registry.invalid_constraint_value",
            severity: "error",
            message: `Cell "${cell.id}" uses oneOf on "${constraint.path}" without an array.`,
            path: constraint.path,
            cellIds: [cell.id],
          });
        }
      }

      if (
        cell.status === "deprecated" &&
        this.cells.some((other) => other.extends?.includes(cell.id))
      ) {
        diagnostics.push({
          code: "registry.deprecated_with_children",
          severity: "info",
          message: `Deprecated cell "${cell.id}" is still used as a parent.`,
          cellIds: [cell.id],
        });
      }
    }

    const visiting = new Set<string>();
    const visited = new Set<string>();
    const stack: string[] = [];
    const reported = new Set<string>();

    const visit = (id: string): void => {
      if (visiting.has(id)) {
        const start = stack.indexOf(id);
        const cycle = [...stack.slice(start), id];
        const key = [...cycle].sort().join("|");
        if (!reported.has(key)) {
          reported.add(key);
          diagnostics.push({
            code: "registry.cycle",
            severity: "error",
            message: `Inheritance cycle: ${cycle.join(" -> ")}.`,
            cellIds: cycle,
          });
        }
        return;
      }
      if (visited.has(id)) return;
      const cell = byId.get(id);
      if (!cell) return;
      visiting.add(id);
      stack.push(id);
      for (const parentId of cell.extends ?? []) visit(parentId);
      stack.pop();
      visiting.delete(id);
      visited.add(id);
    };

    for (const cell of this.cells) visit(cell.id);
    return diagnostics;
  }

  assertValid(): void {
    const errors = this.validate().filter((diagnostic) => diagnostic.severity === "error");
    if (errors.length > 0) {
      throw new Error(
        `Invalid lattice:\n${errors.map((error) => `- [${error.code}] ${error.message}`).join("\n")}`,
      );
    }
  }

  resolve(request: LatticeRequest): ResolvedLattice {
    return resolveLattice(this.cells, request);
  }

  /**
   * Generate identity/appearance variants for a request. Unless verification is
   * disabled, every variant is re-resolved and checked against the base
   * structural signature (class, archetype, material families, rig, collision).
   */
  vary(request: LatticeRequest, options: VariationOptions = {}): IdentityVariation[] {
    const base = this.resolve(request);
    const variants = generateVariations(base, options);
    if (options.verify === false) return variants;

    const before = structureSignature(base);
    for (const variant of variants) {
      const reResolved = this.resolve({
        ...request,
        overrides: [...(request.overrides ?? []), ...variant.overrides],
      });
      const after = structureSignature(reResolved);
      if (before !== after) {
        variant.diagnostics.push({
          code: "variation.changed-kind",
          severity: "error",
          message:
            "Variation changed the asset's structural signature. Only identity/appearance paths may vary.",
        });
      }
    }
    return variants;
  }

  similar(query: SimilarityQuery): SimilarityMatch[] {
    return findSimilarCells(this.cells, query);
  }
}
