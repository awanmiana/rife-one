#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve as resolvePath } from "node:path";
import {
  ASSET_CLASSES,
  type AssetClass,
  type Constraint,
  type Facet,
  type LatticeRequest,
  type Layer,
} from "./types.js";
import type { WorldStyle } from "./world/types.js";
import {
  buildTexturePlan,
  createDefaultRegistry,
  generateWorld,
  parseText,
  renderFramesMarkdown,
  renderMarkdown,
  renderTexturePlan,
  renderVariations,
  renderWorld,
  worldToObj,
} from "./index.js";

const BOOLEAN_FLAGS = new Set(["json", "markdown", "strict", "help"]);

interface ParsedArgs {
  flags: Map<string, string[]>;
  positionals: string[];
}

function parseArgs(argv: readonly string[]): ParsedArgs {
  const flags = new Map<string, string[]>();
  const positionals: string[] = [];

  const push = (name: string, value: string): void => {
    const values = flags.get(name) ?? [];
    values.push(value);
    flags.set(name, values);
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index] as string;
    if (!arg.startsWith("--")) {
      positionals.push(arg);
      continue;
    }
    const withoutPrefix = arg.slice(2);
    const equals = withoutPrefix.indexOf("=");
    const name = equals === -1 ? withoutPrefix : withoutPrefix.slice(0, equals);
    if (BOOLEAN_FLAGS.has(name)) {
      push(name, "true");
      continue;
    }
    if (equals !== -1) {
      push(name, withoutPrefix.slice(equals + 1));
      continue;
    }
    const value = argv[index + 1];
    if (value === undefined) {
      throw new Error(`Missing value for --${name}.`);
    }
    index += 1;
    push(name, value);
  }

  return { flags, positionals };
}

function one(parsed: ParsedArgs, name: string): string | undefined {
  return parsed.flags.get(name)?.at(-1);
}

function many(parsed: ParsedArgs, name: string): string[] {
  return (parsed.flags.get(name) ?? []).flatMap((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

function has(parsed: ParsedArgs, name: string): boolean {
  return parsed.flags.has(name);
}

function parseLiteral(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function parseOverride(raw: string): Constraint {
  const equals = raw.indexOf("=");
  if (equals <= 0) {
    throw new Error(`--set expects path=value, received "${raw}".`);
  }
  return {
    path: raw.slice(0, equals),
    op: "set",
    value: parseLiteral(raw.slice(equals + 1)),
    source: "cli",
  };
}

function parseTrait(raw: string): [string, unknown] {
  const equals = raw.indexOf("=");
  if (equals <= 0) {
    throw new Error(`--trait expects path=value, received "${raw}".`);
  }
  return [raw.slice(0, equals), parseLiteral(raw.slice(equals + 1))];
}

function readNumber(parsed: ParsedArgs, name: string, fallback: number): number {
  const raw = one(parsed, name);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`--${name} expects a number, received "${raw}".`);
  return value;
}

function requestFromArgs(parsed: ParsedArgs): LatticeRequest {
  return {
    class: requireClass(one(parsed, "class")),
    category: one(parsed, "category"),
    tags: many(parsed, "tag"),
    platform: one(parsed, "platform"),
    style: one(parsed, "style"),
    quality: one(parsed, "quality"),
    preset: one(parsed, "preset"),
    include: many(parsed, "include"),
    exclude: many(parsed, "exclude"),
    strict: has(parsed, "strict"),
    overrides: (parsed.flags.get("set") ?? []).map(parseOverride),
  };
}

function help(): string {
  return `lattice - layered 3D asset specifications

Usage:
  lattice validate
  lattice list [--layer <layer>] [--class <class>]
  lattice show <cell-id>
  lattice similar [--class <class>] [--category <category>] [--tag a,b] [--facet geometry] [--limit 10]
  lattice resolve --class <class> [options]
  lattice texture --class <class> [options]
  lattice vary --class <class> [options]
  lattice world [options]
  lattice parse "<sentence>"

Resolve options:
  --category <name>       e.g. humanoid, weapon, modular_kit
  --tag <a,b>             Request tags used by selectors
  --platform <name>       mobile | pc | console | vr | web
  --style <name>          stylized | semi-real | realistic | hyperreal
  --quality <name>        prototype | game | hero | cinematic
  --preset <cell-id>      Include a ready-made preset
  --include <cell-id>     Force-include a cell (repeatable, comma separated)
  --exclude <cell-id>     Exclude an auto-selected cell (repeatable)
  --set <path>=<value>    Literal instance override (repeatable)
  --strict                Treat missing required values as errors
  --json                  Emit JSON instead of Markdown
  --markdown              Emit Markdown (default)

Variation options (vary):
  --seed <string>         Deterministic identity seed
  --variants <n>          Number of variants (default 1)
  --intensity <0..1>      How far identity may drift from the midpoint
  --lock <identity.path>  Prevent a path from varying (repeatable)
  --trait <path>=<value>  Force an identity path to a value (repeatable)

World options (world):
  --seed <string>         World seed
  --name <string>         World name
  --style <wow|got|hybrid>
  --regions <n>           Number of regions (default 2)
  --settlements <n>       Settlements per region (default 2)
  --size-km <n>           World size in kilometres
  --danger <0..1>         Base danger
  --magic <0..1>          Base magic level
  --obj <path>            Also write an OBJ/MTL settlement blockout
  --json                  Emit the world plan as JSON

Examples:
  lattice resolve --class character --category humanoid --style stylized --platform mobile --quality game --preset preset.character.stylized_npc
  lattice texture --class character --category humanoid --style realistic --platform pc --quality hero --preset preset.character.hero_realistic
  lattice vary --class character --category humanoid --seed crowd-01 --variants 5 --json
  lattice world --seed realm-01 --regions 2 --settlements 2 --style hybrid
  lattice world --seed realm-01 --obj out/realm.obj --json
  lattice parse "Build a fluffy realistic wolf creature in the snowy forest at night for a mobile RPG"
  lattice resolve --class prop --category weapon --platform pc --quality hero --json
  lattice similar --class character --tags npc,stylized
`;
}

function requireClass(raw: string | undefined): AssetClass {
  if (!raw) throw new Error("--class is required.");
  if (!(ASSET_CLASSES as readonly string[]).includes(raw)) {
    throw new Error(`Unknown class "${raw}". Expected one of: ${ASSET_CLASSES.join(", ")}.`);
  }
  return raw as AssetClass;
}

function readWorldStyle(raw: string | undefined): WorldStyle {
  if (!raw) return "hybrid";
  if (["wow", "stylized", "warcraft"].includes(raw)) return "wow";
  if (["got", "grounded", "realistic", "medieval"].includes(raw)) return "got";
  if (["hybrid", "mix"].includes(raw)) return "hybrid";
  throw new Error(`Unknown world style "${raw}". Use wow, got or hybrid.`);
}

function main(argv: readonly string[]): number {
  const parsed = parseArgs(argv);
  const command = parsed.positionals[0] ?? "help";
  const registry = createDefaultRegistry();

  switch (command) {
    case "help":
      process.stdout.write(`${help()}\n`);
      return 0;

    case "validate": {
      const diagnostics = registry.validate();
      if (diagnostics.length === 0) {
        process.stdout.write(`Lattice is valid: ${registry.cells.length} cells.\n`);
        return 0;
      }
      for (const diagnostic of diagnostics) {
        process.stdout.write(
          `[${diagnostic.severity}] ${diagnostic.code}: ${diagnostic.message}\n`,
        );
      }
      return diagnostics.some((diagnostic) => diagnostic.severity === "error") ? 1 : 0;
    }

    case "list": {
      const layer = one(parsed, "layer") as Layer | undefined;
      const assetClass = one(parsed, "class") as AssetClass | undefined;
      const cells = registry.list({ layer, class: assetClass });
      for (const cell of cells) {
        process.stdout.write(`${cell.id}\t${cell.layer}\t${cell.name}\n`);
      }
      process.stdout.write(`\n${cells.length} cells.\n`);
      return 0;
    }

    case "show": {
      const id = parsed.positionals[1];
      if (!id) throw new Error("lattice show needs a cell id.");
      const cell = registry.get(id);
      if (!cell) throw new Error(`Unknown cell "${id}".`);
      process.stdout.write(`${JSON.stringify(cell, null, 2)}\n`);
      return 0;
    }

    case "similar": {
      const matches = registry.similar({
        class: one(parsed, "class") as AssetClass | undefined,
        category: one(parsed, "category"),
        tags: many(parsed, "tag"),
        facets: many(parsed, "facet") as Facet[],
        limit: Number(one(parsed, "limit") ?? 10),
      });
      for (const match of matches) {
        process.stdout.write(
          `${match.score.toFixed(3)}\t${match.layer}\t${match.cellId}\t${match.name}\t${match.reasons.join(" ")}\n`,
        );
      }
      return 0;
    }

    case "resolve": {
      const resolved = registry.resolve(requestFromArgs(parsed));
      if (has(parsed, "json")) {
        process.stdout.write(`${JSON.stringify(resolved, null, 2)}\n`);
      } else {
        process.stdout.write(`${renderMarkdown(resolved)}\n`);
      }
      return resolved.diagnostics.some((diagnostic) => diagnostic.severity === "error")
        ? 1
        : 0;
    }

    case "texture": {
      const resolved = registry.resolve(requestFromArgs(parsed));
      const plan = buildTexturePlan(resolved);
      if (has(parsed, "json")) {
        process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
      } else {
        process.stdout.write(`${renderTexturePlan(plan)}\n`);
      }
      const hasError =
        resolved.diagnostics.some((diagnostic) => diagnostic.severity === "error") ||
        plan.checks.some((check) => check.severity === "error");
      return hasError ? 1 : 0;
    }

    case "vary": {
      const count = readNumber(parsed, "variants", 1);
      const intensity = readNumber(parsed, "intensity", 1);
      if (count < 1) throw new Error("--variants must be at least 1.");
      if (intensity < 0 || intensity > 1) {
        throw new Error("--intensity must be between 0 and 1.");
      }
      const overrides: Record<string, unknown> = {};
      for (const raw of parsed.flags.get("trait") ?? []) {
        const [path, value] = parseTrait(raw);
        overrides[path] = value;
      }
      const variants = registry.vary(requestFromArgs(parsed), {
        seed: one(parsed, "seed") ?? "demo",
        count,
        intensity,
        locks: many(parsed, "lock"),
        overrides,
      });
      if (has(parsed, "json")) {
        process.stdout.write(`${JSON.stringify(variants, null, 2)}\n`);
      } else {
        process.stdout.write(`${renderVariations(variants)}\n`);
      }
      return variants.some((variant) =>
        variant.diagnostics.some((diagnostic) => diagnostic.severity === "error"),
      )
        ? 1
        : 0;
    }

    case "world": {
      const plan = generateWorld({
        seed: one(parsed, "seed") ?? "realm",
        name: one(parsed, "name"),
        style: readWorldStyle(one(parsed, "style")),
        regions: readNumber(parsed, "regions", 2),
        settlementsPerRegion: readNumber(parsed, "settlements", 2),
        sizeKm: parsed.flags.has("size-km") ? readNumber(parsed, "size-km", 20) : undefined,
        danger: readNumber(parsed, "danger", 0.4),
        magic: readNumber(parsed, "magic", 0.5),
      });

      if (has(parsed, "json")) {
        process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
      } else {
        process.stdout.write(`${renderWorld(plan)}\n`);
      }

      const objFlag = one(parsed, "obj");
      if (objFlag) {
        const objPath = resolvePath(objFlag);
        const mtlPath = objPath.replace(/\.obj$/i, "") + ".mtl";
        const { obj, mtl } = worldToObj(plan, basename(mtlPath));
        mkdirSync(dirname(objPath), { recursive: true });
        writeFileSync(objPath, obj);
        writeFileSync(mtlPath, mtl);
        process.stderr.write(`Wrote ${objPath} and ${mtlPath}\n`);
      }
      return 0;
    }

    case "parse": {
      const text = parsed.positionals.slice(1).join(" ").trim();
      if (!text) throw new Error('lattice parse needs a sentence, e.g. lattice parse "build a hut in the forest".');
      const frames = parseText(text);
      if (has(parsed, "json")) {
        process.stdout.write(`${JSON.stringify(frames, null, 2)}\n`);
      } else {
        process.stdout.write(`${renderFramesMarkdown(frames)}\n`);
      }
      return 0;
    }

    default:
      process.stderr.write(`Unknown command "${command}".\n\n${help()}\n`);
      return 1;
  }
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
