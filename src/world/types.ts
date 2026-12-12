import type { LatticeRequest } from "../types.js";

export type WorldStyle = "wow" | "got" | "hybrid";

export type SettlementType =
  | "hamlet"
  | "village"
  | "market_town"
  | "castle_town"
  | "harbor"
  | "monastery"
  | "frontier_camp";

export type BuildingFunction =
  | "hut"
  | "longhouse"
  | "farmhouse"
  | "shop"
  | "tavern"
  | "smithy"
  | "temple"
  | "stable"
  | "keep"
  | "gatehouse"
  | "watchtower"
  | "market_stall"
  | "well"
  | "warehouse"
  | "barracks"
  | "dock"
  | "guildhall"
  | "library"
  | "mill"
  | "bakery"
  | "butcher"
  | "apothecary"
  | "town_hall";

export type NpcRole =
  | "villager"
  | "farmer"
  | "hunter"
  | "guard"
  | "merchant"
  | "blacksmith"
  | "innkeeper"
  | "priest"
  | "noble"
  | "child"
  | "elder"
  | "bard"
  | "alchemist"
  | "stablehand"
  | "fisher"
  | "miner"
  | "scribe"
  | "outlaw"
  | "knight"
  | "baker"
  | "butcher";

export type FaunaRole = "livestock" | "wild" | "predator" | "bird" | "fish" | "fantasy";

export type QuestType =
  | "fetch"
  | "kill"
  | "escort"
  | "investigate"
  | "deliver"
  | "defend"
  | "social"
  | "explore"
  | "craft";

export type EncounterType =
  | "bandits"
  | "wolves"
  | "undead"
  | "rival_patrol"
  | "troll"
  | "cultists"
  | "dragon"
  | "beast";

export type LandmarkType =
  | "ruin"
  | "shrine"
  | "cave"
  | "battlefield"
  | "standing_stones"
  | "dragon_roost"
  | "watchtower"
  | "crossroads"
  | "mine"
  | "waterfall";

export type PropType =
  | "tree"
  | "fence"
  | "cart"
  | "barrel"
  | "crate"
  | "lantern";

export interface WorldOptions {
  seed?: string | number;
  name?: string;
  style?: WorldStyle;
  regions?: number;
  settlementsPerRegion?: number;
  sizeKm?: number;
  danger?: number;
  magic?: number;
}

export interface WorldPalette {
  sky: string;
  fog: string;
  ground: string;
  rock: string;
  foliage: string;
  water: string;
  accent: string;
}

export interface SettlementPalette {
  primary: string;
  secondary: string;
  accent: string;
  roof: string;
  ground: string;
  foliage: string;
}

export interface ScheduleEntry {
  start: string;
  end: string;
  activity: string;
  place: string;
}

export interface BuildingPlan {
  id: string;
  function: BuildingFunction;
  name: string;
  footprint: [number, number];
  heightM: number;
  floors: number;
  occupants: number;
  position: [number, number];
  rotationDeg: number;
  ownerNpcId?: string;
  lattice: LatticeRequest;
  variationSeed: string;
  palette: SettlementPalette;
}

export interface NpcPlan {
  id: string;
  name: string;
  role: NpcRole;
  age: number;
  temperament: string;
  homeBuildingId?: string;
  workplaceBuildingId?: string;
  schedule: ScheduleEntry[];
  lattice: LatticeRequest;
  variationSeed: string;
}

export interface FaunaPlan {
  id: string;
  species: string;
  role: FaunaRole;
  count: number;
  temperament: string;
  lattice: LatticeRequest;
  variationSeed: string;
}

export interface QuestReward {
  coins: number;
  reputation?: number;
  item?: string;
}

export interface QuestHook {
  id: string;
  title: string;
  type: QuestType;
  giverNpcId: string;
  level: number;
  summary: string;
  reward: QuestReward;
}

export interface EncounterPlan {
  id: string;
  type: EncounterType;
  level: number;
  creatures: string[];
  location: string;
  danger: number;
}

export interface LandmarkPlan {
  id: string;
  type: LandmarkType;
  name: string;
  position: [number, number];
  description: string;
}

export interface PropPlan {
  id: string;
  type: PropType;
  count: number;
  position: [number, number];
  spreadM: number;
  lattice: LatticeRequest;
}

export interface SettlementPlan {
  id: string;
  name: string;
  type: SettlementType;
  culture: string;
  faction: string;
  population: number;
  prosperity: number;
  defense: number;
  magic: number;
  position: [number, number];
  radiusM: number;
  palette: SettlementPalette;
  buildings: BuildingPlan[];
  npcs: NpcPlan[];
  fauna: FaunaPlan[];
  quests: QuestHook[];
  encounters: EncounterPlan[];
  props: PropPlan[];
}

export interface WorldRegion {
  id: string;
  name: string;
  center: [number, number];
  radiusM: number;
  biome: string;
  climate: string;
  danger: number;
  magic: number;
  faction: string;
  palette: WorldPalette;
  settlements: SettlementPlan[];
  landmarks: LandmarkPlan[];
}

export interface RenderBudget {
  triangles: number;
  textureMB: number;
  drawCalls: number;
  bones: number;
}

export interface StreamingCell {
  id: string;
  regionId: string;
  settlementId?: string;
  bounds: [number, number, number, number];
  lodTier: number;
  assetCount: number;
  budget: RenderBudget;
}

export interface StreamingPlan {
  cellSizeM: number;
  cells: StreamingCell[];
  budget: RenderBudget;
}

export interface WorldSummary {
  regions: number;
  settlements: number;
  buildings: number;
  npcs: number;
  fauna: number;
  quests: number;
  encounters: number;
  streamingCells: number;
}

export interface WorldPlan {
  seed: string;
  name: string;
  style: WorldStyle;
  sizeKm: number;
  regions: WorldRegion[];
  streaming: StreamingPlan;
  summary: WorldSummary;
}
