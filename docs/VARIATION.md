# Identity variation

Variation answers a narrow question: **given an asset of a fixed kind, what makes this instance different from another instance of the same kind?**

It is seeded, kind-specific and structurally locked.

```ts
const variants = registry.vary(request, {
  seed: "crowd-01",
  count: 5,
  intensity: 0.8,
  locks: ["appearance.hair.color"],
  overrides: { "identity.age": 34 },
});
```

## What may vary

Only these namespaces:

```
identity.*
appearance.*
surface.variation.*
material.variation.*
presentation.palette.*
```

Anything else is refused with `variation.structural-write`.

The registry also re-resolves each variant and compares a structural signature:

- asset class
- category
- archetype cells
- material families
- rig skeleton type
- collision shape

A mismatch is reported as `variation.changed-kind`.

## Determinism

Same seed and request produce the same identity:

```
seed -> FNV-1a -> mulberry32 -> trait draws
```

Use `crowd-01`, `crowd-02`, ... for a crowd, or store a character's seed so its face and palette never change between sessions.

## Intensity

`intensity` is `0..1`.

- Numeric ranges shrink toward their midpoint.
- Optional marks and accessories become less likely.
- Categorical identity choices still resolve; an asset always has an identity.

## Locks and forced values

- `locks` prevents random variation from writing a path.
- `overrides` forces a path to a value and wins over a lock.
- Literal identity overrides already present on the request are treated as locks, so explicit decisions are not silently replaced.
- Structural locks are always present.

Locked paths are reported in `variation.lockedPaths`.

## Kind-specific dimensions

| Kind | Examples |
| --- | --- |
| character | age, presentation, temperament, face proportions, skin tone, melanin, undertone, SSS, roughness, hair colour/style/curl, eye colour/shape, body build, height, wardrobe, marks, glasses, tattoos |
| creature | size class, body length, diet, activity cycle, social behaviour, coat/scale/feather palette, pattern, eye colour, fur/feather/scale detail, horn shape, bioluminescence |
| prop | condition, age, wear, dirt, rust, paint finish, decals, weapon camo/grip, furniture wood/upholstery, artifact inlay/glow |
| environment | biome palette, season, season-correlated weather, wetness, snow, moss, dust, saturation, interior or kit palette |
| architecture | era, condition, age, weathering, facade/roof/trim palette, window glow, signage, interior palette |
| vehicle | condition, age, paint, accent, finish, livery, decal, wear, rust, glass tint, light colour, interior, wheel style, mech heat glow |
| vegetation | bark and leaf colours, season, health, density, autumn amount, wind phase/strength, canopy shape, flowers |
| vfx | colour ramp, primary/secondary colour, emitter shape, intensity, saturation, speed, scale, lifetime, turbulence, flicker |

## Output

```ts
interface IdentityVariation {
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
```

The `overrides` are ordinary `set` constraints. Feed them back with:

```ts
const resolved = registry.resolve(withVariation(request, variants[0]));
const texture = buildTexturePlan(resolved);
```

Or render them:

```ts
console.log(renderVariations(variants));
```

## Limits

This produces identity parameters, not meshes, textures or animations. A face-rig solver, shader graph, groomer or renderer still has to consume them. The point is that the identity space is explicit, reproducible and kind-safe.
