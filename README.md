# Lattice

**A layered constraint system for 3D asset standards, generation briefs and production pipelines.**

Meshy is not "a 3D model with good textures". It is a trained generative model plus a cloud inference product. I can't rebuild that model here, and neither can a prompt. What I *can* build is the layer that sits around any generator, artist or pipeline: a precise, inheritable definition of what an asset must be.

That is Lattice.

It turns a vague request like "make a stylized NPC" into a resolved contract: coordinate frame, topology rules, PBR channels, texture budgets, rig requirements, animation set, collision, LODs, platform limits, provenance, review gates and an ordered task graph.

```
axiom  →  domain  →  archetype  →  facet  →  profile  →  preset  →  instance
generic                                                               literal
```

Each stratum only adds what it knows. Nothing is duplicated. Conflicting budgets compose with `min`/`max`. Literal overrides keep provenance. The result is a brief that a human, a DCC pipeline or a generative model can consume.

## Quick start

```bash
npm install
npm run build

# Check the built-in lattice
node dist/cli.js validate

# Resolve a complete character brief
node dist/cli.js resolve \
  --class character --category humanoid \
  --style stylized --platform mobile --quality game \
  --preset preset.character.stylized_npc

# Compile the texture and grooming plan for a realistic hero
node dist/cli.js texture \
  --class character --category humanoid \
  --style realistic --platform pc --quality hero \
  --preset preset.character.hero_realistic

# Generate five distinct NPC identities from one kind
node dist/cli.js vary \
  --class character --category humanoid \
  --style realistic --platform pc --quality hero \
  --seed crowd-01 --variants 5

# Generate an open-world plan and a low-poly blockout
node dist/cli.js world \
  --seed realm-01 --regions 2 --settlements 2 \
  --style hybrid --obj out/realm.obj

# Deconstruct an English request into semantic roles
node dist/cli.js parse \
  "Build a fluffy realistic wolf creature in the snowy forest at night for a mobile RPG"

# Machine-readable output
node dist/cli.js resolve --class prop --category weapon --platform pc --quality hero --json
```

Or use the library:

```ts
import { createDefaultRegistry, renderMarkdown } from "@rife/lattice";

const registry = createDefaultRegistry();
const resolved = registry.resolve({
  class: "character",
  category: "humanoid",
  style: "stylized",
  platform: "mobile",
  quality: "game",
  preset: "preset.character.stylized_npc",
});

console.log(renderMarkdown(resolved));
console.log(resolved.budgets);
```

## What a resolution gives you

- **A literal spec** (`resolved.flat` / `resolved.spec`) with every value that is known.
- **Open envelopes** for constraints that have no literal value yet, such as "triangle budget ≤ 45 000" or "head units between 4 and 7".
- **Provenance** per path: which cell set the value and what it replaced.
- **Budgets** extracted from budget paths.
- **A task graph** in dependency order, from blockout to final review.
- **Diagnostics**: missing required values, forbidden combinations, empty enums, ambiguous overrides and cross-rule violations.
- **Applied cells**, sorted from generic to specific.

For texturing there is a second compiler:

```ts
import { buildTexturePlan } from "@rife/lattice";

const plan = buildTexturePlan(resolved);
// families, maps, channel packing, detail layers, grooming, QA checks
```

For identity variation there is a third:

```ts
const [variant] = registry.vary(request, { seed: "npc-042", count: 1 });
// traits, colours, material patches, marks, identity overrides, diagnostics
```

Variation is seeded, kind-specific and structurally locked: it may change faces,
skin, hair, colour, wear, palettes and patterns, but never the asset class,
archetype, rig type, collision type or material families.

A trimmed example:

```text
# Lattice brief

**character** / humanoid · stylized · mobile · game
Preset: `preset.character.stylized_npc`

## Applied cells
- `axiom.frame` (axiom)
- `domain.character` (domain)
- `character.humanoid` (archetype)
- `facet.rig` (facet)
- `profile.platform.mobile` (profile)
- `preset.character.stylized_npc` (preset)

## Resolved specification
- `meta.units`: m
- `rig.required`: true
- `animation.set`: ["idle","walk","run","jump", ...]

## Budgets
| Budget | Value |
| --- | ---: |
| `geometry.budget.triangles` | 45000 |

## Pipeline
- [ ] **blockout** · Character blockout (`character-blockout`)
- [ ] **rig** · Build and skin the rig (`rig-build`)
- [ ] **animate** · Author animation set (`animation-pass`)
```

## Data model

A cell is a small statement of intent:

```ts
{
  id: "character.humanoid",
  layer: "archetype",
  name: "Humanoid character",
  summary: "A bipedal character with a humanoid skeleton and face rig.",
  extends: ["domain.character"],
  selector: {
    classes: ["character"],
    categories: ["humanoid", "humanoid.*", "npc*"],
  },
  facets: ["rig", "motion", "surface", "geometry"],
  constraints: [
    set("rig.skeleton.type", "humanoid"),
    min("rig.face.blendshapes", 20),
    oneOf("rig.skeleton.profile", ["ue5", "mixamo", "rigify", "custom"]),
    append("animation.set", ["jump", "turn_left", "turn_right"]),
  ],
  crossRules: [
    {
      id: "animation-needs-rig",
      when: cond("animation.required", "eq", true),
      require: ["rig.required"],
      message: "An animated asset needs a rig.",
    },
  ],
  tasks: [
    {
      id: "face-rig",
      stage: "rig",
      title: "Face rig and blendshapes",
      dependsOn: ["rig-build"],
    },
  ],
}
```

### Constraint algebra

| Op | Meaning | Composition |
| --- | --- | --- |
| `set` | literal value | later, more specific cell wins; provenance records the replacement |
| `default` | literal only if absent | first writer wins |
| `min` / `max` | numeric bound | tightest bound wins |
| `range` | `[min, max]` | bounds intersect |
| `oneOf` | allowed set | sets intersect; empty intersection is an error |
| `required` | path must have a value | error in strict mode, warning otherwise |
| `forbidden` | path must not have a value | any supplied value is an error and is removed |
| `recommended` | suggested path/value | becomes a default only when enabled |
| `append` | add to an array | unique values, order preserved |
| `merge` | deep-merge an object | later keys win |
| `regex` | string pattern | every matching literal must satisfy it |

## How resolution works

1. **Select** cells whose selector matches the request, plus explicit `--include` / `--preset` cells.
2. **Close** over `extends`, so a child always brings its parents.
3. **Sort** by stratum, then priority, then selector specificity. The most specific statement is applied last.
4. **Fold** constraints into one state per path. Numeric bounds and allowed sets compose; literals override with provenance.
5. **Finalize** literals, envelopes and diagnostics.
6. **Build the task DAG** and evaluate cross-rules against the final spec.

The detailed design is in [docs/LATTICE.md](docs/LATTICE.md).

## Included lattice

89 cells ship in the box:

| Class | Archetypes |
| --- | --- |
| character | humanoid, mechanical |
| creature | quadruped, avian, aquatic, fantasy |
| prop | gameplay, weapon, hero, furniture |
| environment | exterior, interior, modular kit, terrain |
| architecture | building, modular kit, interior |
| vehicle | ground, air, mech |
| vegetation | tree, shrub, grass |
| vfx | particle |

Plus eight universal axioms, twenty-nine cross-cutting facets (including the texturing and grooming branch), style/platform/quality profiles and seven end-to-end presets.

## Identity variation

`registry.vary(request, options)` keeps the resolved kind fixed and varies only
the identity/appearance namespaces:

```
identity.*              age, presentation, face proportions, body, temperament
appearance.*            skin, hair, eyes, colours, patterns, wardrobe, wear, palette
surface.variation.*     material response that does not change the material family
material.variation.*    per-family colour/roughness/pattern patches
presentation.palette.*  optional presentation colours
```

Options:

```ts
{
  seed: "crowd-01",        // deterministic
  count: 5,               // variants
  intensity: 0.8,         // 0 = midpoint, 1 = full authored spread
  locks: ["appearance.hair.color"],
  overrides: { "identity.age": 34 },
}
```

Feed a variant back into the lattice with `withVariation(request, variant)`, then
resolve or compile its texture plan as usual.

Each variant is re-resolved and checked against the base structural signature:
class, category, archetype cells, material families, rig skeleton type and
collision shape. A change there is reported as `variation.changed-kind`.

The generators are kind-specific:

| Kind | Identity dimensions |
| --- | --- |
| character | face proportions, skin tone and undertone, hair, eyes, body, wardrobe, marks, age |
| creature | coat/scale/feather palette, pattern, eye colour, fur/feather/scale detail, horns, temperament |
| prop | finish, paint, wear, rust, decals, wood/leather/metal patches, emissive hue |
| environment | biome palette, season-correlated weather, wetness, snow, moss, interior or kit palette |
| architecture | era, facade/roof/trim palette, window glow, weathering, interior palette |
| vehicle | paint, finish, livery, decals, wear, glass tint, lights, interior |
| vegetation | bark and leaf colour, season, health, density, wind phase, flowers |
| vfx | colour ramp, hue, intensity, speed, scale, lifetime, turbulence, flicker |

It outputs parameters, not pixels or polygons. A renderer, shader graph, grooming
system or face-rig solver consumes those parameters.

## Language and intent frames

The lattice is not trained on English. A deterministic shallow parser can deconstruct an English request into a semantic frame:

```ts
import { parseText, renderFrame, frameToLatticeHint } from "@rife/lattice";

const [frame] = parseText(
  "Build a fluffy realistic wolf creature in the snowy forest at night",
);

frame.subject;  // optional
frame.object;   // "a fluffy realistic wolf creature"
frame.roles;    // where, when, what, ...
renderFrame(frame);
frameToLatticeHint(frame);
```

It extracts speech act, intent, predicate, subject, object, `who`, `what`, `when`, `where`, `why`, `how`, `which`, `howMany`, entities, attributes, confidence and unknown residue. It reconstructs a canonical sentence and can suggest a lattice request.

It is rule-based, explainable and deterministic. It is not a general language model and does not claim to understand arbitrary English.

## Open-world compiler

`generateWorld(options)` builds a seeded world plan above the asset lattice:

- regions with biomes, factions, danger, magic and palettes
- settlements: hamlets, villages, market towns, castle towns, harbors, monasteries, frontier camps
- buildings: huts, longhouses, shops, taverns, smithies, temples, keeps, gates, towers, wells, docks
- NPC roles, homes, workplaces and daily schedules
- livestock, wildlife, predators, birds, fish and fantasy fauna
- local quest hooks, encounters and landmark descriptions
- streaming cells with triangle, texture, draw-call and bone budgets
- OBJ/MTL blockout export for a level designer or DCC tool

Every generated building, NPC, creature and prop carries a lattice request, so the world can be resolved, varied and textured by the layers below it.

```ts
import { generateWorld, worldToObj, renderWorld } from "@rife/lattice";

const world = generateWorld({ seed: "realm-01", style: "hybrid", regions: 2 });
console.log(renderWorld(world));

const { obj, mtl } = worldToObj(world, "realm.mtl");
```

## Extending it

Add a cell to a data module, or create your own registry:

```ts
import { LatticeRegistry, type LatticeCell } from "@rife/lattice";

const myCells: LatticeCell[] = [
  {
    id: "studio.character.hero",
    layer: "preset",
    name: "Studio hero character",
    summary: "Our internal hero standard.",
    extends: ["character.humanoid"],
    constraints: [
      { path: "surface.texelDensity", op: "min", value: 1024 },
      { path: "runtime.lod.count", op: "min", value: 5 },
    ],
    tasks: [
      {
        id: "studio-approval",
        stage: "review",
        title: "Art director approval",
        dependsOn: ["hero-character-review"],
      },
    ],
  },
];

const registry = new LatticeRegistry(myCells);
registry.assertValid();
```

Selectors use simple globs (`humanoid*`, `environment.*`). A cell with no selector is abstract: it only applies through `extends`, `include` or `preset`.

## What this is not

- **Not a trained 3D generator.** It does not create meshes, textures or motion. It defines the contract those systems must satisfy.
- **Not a DCC replacement.** Blender, Houdini, Substance, Unreal and similar tools still do the work.
- **Not a fixed taxonomy.** The strata and merge algebra are the product; the built-in 3D cells are a strong starting library.

## Where it can go next

- Engine adapters that translate the resolved spec into Unreal, Unity, Godot or glTF validation rules.
- Generator adapters that turn the brief into prompts, control images, blockouts or Meshy/Tripo/Hunyuan requests.
- Embedding-based retrieval over cells, so "find me something like X but mobile" becomes a scored query.
- Automated checks for UVs, texel density, bone counts, material slots and file size.
- A review UI that shows provenance and lets an artist override one path without losing the parent rule.

## Documentation

- [Documentation index](docs/README.md)
- [Lattice design notes](docs/LATTICE.md)
- [API reference](docs/API.md)
- [Texture and grooming plans](docs/TEXTURING.md)
- [Identity variation](docs/VARIATION.md)
- [Open-world compiler](docs/WORLD.md)
- [Language and intent frames](docs/LANGUAGE.md)

## Layout

```
src/
  types.ts          vocabulary and data model
  resolve.ts        selection, merge algebra, task DAG, similarity
  texture.ts        texture/grooming plan compiler and QA
  variation/        seeded, kind-specific identity variation
  world/            open-world compiler, settlement layout and OBJ blockout
  language/         tokenizer, lexicon and shallow semantic intent parser
  registry.ts       registry and inheritance validation
  render.ts         Markdown brief renderer
  cli.ts            command line interface
  data/             axioms, facets, texturing, profiles, domains, archetypes, presets
docs/LATTICE.md     the design in depth
test/               node:test suite
```

MIT licensed.
