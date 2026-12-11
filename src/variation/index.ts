import type {
  AssetClass,
  Constraint,
  LatticeRequest,
  ResolvedLattice,
} from "../types.js";
import { GENERATORS } from "./generators/index.js";
import { hashString, Random } from "./prng.js";
import type { IdentityVariation, VariationContext, VariationOptions } from "./types.js";
import { VariationWriter } from "./writer.js";

const STRUCTURAL_LOCKS = [
  "meta.assetClass",
  "meta.category",
  "meta.units",
  "meta.upAxis",
  "meta.forwardAxis",
  "rig.skeleton.type",
  "physics.collision.shape",
  "surface.material.families",
  "interchange.canonical",
] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function inferArchetype(resolved: ResolvedLattice): string {
  const archetype = resolved.cells.find((cell) => cell.layer === "archetype");
  return archetype?.id ?? resolved.request.category ?? `domain.${resolved.request.class}`;
}

function signatureOf(
  seed: string,
  kind: AssetClass,
  archetype: string,
  overrides: readonly Constraint[],
): string {
  const material = [...overrides]
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((override) => `${override.path}=${JSON.stringify(override.value)}`)
    .join("|");
  const base = `${seed}|${kind}|${archetype}|${material}`;
  const first = hashString(base);
  const second = hashString(`${first}:${base}`);
  return `${first.toString(16).padStart(8, "0")}${second.toString(16).padStart(8, "0")}`;
}

export function generateVariations(
  resolved: ResolvedLattice,
  options: VariationOptions = {},
): IdentityVariation[] {
  const count = Math.max(1, Math.min(1000, Math.floor(options.count ?? 1)));
  const baseSeed = String(options.seed ?? "lattice");
  const intensity = clamp(options.intensity ?? 1, 0, 1);
  const requestLocks = (resolved.request.overrides ?? []).map((override) => override.path);
  const locks = new Set<string>([
    ...STRUCTURAL_LOCKS,
    ...requestLocks,
    ...(options.locks ?? []),
  ]);
  const forced = new Map<string, unknown>(Object.entries(options.overrides ?? {}));
  const kind = resolved.request.class;
  const category = resolved.request.category ?? "";
  const archetype = inferArchetype(resolved);
  const generator = GENERATORS[kind];
  const variants: IdentityVariation[] = [];

  for (let index = 0; index < count; index += 1) {
    const seed = count === 1 ? baseSeed : `${baseSeed}:${index}`;
    const random = new Random(seed);
    const writer = new VariationWriter(kind, locks, forced);
    const ctx: VariationContext = {
      resolved,
      random,
      intensity,
      category,
      archetype,
      writer,
    };
    generator(ctx);
    const finished = writer.finish();
    const signature = signatureOf(seed, kind, archetype, finished.overrides);
    const shortArchetype = archetype.split(".").at(-1) ?? kind;
    variants.push({
      index,
      seed,
      signature,
      kind,
      archetype,
      label: `${shortArchetype} ${signature.slice(0, 6)}`,
      traits: finished.traits,
      colors: finished.colors,
      materials: finished.materials,
      marks: finished.marks,
      overrides: finished.overrides,
      lockedPaths: [...locks].sort(),
      diagnostics: finished.diagnostics,
    });
  }

  return variants;
}

export function generateVariation(
  resolved: ResolvedLattice,
  options: Omit<VariationOptions, "count"> = {},
): IdentityVariation {
  const variant = generateVariations(resolved, { ...options, count: 1 })[0];
  if (!variant) throw new Error("Variation generation returned no result.");
  return variant;
}

/** Turn a variant back into a request that can be resolved or textured. */
export function withVariation(
  request: LatticeRequest,
  variation: IdentityVariation,
): LatticeRequest {
  return {
    ...request,
    overrides: [...(request.overrides ?? []), ...variation.overrides],
  };
}

function formatValue(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function renderVariations(variants: readonly IdentityVariation[]): string {
  const lines: string[] = [];
  lines.push("# Identity variations");
  lines.push("");
  lines.push(`${variants.length} variant${variants.length === 1 ? "" : "s"}.`);
  lines.push("");

  for (const variant of variants) {
    lines.push(`## ${variant.index + 1} · ${variant.label}`);
    lines.push("");
    lines.push(`- Kind: **${variant.kind}**`);
    lines.push(`- Archetype: \`${variant.archetype}\``);
    lines.push(`- Seed: \`${variant.seed}\``);
    lines.push(`- Signature: \`${variant.signature}\``);
    lines.push("");

    const colorEntries = Object.entries(variant.colors).sort(([a], [b]) => a.localeCompare(b));
    if (colorEntries.length > 0) {
      lines.push("### Colours");
      lines.push("");
      for (const [name, value] of colorEntries) {
        lines.push(`- ${name}: \`${value}\``);
      }
      lines.push("");
    }

    const materials = Object.entries(variant.materials).sort(([a], [b]) => a.localeCompare(b));
    if (materials.length > 0) {
      lines.push("### Materials");
      lines.push("");
      for (const [family, patch] of materials) {
        lines.push(
          `- **${family}**: ${Object.entries(patch)
            .map(([key, value]) => `${key}=${formatValue(value)}`)
            .join(", ")}`,
        );
      }
      lines.push("");
    }

    if (variant.marks.length > 0) {
      lines.push(`Marks: ${variant.marks.map((mark) => `\`${mark}\``).join(", ")}`);
      lines.push("");
    }

    const groups = new Map<string, [string, unknown][]>();
    for (const path of Object.keys(variant.traits).sort()) {
      const parts = path.split(".");
      const group = parts.slice(0, 2).join(".");
      const values = groups.get(group) ?? [];
      values.push([path, variant.traits[path]]);
      groups.set(group, values);
    }
    lines.push("### Traits");
    lines.push("");
    for (const [group, entries] of groups) {
      lines.push(`#### ${group}`);
      lines.push("");
      for (const [path, value] of entries) {
        lines.push(`- \`${path}\`: ${formatValue(value)}`);
      }
      lines.push("");
    }

    if (variant.diagnostics.length > 0) {
      lines.push("### Diagnostics");
      lines.push("");
      for (const diagnostic of variant.diagnostics) {
        lines.push(`- **${diagnostic.severity}** \`${diagnostic.code}\`: ${diagnostic.message}`);
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}
