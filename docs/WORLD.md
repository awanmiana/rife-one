# Open-world compiler

The world compiler turns a seed into a structured open-world plan. It is the layer above the asset lattice: regions contain settlements, settlements contain buildings, NPCs, fauna, quests and props, and every generated asset carries a lattice request for later resolution.

It is not a renderer or a game engine. It produces world data, budgets and a blockout mesh that an engine or DCC tool can consume.

## Usage

```bash
node dist/cli.js world \
  --seed realm-01 \
  --regions 3 \
  --settlements 2 \
  --style hybrid \
  --danger 0.5 \
  --magic 0.6
```

Write a JSON plan and an OBJ/MTL blockout:

```bash
node dist/cli.js world \
  --seed realm-01 \
  --regions 2 \
  --settlements 2 \
  --obj out/realm.obj \
  --json > out/realm.json
```

## Styles

| Style | Intent |
| --- | --- |
| `wow` | Brighter readability, more villages and market towns, tighter real-time budget |
| `got` | Grounded medieval life, more hamlets and castle towns, heavier visual budget |
| `hybrid` | A middle ground |

These are original style profiles inspired by readability and groundedness, not reproductions of those properties.

## Output shape

```ts
WorldPlan {
  seed, name, style, sizeKm,
  regions: WorldRegion[],
  streaming: StreamingPlan,
  summary: WorldSummary
}
```

A region has:

```ts
{
  name, center, radiusM, biome, climate, danger, magic, faction,
  palette,
  settlements,
  landmarks
}
```

A settlement has:

```ts
{
  name, type, culture, faction, population,
  prosperity, defense, magic,
  position, radiusM, palette,
  buildings, npcs, fauna, quests, encounters, props
}
```

A building has a footprint, height, floors, occupants, position, rotation, palette, a lattice request and a variation seed. NPCs have roles, ages, temperaments, homes, workplaces and daily schedules. Fauna have species, roles and counts. Quests have types, givers, levels, summaries and rewards.

## Settlement types

- hamlet
- village
- market town
- castle town
- harbor
- monastery
- frontier camp

## Building types

Huts, longhouses, farmhouses, shops, taverns, smithies, temples, stables, keeps, gatehouses, watchtowers, market stalls, wells, warehouses, barracks, docks, guildhalls, libraries, mills, bakeries, butchers, apothecaries and town halls.

## NPC roles

Villagers, farmers, hunters, guards, merchants, blacksmiths, innkeepers, priests, nobles, children, elders, bards, alchemists, stablehands, fishers, miners, scribes, outlaws, knights, bakers and butchers.

Each role has a workplace preference and a schedule template: day work, dawn labour, patrol, market, forge, night taproom, temple, noble court or childhood.

## Fauna

Fauna are drawn from the biome and include livestock, wild animals, predators, birds, fish and fantasy creatures. The magic level raises the chance of fantasy fauna.

## Quests and encounters

Quest hooks are local: fetch, kill, escort, investigate, deliver, defend, social, explore and craft. Encounters are weighted by region danger and magic: bandits and wolves at low danger, trolls and undead at high danger, rare dragons at high magic.

## Streaming and budgets

The plan declares a cell size and a per-cell triangle, texture, draw-call and bone budget. Settlement cells are LOD0; wilderness cells are cheaper. The budget changes with the style profile, not with the world's kind.

## OBJ blockout

`worldToObj(plan)` returns OBJ and MTL text. The OBJ contains:

- one ground plane per region
- a wall box and gable roof per building
- wells, market stalls and docks
- tree, fence, cart, barrel, crate and lantern props

It is intentionally a blockout: the right scale, layout and material separation for a level designer to replace with real assets.

## Lattice hooks

Every generated element carries a request such as:

```ts
// building
{ class: "architecture", category: "building", tags: ["tavern", "village", "highland"] }

// NPC
{ class: "character", category: "humanoid", tags: ["npc", "innkeeper", "village"] }

// fauna
{ class: "creature", category: "quadruped", tags: ["predator", "wolf"] }

// tree
{ class: "vegetation", category: "tree", tags: ["world_dressing"] }
```

Those requests can be resolved by `LatticeRegistry`, varied with `registry.vary`, textured with `buildTexturePlan`, or routed to an external generator.

## What is still missing for a playable game

The compiler does not provide:

- a renderer, physics or networking runtime
- final meshes, textures, rigs or animation
- combat, progression, inventory or dialogue systems
- quest scripting, AI behaviour or navigation
- audio, UI, localization or live operations
- a trained generative model

Those are engine and production layers. The world compiler is the data spine they can share.
