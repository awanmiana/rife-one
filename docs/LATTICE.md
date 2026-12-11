# Lattice: design notes

## Why a lattice instead of a checklist

A 3D asset standard is not a flat checklist. A sword and a hero character share
the same unit system, PBR conventions, naming rules and provenance requirements,
but they disagree about rigging, collision, animation, texel density and LODs.
A checklist either duplicates the shared rules or becomes so vague that it is
useless.

A lattice models the standard as a **directed acyclic graph of small statements**
with inheritance and a merge algebra. Shared rules live once at the top. A
domain adds what is true of every character. An archetype adds what is true of
humanoids. A facet adds conditional cross-cutting rules. A profile adds style,
platform and quality. A preset closes the last gap. An instance override wins.

The result is not a taxonomy of names. It is a **constraint compiler**.

## The seven strata

| Stratum | Question it answers | Examples |
| --- | --- | --- |
| `axiom` | What is true of every 3D asset? | metres, +Y up, PBR, UVs, naming, provenance, glTF |
| `domain` | What kind of thing is this? | character, prop, environment, vehicle |
| `archetype` | What family inside that kind? | humanoid, quadruped, weapon, modular kit |
| `facet` | What cross-cutting system applies? | geometry, surface, rig, motion, physics, runtime |
| `profile` | Under what conditions? | stylized, mobile, hero quality |
| `preset` | What is the ready-made recipe? | stylized NPC, sci-fi weapon, modular dungeon |
| `instance` | What did this particular request decide? | triangle cap, asset id, licence, one-off override |

Layer order is the application order. A deeper stratum is not automatically
"more important" in a vague sense; it is simply later and therefore more
specific. Within a stratum, `priority` and selector specificity break ties.

## A cell

```ts
interface LatticeCell {
  id: string;
  layer: Layer;
  name: string;
  summary: string;
  extends?: string[];
  selector?: Selector;
  priority?: number;
  tags?: string[];
  facets?: Facet[];
  constraints?: Constraint[];
  crossRules?: CrossRule[];
  tasks?: PipelineTask[];
}
```

A cell should be **small and falsifiable**. Prefer ten narrow cells over one
giant cell. A cell that says "characters are good" is useless. A cell that says
"a humanoid needs five fingers per hand and at least twenty face blendshapes"
can be validated, overridden and tested.

### Selectors

A selector matches a request by class, category glob, tags, platform, style or
quality. No selector means the cell is abstract and only arrives through
`extends`, `include` or `preset`.

```ts
selector: {
  classes: ["character"],
  categories: ["humanoid", "humanoid.*", "npc*"],
  styles: ["stylized", "semi-real"],
}
```

Axioms and facets use `{ all: true }` because they apply to everything.

## The merge algebra

Each path has one state:

```ts
{
  value, min, max, allowed, required, forbidden,
  recommended, regexes, provenance
}
```

Constraints fold into that state in application order.

| Op | Behaviour | Conflict handling |
| --- | --- | --- |
| `set` | assign a literal | later wins; previous value is stored in provenance |
| `default` | assign only if absent | first wins |
| `min` | raise a lower bound | `max(existing, new)` |
| `max` | lower an upper bound | `min(existing, new)` |
| `range` | set/intersect both bounds | empty range is an error |
| `oneOf` | intersect allowed sets | empty set is an error |
| `required` | mark path mandatory | missing value: warning, or error in strict mode |
| `forbidden` | mark path disallowed | supplied value: error, removed from output |
| `recommended` | suggest a path or value | value becomes a default only when enabled |
| `append` | add unique items to an array | non-array target is an error |
| `merge` | deep-merge an object | later keys win |
| `regex` | validate a string pattern | every literal must match |

This is why budgets compose. Mobile says `triangles ≤ 45 000`, stylized says
`≤ 80 000`, game quality says `LOD count ≥ 3`, and the resolved asset gets the
tightest limits without any cell needing to know about the others.

### Literals versus envelopes

A constraint can exist without a literal value. `max("geometry.budget.triangles",
45000)` produces an **envelope**, not a fake default. The brief can say "this path
is capped at 45 000" while leaving the actual number to the asset.

This distinction matters for generative pipelines: an envelope is a hard
condition, a literal is a decision, and a recommendation is advice.

### Conditions

Constraints, cross-rules and tasks can be conditional:

```ts
{
  path: "rig.skin.maxInfluences",
  op: "max",
  value: 4,
  when: cond("rig.required", "eq", true),
}
```

Conditions are evaluated against the state at the moment the constraint is
applied. That is why strata matter: a domain sets `rig.required` before the rig
facet checks it. Cross-rules run against the final spec and catch invariants
that cannot be expressed in application order.

## Provenance

Every path keeps an ordered list:

```ts
{
  cellId: "profile.platform.mobile",
  layer: "profile",
  priority: 0,
  op: "max",
  value: 2048,
  previousValue: 4096,
}
```

Provenance makes the brief debuggable. When a texture budget is 1024 instead of
4096, the answer is one query away: the preset capped it, and mobile would have
capped it at 2048 anyway.

## Diagnostics

The resolver reports:

- `constraint.missing_required` - required path with no value (warning by default, error in strict mode)
- `constraint.forbidden_value` - a forbidden path received a value
- `constraint.empty_range` / `constraint.empty_enum` - contradictory constraints
- `constraint.below_min` / `constraint.above_max` / `constraint.not_in_enum`
- `constraint.ambiguous_override` - two cells in the same stratum and priority write different literals
- `cross_rule.*` - semantic rules over the final spec
- `registry.cycle` / `registry.missing_parent`
- `task.cycle` / `task.missing_dependency`

An asset brief with an error is not shippable. Warnings are decisions that have
not been made yet.

## The texture and grooming branch

Texturing is not one facet. It is a branch of conditional material cells under
the surface facet. The activation path looks like this:

```
character.humanoid
  append surface.material.families = ["skin", "hair", "eyes", "cloth"]

material.skin   when families includes "skin"
material.hair   when families includes "hair"
material.eyes   when families includes "eyes"
material.fabric when families includes "cloth"
```

Each material cell contributes:

- a shader model (`skin_sss`, `hair_anisotropic`, `cloth_sheen`...),
- required maps and their colour spaces,
- a macro/meso/micro detail stack,
- material-specific ranges and enums,
- QA gates,
- pipeline tasks.

A detail layer is data, not prose:

```ts
{
  id: "skin.pores",
  family: "skin",
  band: "micro",
  target: "normal",
  blend: "normal",
  opacity: 0.35,
  mask: "ao_and_curvature",
  source: "procedural",
  notes: "Vary pore radius and density by region. Do not tile visibly."
}
```

`buildTexturePlan(resolved)` compiles the resolved spec into a `TexturePlan`:
material families, resolution envelope, texel density, maps with colour
spaces and channel packing, ordered detail layers, grooming data, shader
models and texture QA checks. That plan is what a DCC tool, a shader graph, a
procedural generator or a texture-generation model would consume.

The grooming branch is deliberately explicit: hair, fur and feathers need
strand maps, anisotropy, clump/frizz/flyaway layers, undercoat or barb layers,
alpha coverage checks and LOD matching. "Fluffy" is not a vibe; it is a set of
groom layers, maps and silhouette tests.

Realism also needs the boring parts: energy-conserving shading, correct tangent
space, reoriented normal blending, non-destructive masks, histogram and seam
checks, and lookdev under neutral HDRI. Those are cells too.

## Kind-specific identity variation

A lattice can define a kind without collapsing every instance of that kind into
the same asset. Variation is the layer that keeps the kind fixed while changing
identity.

The contract is enforced by namespace allowlisting. Variation may write:

```
identity.*
appearance.*
surface.variation.*
material.variation.*
presentation.palette.*
```

It may not write `meta.*`, `rig.*`, `physics.*`, `geometry.*`,
`surface.material.families`, `interchange.*` or any other structural path. A
structural write is refused with `variation.structural-write`.

The engine also keeps a structural signature: class, category, archetype cells,
material families, rig skeleton type and collision shape. After each variant it
re-resolves the request with the variation overrides appended and compares the
signature. A mismatch is `variation.changed-kind`.

Generation is seeded:

```
seed -> FNV-1a -> mulberry32 -> trait draws
```

The same seed and request produce the same identity. A crowd can use
`crowd-01`, `crowd-02`, ... while a saved character keeps its seed forever.

Generators are selected by asset class and then specialised by archetype:

- a humanoid varies face proportions, skin tone/undertone, hair, eyes, body,
  wardrobe, age and marks;
- a mechanical character varies metal, finish, emissive hue, wear and decals;
- a quadruped varies fur, pattern and eye colour; an avian varies feathers and
  a crest; an aquatic creature varies scales and iridescence;
- a weapon varies finish, camo, grip, wear and emissive colour;
- a biome varies a coherent palette and season-correlated weather;
- a building varies era, facade palette, roof, trim and window glow;
- a car varies paint, livery, interior, glass tint and lights;
- a tree varies bark, leaf, season, health and wind phase;
- a VFX varies colour ramp, intensity, speed, scale and turbulence.

`intensity` shrinks numeric spreads toward the midpoint and suppresses optional
marks. `locks` prevents a path from varying. `overrides` force a path to a value.
The output is a set of traits, colours, material patches, marks and `set`
constraints, ready to feed a renderer, shader graph, groomer, face-rig solver or
another lattice request. `withVariation(request, variant)` performs that last
step by appending the variant overrides to the request.

This is not a mesh or image generator. It is the identity parameter space that
such a generator would sample.

## The task graph

Constraints describe the target. Tasks describe how to get there. Each task has
a stage, details, optional facet tags and dependencies. After the spec resolves,
tasks are deduplicated, filtered by their conditions and topologically sorted.

This is the bridge to production: the same brief can generate a Blender
checklist, an Unreal import plan, a prompt sequence or a review form.

## Similarity

`registry.similar({ class, category, tags, facets })` scores cells by:

- class match,
- exact or family category match,
- Jaccard overlap of tags,
- facet overlap,
- a small bonus for deeper, more actionable strata.

It is deliberately simple. The interface is the point: it can later be backed
by embeddings, a vector store or a learned ranker without changing the caller.

## Authoring rules

1. **Put a rule at the shallowest stratum where it is always true.** If it only
   applies to weapons, it does not belong in the prop domain.
2. **Use `min`/`max`/`oneOf` for budgets, not `set`.** `set` is for decisions.
3. **Do not invent placeholder literals.** Use `recommended` without a value or
   leave the path open.
4. **One concept per path.** `geometry.uv.paddingPx`, not `geometry.uv.stuff`.
5. **Conditional facets should key off values set earlier.** Otherwise move the
   invariant into a cross-rule.
6. **Every numeric cap needs a reason and a target.** A budget without a device
   class is theatre.
7. **Tasks should be executable.** "Make it good" is not a task. "Check
   normalisation, influence count and unassigned vertices" is.
8. **Deprecate, don't silently mutate.** Cells have a status and can be replaced
   by a new id.

## How this relates to Meshy-style generation

The generative model is one component:

```
brief → lattice contract → [generator] → candidate asset → validators → review
```

Lattice owns the contract, the validators and the review. It can stay the same
when the generator changes. That is deliberate: a studio should not rewrite its
asset standard every time a new model appears.

A future adapter could take a resolved brief and produce:

- a text prompt plus negative prompt,
- a control image or blockout,
- a multi-view reference sheet,
- a generation request with topology and texture budgets,
- a retopology and rigging plan,
- an acceptance test suite for the returned asset.

## Limits

- The built-in lattice is opinionated toward real-time game assets.
- Conditions are order-sensitive by design; cross-rules cover the rest.
- There is no geometric validator yet; the resolved spec is a contract, not a mesh checker.
- The texture plan is a plan, not a renderer. It does not synthesise pixels or strands by itself.
- Identity variation outputs parameters, not meshes, textures or animations.
- Similarity is lexical, not semantic.
- The model generator is out of scope. This is the lattice, not the model.
