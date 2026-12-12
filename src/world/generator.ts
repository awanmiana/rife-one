import { Random } from "../variation/prng.js";
import type { LatticeRequest } from "../types.js";
import {
  BIOMES,
  BUILDINGS,
  CULTURES,
  ENCOUNTER_CREATURES,
  FACTIONS,
  LANDMARK_DESCRIPTIONS,
  NPC_FIRST,
  NPC_SURNAME,
  QUEST_SUMMARIES,
  QUEST_TITLES,
  REGION_PREFIX,
  REGION_SUFFIX,
  ROLES,
  SCHEDULES,
  SETTLEMENTS,
  SETTLEMENT_PREFIX,
  SETTLEMENT_SUFFIX,
} from "./data.js";
import type { BiomeTemplate, BuildingTemplate } from "./data.js";
import type {
  BuildingFunction,
  BuildingPlan,
  EncounterType,
  FaunaRole,
  LandmarkPlan,
  LandmarkType,
  NpcPlan,
  NpcRole,
  PropType,
  QuestType,
  RenderBudget,
  SettlementPalette,
  SettlementPlan,
  SettlementType,
  StreamingCell,
  WorldOptions,
  WorldPlan,
  WorldRegion,
  WorldStyle,
} from "./types.js";

const NPC_TEMPERAMENTS = [
  "calm",
  "curious",
  "wary",
  "bold",
  "kind",
  "stern",
  "playful",
  "stoic",
  "anxious",
  "proud",
] as const;

const LANDMARK_TYPES: readonly LandmarkType[] = [
  "ruin",
  "shrine",
  "cave",
  "battlefield",
  "standing_stones",
  "dragon_roost",
  "watchtower",
  "crossroads",
  "mine",
  "waterfall",
];

const ROOF_COLORS = ["#5a3a2a", "#3a3a38", "#6a4a3a", "#4a4a2a", "#7a3a2a", "#2f3a4a"];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function titleCase(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function pick<T>(random: Random, items: readonly T[]): T {
  return random.pick(items);
}

function weighted<T>(random: Random, items: readonly { value: T; weight: number }[]): T {
  return random.weighted(items);
}

function makeName(
  random: Random,
  prefixes: readonly string[],
  suffixes: readonly string[],
  used: Set<string>,
): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const name = `${pick(random, prefixes)}${pick(random, suffixes)}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const fallback = `${pick(random, prefixes)}${pick(random, suffixes)}${used.size + 1}`;
  used.add(fallback);
  return fallback;
}

function makeNpcName(random: Random, used: Set<string>): string {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const name = `${pick(random, NPC_FIRST)} ${pick(random, NPC_SURNAME)}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  return `${pick(random, NPC_FIRST)} ${pick(random, NPC_SURNAME)} ${used.size + 1}`;
}

function styleTemplateWeight(type: SettlementType, style: WorldStyle): number {
  if (style === "wow") {
    if (type === "market_town" || type === "village") return 1.3;
    if (type === "frontier_camp") return 0.7;
  }
  if (style === "got") {
    if (type === "castle_town" || type === "hamlet") return 1.3;
    if (type === "market_town") return 0.85;
  }
  return 1;
}

function renderBudget(style: WorldStyle): RenderBudget {
  if (style === "wow") {
    return { triangles: 1_500_000, textureMB: 512, drawCalls: 900, bones: 300 };
  }
  if (style === "got") {
    return { triangles: 3_000_000, textureMB: 1024, drawCalls: 1500, bones: 600 };
  }
  return { triangles: 2_200_000, textureMB: 768, drawCalls: 1200, bones: 450 };
}

function chooseBiome(random: Random): BiomeTemplate {
  return weighted(
    random,
    BIOMES.map((biome) => ({ value: biome, weight: biome.weight })),
  );
}

function settlementPalette(region: WorldRegion, random: Random): SettlementPalette {
  return {
    primary: region.palette.rock,
    secondary: region.palette.ground,
    accent: region.palette.accent,
    roof: pick(random, ROOF_COLORS),
    ground: region.palette.ground,
    foliage: region.palette.foliage,
  };
}

function buildingLattice(
  fn: BuildingFunction,
  settlement: SettlementPlan,
): LatticeRequest {
  return {
    class: "architecture",
    category: "building",
    tags: [fn, settlement.type, settlement.culture.toLowerCase()],
  };
}

function npcLattice(role: NpcRole, settlement: SettlementPlan): LatticeRequest {
  return {
    class: "character",
    category: "humanoid",
    tags: ["npc", role, settlement.type],
  };
}

function faunaLattice(role: FaunaRole, species: string): LatticeRequest {
  const category =
    role === "bird"
      ? "avian"
      : role === "fish"
        ? "aquatic"
        : role === "fantasy"
          ? "fantasy"
          : "quadruped";
  return {
    class: "creature",
    category,
    tags: [role, species],
  };
}

function propLattice(type: PropType): LatticeRequest {
  if (type === "tree") {
    return { class: "vegetation", category: "tree", tags: ["world_dressing"] };
  }
  return { class: "prop", category: "gameplay", tags: [type, "world_dressing"] };
}

function findBuilding(
  buildings: readonly BuildingPlan[],
  functions: readonly BuildingFunction[],
  random: Random,
): BuildingPlan | undefined {
  const matches = buildings.filter((building) => functions.includes(building.function));
  return matches.length > 0 ? pick(random, matches) : buildings.length > 0 ? pick(random, buildings) : undefined;
}

function resolveSchedulePlace(
  place: "home" | "work" | "tavern" | "market" | "temple" | "patrol",
  home: BuildingPlan | undefined,
  work: BuildingPlan | undefined,
  buildings: readonly BuildingPlan[],
  random: Random,
): string {
  switch (place) {
    case "home":
      return home?.name ?? "home";
    case "work":
      return work?.name ?? "workplace";
    case "tavern":
      return buildings.find((building) => building.function === "tavern")?.name ?? "local tavern";
    case "market":
      return (
        buildings.find((building) => building.function === "market_stall")?.name ??
        buildings.find((building) => building.function === "shop")?.name ??
        "market square"
      );
    case "temple":
      return buildings.find((building) => building.function === "temple")?.name ?? "shrine";
    case "patrol":
      return "settlement streets";
    default:
      return pick(random, ["the road", "the square", "the gate"]);
  }
}

function generateSettlement(
  random: Random,
  region: WorldRegion,
  index: number,
  usedNames: Set<string>,
  seed: string,
  style: WorldStyle,
  danger: number,
  magic: number,
): SettlementPlan {
  const template = weighted(
    random,
    SETTLEMENTS.map((entry) => ({
      value: entry,
      weight:
        entry.weight *
        styleTemplateWeight(entry.type, style) *
        (regionBiome(region).settlements.includes(entry.type) ? 1.6 : 0.7),
    })),
  );
  const name = makeName(random, SETTLEMENT_PREFIX, SETTLEMENT_SUFFIX, usedNames);
  const id = `settlement_${slug(name)}_${index}`;
  const population = random.int(template.population[0], template.population[1]);
  const radiusM = Math.round(
    random.range(template.radius[0], template.radius[1]) * (0.85 + population / 400),
  );
  const prosperity = round(random.range(template.prosperity[0], template.prosperity[1]));
  const defense = round(random.range(template.defense[0], template.defense[1]));
  const settlementMagic = round(clamp(magic + random.range(-0.2, 0.2), 0, 1));
  const palette = settlementPalette(region, random);
  const center: [number, number] = [
    random.range(-700, 700),
    random.range(-700, 700),
  ];
  // Settlement positions are relative to the region centre and offset later.
  const settlement: SettlementPlan = {
    id,
    name,
    type: template.type,
    culture: pick(random, CULTURES),
    faction: region.faction,
    population,
    prosperity,
    defense,
    magic: settlementMagic,
    position: center,
    radiusM,
    palette,
    buildings: [],
    npcs: [],
    fauna: [],
    quests: [],
    encounters: [],
    props: [],
  };

  const sizeFactor = clamp(population / 80, 0.7, 1.7);
  const buildingEntries = Object.entries(template.buildings) as [BuildingFunction, number][];
  const buildingCounts = new Map<BuildingFunction, number>();
  for (const [fn, count] of buildingEntries) {
    if (count < 1) {
      if (random.chance(count)) buildingCounts.set(fn, 1);
    } else {
      buildingCounts.set(fn, Math.max(1, Math.round(count * sizeFactor)));
    }
  }

  const buildings: BuildingPlan[] = [];
  for (const [fn, count] of buildingCounts) {
    const buildingTemplate = BUILDINGS[fn] as BuildingTemplate;
    for (let n = 0; n < count; n += 1) {
      if (buildings.length >= 60) break;
      const buildingIndex = buildings.length;
      const angle = buildingIndex * 2.399963 + random.range(-0.15, 0.15);
      const placementRadius = Math.min(
        radiusM * 0.9,
        8 + Math.sqrt(buildingIndex + 1) * Math.max(5, radiusM / 13),
      );
      const building: BuildingPlan = {
        id: `${id}_b${buildingIndex + 1}_${fn}`,
        function: fn,
        name: `${titleCase(fn)} ${n + 1}`,
        footprint: buildingTemplate.footprint,
        heightM: buildingTemplate.heightM,
        floors: buildingTemplate.floors,
        occupants: buildingTemplate.occupants,
        position: [
          Math.cos(angle) * placementRadius,
          Math.sin(angle) * placementRadius,
        ],
        rotationDeg: Math.round((angle * 180) / Math.PI + 90 + random.range(-12, 12)),
        lattice: buildingLattice(fn, settlement),
        variationSeed: `${seed}:${id}:building:${buildingIndex}`,
        palette,
      };
      buildings.push(building);
    }
  }
  settlement.buildings = buildings;

  const npcCount = clamp(Math.round(population / 6), 5, 28);
  const roleEntries = Object.entries(template.roles) as [NpcRole, number][];
  const npcNames = new Set<string>();
  const npcs: NpcPlan[] = [];
  for (let n = 0; n < npcCount; n += 1) {
    const role = weighted(
      random,
      roleEntries.map(([roleName, weight]) => ({ value: roleName, weight })),
    );
    const roleTemplate = ROLES[role];
    const home = findBuilding(
      buildings,
      role === "noble" || role === "knight"
        ? ["keep", "barracks", "longhouse"]
        : role === "priest"
          ? ["temple", "library"]
          : role === "innkeeper"
            ? ["tavern"]
            : ["hut", "farmhouse", "longhouse", "town_hall"],
      random,
    );
    const workplace = findBuilding(buildings, roleTemplate.workplace, random);
    if (
      workplace &&
      !workplace.ownerNpcId &&
      ["shop", "smithy", "tavern", "temple", "bakery", "butcher", "apothecary", "guildhall", "library"].includes(
        workplace.function,
      )
    ) {
      workplace.ownerNpcId = `${id}_n${n + 1}_${role}`;
    }
    const scheduleTemplate = SCHEDULES[roleTemplate.schedule] ?? SCHEDULES.day ?? [];
    const name = makeNpcName(random, npcNames);
    const age =
      role === "child"
        ? random.int(5, 15)
        : role === "elder"
          ? random.int(60, 85)
          : role === "knight" || role === "guard"
            ? random.int(18, 55)
            : random.int(16, 70);
    npcs.push({
      id: `${id}_n${n + 1}_${role}`,
      name,
      role,
      age,
      temperament: pick(random, NPC_TEMPERAMENTS),
      homeBuildingId: home?.id,
      workplaceBuildingId: workplace?.id,
      schedule: scheduleTemplate.map((entry) => ({
        start: entry.start,
        end: entry.end,
        activity: entry.activity,
        place: resolveSchedulePlace(entry.place, home, workplace, buildings, random),
      })),
      lattice: npcLattice(role, settlement),
      variationSeed: `${seed}:${id}:npc:${n}`,
    });
  }
  settlement.npcs = npcs;

  const faunaSpecies = new Set<string>();
  const faunaCount = random.int(2, 5);
  for (let f = 0; f < faunaCount; f += 1) {
    const entry = weighted(
      random,
      regionBiome(region).fauna.map((entry) => ({ value: entry, weight: entry.weight })),
    );
    if (faunaSpecies.has(entry.species)) continue;
    faunaSpecies.add(entry.species);
    const count =
      entry.role === "livestock"
        ? random.int(4, 18)
        : entry.role === "fish"
          ? random.int(10, 50)
          : entry.role === "bird"
            ? random.int(3, 12)
            : entry.role === "predator"
              ? random.int(1, 4)
              : entry.role === "fantasy"
                ? random.int(1, 2)
                : random.int(2, 10);
    settlement.fauna.push({
      id: `${id}_f${f + 1}_${slug(entry.species)}`,
      species: entry.species,
      role: entry.role,
      count,
      temperament:
        entry.role === "livestock"
          ? "docile"
          : entry.role === "predator"
            ? pick(random, ["wary", "aggressive", "territorial"])
            : pick(random, NPC_TEMPERAMENTS),
      lattice: faunaLattice(entry.role, entry.species),
      variationSeed: `${seed}:${id}:fauna:${f}`,
    });
  }

  const questCount = clamp(1 + Math.floor(prosperity * 2) + (random.chance(0.4) ? 1 : 0), 1, 3);
  const questTypes: QuestType[] = [
    "fetch",
    "kill",
    "escort",
    "investigate",
    "deliver",
    "defend",
    "social",
    "explore",
    "craft",
  ];
  for (let q = 0; q < questCount && npcs.length > 0; q += 1) {
    const type = pick(random, questTypes);
    const giver = pick(random, npcs);
    const level = clamp(Math.round(danger * 20 + random.range(-2, 3)), 1, 60);
    settlement.quests.push({
      id: `${id}_q${q + 1}`,
      title: pick(random, QUEST_TITLES[type]),
      type,
      giverNpcId: giver.id,
      level,
      summary: pick(random, QUEST_SUMMARIES[type]),
      reward: {
        coins: level * random.int(5, 15),
        reputation: random.chance(0.5) ? random.int(1, 10) : undefined,
        item: random.chance(0.3) ? `${titleCase(type)} cache` : undefined,
      },
    });
  }

  const encounterCount = random.chance(clamp(danger * 1.5, 0, 0.9)) ? random.int(1, 2) : 0;
  for (let e = 0; e < encounterCount; e += 1) {
    const type: EncounterType =
      settlementMagic > 0.7 && random.chance(0.2)
        ? "dragon"
        : danger > 0.7
          ? pick(random, ["troll", "undead", "rival_patrol", "beast"])
          : danger > 0.4
            ? pick(random, ["bandits", "wolves", "beast"])
            : pick(random, ["wolves", "bandits"]);
    settlement.encounters.push({
      id: `${id}_e${e + 1}`,
      type,
      level: clamp(Math.round(danger * 18 + random.range(-2, 4)), 1, 60),
      creatures: [...ENCOUNTER_CREATURES[type]],
      location: pick(random, ["the road outside", "the old mill", "the woodline", "the ruined watchtower"]),
      danger: round(clamp(danger + random.range(-0.15, 0.15), 0, 1)),
    });
  }

  for (const propType of regionBiome(region).props) {
    const count =
      propType === "tree"
        ? random.int(20, 60)
        : propType === "fence"
          ? random.int(4, 12)
          : random.int(1, 8);
    const angle = random.range(0, Math.PI * 2);
    const distance = random.range(radiusM * 0.8, radiusM * 1.5);
    settlement.props.push({
      id: `${id}_p_${propType}`,
      type: propType,
      count,
      position: [Math.cos(angle) * distance, Math.sin(angle) * distance],
      spreadM: propType === "tree" ? random.int(30, 80) : random.int(5, 18),
      lattice: propLattice(propType),
    });
  }

  return settlement;
}

function regionBiome(region: WorldRegion): BiomeTemplate {
  return BIOMES.find((biome) => biome.name === region.biome) ?? (BIOMES[0] as BiomeTemplate);
}

export function generateWorld(options: WorldOptions = {}): WorldPlan {
  const seed = String(options.seed ?? "realm");
  const random = new Random(seed);
  const style = options.style ?? "hybrid";
  const regionCount = clamp(Math.floor(options.regions ?? 2), 1, 8);
  const settlementsPerRegion = clamp(Math.floor(options.settlementsPerRegion ?? 2), 0, 6);
  const sizeKm = Math.max(4, options.sizeKm ?? regionCount * 8 + random.int(2, 8));
  const baseDanger = clamp(options.danger ?? 0.4, 0, 1);
  const baseMagic = clamp(options.magic ?? 0.5, 0, 1);
  const worldRadiusM = (sizeKm * 1000) / 2;
  const regionRadiusM = Math.max(
    700,
    ((sizeKm * 1000) / Math.max(1, regionCount)) * 0.35,
  );
  const usedRegionNames = new Set<string>();
  const usedSettlementNames = new Set<string>();
  const usedLandmarkNames = new Set<string>();

  const worldName =
    options.name ??
    `${pick(random, REGION_PREFIX)}${pick(random, REGION_SUFFIX)}`;

  const regions: WorldRegion[] = [];
  let settlementCounter = 0;

  for (let r = 0; r < regionCount; r += 1) {
    const biome = chooseBiome(random);
    const angle =
      regionCount === 1
        ? 0
        : (r / regionCount) * Math.PI * 2 + random.range(-0.25, 0.25);
    const distance =
      regionCount === 1 ? 0 : random.range(worldRadiusM * 0.25, worldRadiusM * 0.65);
    const centerX = Math.cos(angle) * distance;
    const centerZ = Math.sin(angle) * distance;
    const regionName = makeName(
      random,
      REGION_PREFIX,
      REGION_SUFFIX,
      usedRegionNames,
    );
    const danger = round(clamp(baseDanger + random.range(-0.2, 0.2), 0, 1));
    const magic = round(clamp(baseMagic + random.range(-0.25, 0.25), 0, 1));
    const region: WorldRegion = {
      id: `region_${slug(regionName)}_${r}`,
      name: regionName,
      center: [round(centerX), round(centerZ)],
      radiusM: round(regionRadiusM),
      biome: biome.name,
      climate: biome.climate,
      danger,
      magic,
      faction: pick(random, FACTIONS),
      palette: { ...biome.palette },
      settlements: [],
      landmarks: [],
    };

    const landmarkCount = random.int(1, 3);
    for (let l = 0; l < landmarkCount; l += 1) {
      const type = pick(random, LANDMARK_TYPES);
      const name = makeName(
        random,
        ["Old", "Broken", "Sunken", "High", "Grey", "Red", "Lost", "Silent"],
        ["Stone", "Hall", "Ring", "Watch", "Cross", "Mine", "Fall", "Rest"],
        usedLandmarkNames,
      );
      const position: [number, number] = [
        centerX + random.range(-regionRadiusM * 0.8, regionRadiusM * 0.8),
        centerZ + random.range(-regionRadiusM * 0.8, regionRadiusM * 0.8),
      ];
      region.landmarks.push({
        id: `landmark_${slug(name)}_${r}_${l}`,
        type,
        name,
        position: [round(position[0]), round(position[1])],
        description: pick(random, LANDMARK_DESCRIPTIONS[type]),
      } as LandmarkPlan);
    }

    for (let s = 0; s < settlementsPerRegion; s += 1) {
      const settlement = generateSettlement(
        random,
        region,
        settlementCounter,
        usedSettlementNames,
        seed,
        style,
        danger,
        magic,
      );
      settlementCounter += 1;
      settlement.position = [
        round(centerX + settlement.position[0]),
        round(centerZ + settlement.position[1]),
      ];
      for (const building of settlement.buildings) {
        building.position = [
          round(settlement.position[0] + building.position[0]),
          round(settlement.position[1] + building.position[1]),
        ];
      }
      for (const prop of settlement.props) {
        prop.position = [
          round(settlement.position[0] + prop.position[0]),
          round(settlement.position[1] + prop.position[1]),
        ];
      }
      region.settlements.push(settlement);
    }

    regions.push(region);
  }

  const baseBudget = renderBudget(style);
  const cells: StreamingCell[] = [];
  for (const region of regions) {
    cells.push({
      id: `cell_${region.id}_wild`,
      regionId: region.id,
      bounds: [
        round(region.center[0] - regionRadiusM),
        round(region.center[1] - regionRadiusM),
        round(region.center[0] + regionRadiusM),
        round(region.center[1] + regionRadiusM),
      ],
      lodTier: 2,
      assetCount: region.landmarks.length + region.settlements.length,
      budget: {
        triangles: Math.round(baseBudget.triangles * 0.25),
        textureMB: Math.round(baseBudget.textureMB * 0.25),
        drawCalls: Math.round(baseBudget.drawCalls * 0.25),
        bones: 0,
      },
    });
    for (const settlement of region.settlements) {
      const assetCount =
        settlement.buildings.length +
        settlement.npcs.length +
        settlement.fauna.length +
        settlement.props.reduce((sum, prop) => sum + prop.count, 0);
      cells.push({
        id: `cell_${settlement.id}`,
        regionId: region.id,
        settlementId: settlement.id,
        bounds: [
          round(settlement.position[0] - settlement.radiusM * 1.5),
          round(settlement.position[1] - settlement.radiusM * 1.5),
          round(settlement.position[0] + settlement.radiusM * 1.5),
          round(settlement.position[1] + settlement.radiusM * 1.5),
        ],
        lodTier: 0,
        assetCount,
        budget: {
          triangles: baseBudget.triangles,
          textureMB: baseBudget.textureMB,
          drawCalls: baseBudget.drawCalls,
          bones: baseBudget.bones,
        },
      });
    }
  }

  const settlements = regions.flatMap((region) => region.settlements);
  const summary = {
    regions: regions.length,
    settlements: settlements.length,
    buildings: settlements.reduce((sum, settlement) => sum + settlement.buildings.length, 0),
    npcs: settlements.reduce((sum, settlement) => sum + settlement.npcs.length, 0),
    fauna: settlements.reduce((sum, settlement) => sum + settlement.fauna.length, 0),
    quests: settlements.reduce((sum, settlement) => sum + settlement.quests.length, 0),
    encounters: settlements.reduce((sum, settlement) => sum + settlement.encounters.length, 0),
    streamingCells: cells.length,
  };

  return {
    seed,
    name: worldName,
    style,
    sizeKm,
    regions,
    streaming: {
      cellSizeM: 256,
      cells,
      budget: baseBudget,
    },
    summary,
  };
}
