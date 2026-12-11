import type { AssetClass, Constraint, Diagnostic } from "../types.js";
import type { MaterialVariation } from "./types.js";

const IDENTITY_PREFIXES = [
  "identity.",
  "appearance.",
  "surface.variation.",
  "material.variation.",
  "presentation.palette.",
];

export function isIdentityPath(path: string): boolean {
  return IDENTITY_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export class VariationWriter {
  readonly kind: AssetClass;
  readonly values = new Map<string, unknown>();
  readonly colors: Record<string, string> = {};
  readonly materials: Record<string, MaterialVariation> = {};
  readonly marks: string[] = [];
  readonly diagnostics: Diagnostic[] = [];
  private readonly overrides = new Map<string, Constraint>();
  private readonly locks: ReadonlySet<string>;
  private readonly forced: ReadonlyMap<string, unknown>;
  private readonly reportedLocks = new Set<string>();

  constructor(
    kind: AssetClass,
    locks: ReadonlySet<string>,
    forced: ReadonlyMap<string, unknown>,
  ) {
    this.kind = kind;
    this.locks = locks;
    this.forced = forced;
  }

  has(path: string): boolean {
    return this.values.has(path);
  }

  set(path: string, value: unknown, reason?: string): boolean {
    if (!isIdentityPath(path)) {
      this.diagnostics.push({
        code: "variation.structural-write",
        severity: "error",
        message: `Variation tried to write "${path}". Only identity/appearance paths are allowed.`,
        path,
      });
      return false;
    }
    const forced = this.forced.has(path);
    if (!forced && this.locks.has(path)) {
      if (!this.reportedLocks.has(path)) {
        this.reportedLocks.add(path);
        this.diagnostics.push({
          code: "variation.locked",
          severity: "info",
          message: `"${path}" is locked and was not varied.`,
          path,
        });
      }
      return false;
    }

    const finalValue = forced ? this.forced.get(path) : value;
    this.values.set(path, finalValue);
    this.overrides.set(path, {
      path,
      op: "set",
      value: finalValue,
      source: "variation",
      reason,
    });
    return true;
  }

  color(name: string, value: string, path = `appearance.colors.${name}`): void {
    if (this.set(path, value, `identity colour: ${name}`)) {
      this.colors[name] = this.values.get(path) as string;
    }
  }

  material(family: string, patch: MaterialVariation): void {
    const applied: MaterialVariation = {};
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      if (this.set(`material.variation.${family}.${key}`, value, `material identity: ${family}`)) {
        applied[key] = value;
      }
    }
    this.materials[family] = { ...this.materials[family], ...applied };
  }

  mark(label: string): void {
    if (!this.marks.includes(label)) this.marks.push(label);
  }

  applyForced(): void {
    for (const [path, value] of this.forced) {
      if (this.values.has(path)) continue;
      this.set(path, value, "forced by request");
    }
  }

  finish(): {
    traits: Record<string, unknown>;
    colors: Record<string, string>;
    materials: Record<string, MaterialVariation>;
    marks: string[];
    overrides: Constraint[];
    diagnostics: Diagnostic[];
  } {
    if (this.marks.length > 0) {
      this.set("appearance.marks", [...this.marks], "identity marks");
    }
    this.applyForced();
    return {
      traits: Object.fromEntries(this.values),
      colors: { ...this.colors },
      materials: { ...this.materials },
      marks: [...this.marks],
      overrides: [...this.overrides.values()],
      diagnostics: [...this.diagnostics],
    };
  }
}
