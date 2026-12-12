# API reference

The package is ESM and ships TypeScript declarations.

```ts
import {
  LatticeRegistry,
  createDefaultRegistry,
  resolveLattice,
  buildTexturePlan,
  generateVariations,
  withVariation,
} from "@rife/lattice";
```

## Registry

```ts
const registry = createDefaultRegistry();
// or: new LatticeRegistry(myCells)
```

| Method | Purpose |
| --- | --- |
| `get(id)` | Look up a cell. |
| `has(id)` | Whether a cell exists. |
| `list({ layer?, class? })` | Filter cells. |
| `validate()` | Return `Diagnostic[]` for duplicate ids, missing parents, cycles and bad constraints. |
| `assertValid()` | Throw if validation has errors. |
| `resolve(request)` | Resolve a request into a `ResolvedLattice`. |
| `vary(request, options?)` | Generate identity variants and verify kind preservation. |
| `similar(query)` | Rank related cells. |

## Resolving

```ts
const resolved = registry.resolve({
  class: "character",
  category: "humanoid",
  style: "realistic",
  platform: "pc",
  quality: "hero",
  preset: "preset.character.hero_realistic",
  tags: ["npc"],
  include: ["character.humanoid"],
  exclude: ["profile.quality.cinematic"],
  strict: false,
  overrides: [
    { path: "appearance.hair.color", op: "set", value: "#4f2d1a" },
  ],
});
```

`LatticeRequest` fields:

| Field | Meaning |
| --- | --- |
| `class` | Required asset class. |
| `category` | Category string matched by selector globs. |
| `tags` | Tags matched by selectors. |
| `platform` | `mobile`, `pc`, `console`, `vr`, `web`, etc. |
| `style` | `stylized`, `semi-real`, `realistic`, `hyperreal`, etc. |
| `quality` | `prototype`, `game`, `hero`, `cinematic`, etc. |
| `preset` | Force-include a preset cell. |
| `include` / `exclude` | Force or suppress cells. |
| `includeRecommended` | Turn recommended values into defaults. Defaults to `true`. |
| `overrides` | Instance-level constraints; highest stratum. |
| `strict` | Missing required values become errors instead of warnings. |

`ResolvedLattice` contains:

```ts
{
  request,
  spec,          // nested object
  flat,          // canonical path -> value
  envelopes,     // path -> { min, max, allowed, patterns, required, recommended }
  provenance,    // path -> ordered ProvenanceEntry[]
  cells,         // applied cells, generic -> specific
  constraints,   // applied constraints
  tasks,         // resolved task objects
  taskOrder,     // dependency-ordered task ids
  budgets,       // numeric budget paths
  recommendations,
  diagnostics,
}
```

`resolveLattice(cells, request)` is the standalone form used by the registry.

## Texturing

```ts
const plan = buildTexturePlan(resolved);
```

`TexturePlan` contains:

```ts
{
  families,        // e.g. ["skin", "hair", "eyes", "cloth"]
  resolution,      // { value?, max?, allowed? }
  texelDensity,    // { min?, max? }
  maps,            // TextureMapPlan[]
  layers,          // ordered macro/meso/micro DetailLayer[]
  grooming,        // hair/fur/feathers plan, when relevant
  shaderModels,
  checks,          // TextureCheck[]
  summary,
}
```

`renderTexturePlan(plan)` returns a Markdown document.
See [TEXTURING.md](TEXTURING.md).

## Identity variation

```ts
const variants = registry.vary(request, {
  seed: "crowd-01",
  count: 5,
  intensity: 0.8,
  locks: ["appearance.hair.color"],
  overrides: { "identity.age": 34 },
});
```

`VariationOptions`:

| Field | Meaning |
| --- | --- |
| `seed` | Deterministic seed. Same seed + request = same identity. |
| `count` | Number of variants. |
| `intensity` | `0..1`; shrinks numeric spreads and optional marks. |
| `locks` | Identity paths that random variation must not write. |
| `overrides` | Forced identity values; these win over locks. |
| `verify` | Registry verification. Defaults to `true`; `generateVariations` alone ignores it. |

`IdentityVariation` contains `traits`, `colors`, `materials`, `marks`,
`overrides`, `signature`, `seed`, `kind`, `archetype`, `label`, `lockedPaths`
and `diagnostics`.

```ts
const resolvedVariant = registry.resolve(withVariation(request, variants[0]));
const variantTexture = buildTexturePlan(resolvedVariant);
```

Standalone helpers:

- `generateVariations(resolved, options)`
- `generateVariation(resolved, options)`
- `withVariation(request, variation)`
- `renderVariations(variants)`

See [VARIATION.md](VARIATION.md).

## Similarity

```ts
registry.similar({
  class: "character",
  category: "humanoid",
  tags: ["npc", "stylized"],
  facets: ["rig"],
  limit: 10,
});
```

Returns `SimilarityMatch[]` with `cellId`, `name`, `layer`, `score` and
human-readable `reasons`.

## CLI

```bash
lattice validate
lattice list [--layer <layer>] [--class <class>]
lattice show <cell-id>
lattice similar [--class <class>] [--category <category>] [--tag a,b] [--facet geometry]
lattice resolve --class <class> [options]
lattice texture --class <class> [options]
lattice vary --class <class> [options]
```

Shared options include `--category`, `--tag`, `--platform`, `--style`,
`--quality`, `--preset`, `--include`, `--exclude`, `--set path=value`,
`--strict`, `--json` and `--markdown`.

Variation adds `--seed`, `--variants`, `--intensity`, `--lock` and `--trait`.

Run `lattice help` for the full text.
