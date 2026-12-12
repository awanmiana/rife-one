# Texture and grooming plans

`buildTexturePlan(resolved)` turns a resolved lattice into a concrete surface plan. It is the bridge between a standard and a renderer, shader graph, groomer or DCC tool.

```ts
import { createDefaultRegistry, buildTexturePlan, renderTexturePlan } from "@rife/lattice";

const registry = createDefaultRegistry();
const resolved = registry.resolve({
  class: "character",
  category: "humanoid",
  style: "realistic",
  platform: "pc",
  quality: "hero",
  preset: "preset.character.hero_realistic",
});

const plan = buildTexturePlan(resolved);
console.log(renderTexturePlan(plan));
```

## How material families activate

Archetypes declare what an asset is made of:

```ts
// character.humanoid
append("surface.material.families", ["skin", "hair", "eyes", "cloth"])
```

Material cells are conditional on those families:

```ts
// material.hair
{
  path: "surface.shader.models",
  op: "append",
  value: "hair_anisotropic",
  when: cond("surface.material.families", "includes", "hair"),
}
```

This keeps a humanoid from inheriting fur rules, a weapon from inheriting skin rules, and a creature from inheriting cloth rules.

## What the plan contains

| Field | Meaning |
| --- | --- |
| `families` | Declared material families. |
| `resolution` | Literal value, maximum, and allowed power-of-two set. |
| `texelDensity` | Min/max pixels per metre. |
| `maps` | Required maps with colour space, channels and ORM packing. |
| `layers` | Ordered macro/meso/micro detail layers. |
| `grooming` | Hair, fur or feather modes, strand maps and notes. |
| `shaderModels` | E.g. `skin_sss`, `hair_anisotropic`, `cloth_sheen`. |
| `checks` | Errors, warnings and info about missing or contradictory detail. |
| `summary` | One-line count of the plan. |

## Maps and colour spaces

Canonical map names are lower camel case: `baseColor`, `normal`, `roughness`, `metallic`, `ao`, `height`, `opacity`, `anisotropy`, `sss`, `flow`, `direction`, `mask`, `emissive`.

- sRGB: `baseColor`, `emissive`, `sss`
- Linear: everything else

With ORM packing:

```
R = ambient occlusion
G = roughness
B = metallic
```

## Detail layers

A layer is data, not prose:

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

Bands are ordered `macro → meso → micro`. The plan preserves that order.

## Grooming

Hair, fur and feathers get an explicit grooming object:

```ts
{
  kinds: ["hair"],
  modes: { hair: "hybrid" },
  strandMaps: ["opacity", "anisotropy", "flow"],
  notes: ["Keep the anisotropy tangent aligned to the strand."]
}
```

The material recipes also require the maps and QA that make grooming believable: alpha coverage, anisotropy direction, hair AO, shell counts and LOD matching.

## Checks

Examples of what the planner catches:

- skin without an SSS map
- hair, fur or feathers without opacity
- grooming without strand maps
- no micro detail
- normal maps without tangents
- texture resolution above a mobile/VR/web budget
- texel density below 128 px/m
- anisotropic shading without an anisotropy map
- incomplete ORM packing
- duplicate or malformed detail layers

Errors make the plan unshippable. Warnings are decisions still to make.

## Extending a material

Add a cell to `src/data/texturing.ts`:

```ts
{
  id: "material.wax",
  layer: "facet",
  name: "Wax material",
  summary: "Soft translucent wax with subsurface and fingerprints.",
  selector: { all: true },
  constraints: [
    {
      path: "surface.shader.models",
      op: "append",
      value: "wax_sss",
      when: cond("surface.material.families", "includes", "wax"),
    },
    {
      path: "surface.maps.required",
      op: "append",
      value: ["sss", "thickness"],
      when: cond("surface.material.families", "includes", "wax"),
    },
  ],
}
```

Then declare `wax` from an archetype and add a detail layer if you want the planner to see a recipe.

## Limits

The plan does not render pixels. It defines what must exist, at what scale, in what colour space, in what order and with what validation. A shader graph, procedural generator, DCC tool or trained texture model executes it.
