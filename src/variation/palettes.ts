export interface SkinSwatch {
  value: string;
  melanin: number;
  undertone: "warm" | "cool" | "olive" | "neutral" | "peach" | "golden" | "red";
}

export interface BiomePalette {
  name: string;
  sky: string;
  fog: string;
  sun: string;
  rock: string;
  foliage: string;
  water: string;
  ground: string;
  accent: string;
}

export interface CreaturePalette {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  eye: string;
}

export const SKIN_TONES: readonly SkinSwatch[] = [
  { value: "#f7d9c4", melanin: 0.08, undertone: "warm" },
  { value: "#f2c6a8", melanin: 0.16, undertone: "peach" },
  { value: "#e6b08a", melanin: 0.24, undertone: "golden" },
  { value: "#d99a70", melanin: 0.34, undertone: "warm" },
  { value: "#c07f55", melanin: 0.44, undertone: "olive" },
  { value: "#a8653f", melanin: 0.55, undertone: "warm" },
  { value: "#8a4b2f", melanin: 0.64, undertone: "red" },
  { value: "#6d3722", melanin: 0.74, undertone: "neutral" },
  { value: "#4b2418", melanin: 0.84, undertone: "cool" },
  { value: "#32170f", melanin: 0.92, undertone: "warm" },
];

export const HAIR_COLORS: readonly string[] = [
  "#14100e",
  "#24170f",
  "#3a2416",
  "#4f2d1a",
  "#6b3a22",
  "#7a2f1f",
  "#a06a32",
  "#c99a52",
  "#d9c8a8",
  "#8a8a8a",
  "#c0c0c0",
  "#e8e4dc",
];

export const DYED_HAIR_COLORS: readonly string[] = [
  "#2f6f7a",
  "#6b3f8c",
  "#2f4f8c",
  "#b04a6a",
  "#4a7a3a",
  "#b35a2a",
  "#d8d0c0",
];

export const EYE_COLORS: readonly { value: string; weight: number }[] = [
  { value: "#3a2416", weight: 3 },
  { value: "#24180f", weight: 2 },
  { value: "#6b5a2a", weight: 1 },
  { value: "#4a6b3a", weight: 0.8 },
  { value: "#3f6b8a", weight: 0.8 },
  { value: "#7a858c", weight: 0.4 },
  { value: "#b07a2a", weight: 0.3 },
  { value: "#6a4a7a", weight: 0.05 },
];

export const CLOTH_COLORS: readonly string[] = [
  "#1c1f24",
  "#2b2f36",
  "#3d4652",
  "#5a4a3a",
  "#6b3a2a",
  "#7a2f2f",
  "#2f4a3a",
  "#3a5a6b",
  "#5a3a6b",
  "#8a6a3a",
  "#b8a88a",
  "#d8d0c0",
  "#e8e0d0",
  "#8a2f4a",
  "#2f6b5a",
  "#c07a3a",
];

export const METAL_COLORS: readonly string[] = [
  "#b8bcc2",
  "#8a8f96",
  "#5a6068",
  "#3a3f46",
  "#b46a3c",
  "#b08d46",
  "#7a8a8a",
  "#2f3438",
];

export const EMISSIVE_COLORS: readonly string[] = [
  "#5ad8ff",
  "#ff4fd8",
  "#ff8a3a",
  "#9aff5a",
  "#ff3a3a",
  "#4a7aff",
  "#fff0c8",
  "#b05aff",
];

export const WOOD_TONES: readonly string[] = [
  "#3a2418",
  "#5a3a22",
  "#7a4a2a",
  "#8a5a32",
  "#a06a3a",
  "#c08a52",
  "#4a3020",
  "#2f1f16",
];

export const STONE_TONES: readonly string[] = [
  "#6a6a66",
  "#8a8580",
  "#a8a29a",
  "#4a4a48",
  "#7a7068",
  "#b8b0a4",
  "#5a5850",
  "#8a7a68",
];

export const LEATHER_TONES: readonly string[] = [
  "#2a1a12",
  "#4a2a1a",
  "#6a3a22",
  "#8a4a2a",
  "#a86a3a",
  "#3a2a22",
  "#5a3a2a",
];

export const VEHICLE_PAINTS: readonly string[] = [
  "#8a1f1f",
  "#1f3a6b",
  "#1f5a3a",
  "#b08a2a",
  "#d8d0c0",
  "#1a1a1a",
  "#8a8a8a",
  "#5a2f6b",
  "#1f6b6b",
  "#b04a6a",
  "#4a5a2a",
  "#c06a2a",
];

export const BIOME_PALETTES: readonly BiomePalette[] = [
  {
    name: "temperate_forest",
    sky: "#8fb8d8",
    fog: "#b8c8c0",
    sun: "#fff0d0",
    rock: "#6a6a60",
    foliage: "#3a5a2a",
    water: "#3a5a5a",
    ground: "#4a3a28",
    accent: "#8a6a3a",
  },
  {
    name: "autumn_wood",
    sky: "#b8b0a0",
    fog: "#c8b8a0",
    sun: "#ffd8a0",
    rock: "#5a5048",
    foliage: "#8a4a1a",
    water: "#4a5a5a",
    ground: "#3a2a1a",
    accent: "#c07a2a",
  },
  {
    name: "desert",
    sky: "#d8c8a8",
    fog: "#e0d0b0",
    sun: "#fff4d8",
    rock: "#a86a3a",
    foliage: "#6a6a3a",
    water: "#4a6a6a",
    ground: "#b08a5a",
    accent: "#d8a05a",
  },
  {
    name: "tundra",
    sky: "#a8c0d0",
    fog: "#d8e0e8",
    sun: "#e8f0ff",
    rock: "#8a8a8a",
    foliage: "#4a5a4a",
    water: "#5a7a8a",
    ground: "#8a8a7a",
    accent: "#b8c8d0",
  },
  {
    name: "volcanic",
    sky: "#4a2a2a",
    fog: "#6a3a2a",
    sun: "#ff8a4a",
    rock: "#3a2a28",
    foliage: "#3a3a2a",
    water: "#3a4a4a",
    ground: "#2a1a18",
    accent: "#ff5a2a",
  },
  {
    name: "tropical",
    sky: "#5ab8d8",
    fog: "#a8d8d0",
    sun: "#fff0c8",
    rock: "#5a5a4a",
    foliage: "#1a6a3a",
    water: "#2a8a8a",
    ground: "#3a4a2a",
    accent: "#d8a03a",
  },
  {
    name: "swamp",
    sky: "#6a7a6a",
    fog: "#8a9a7a",
    sun: "#d8e0a0",
    rock: "#4a4a3a",
    foliage: "#2a4a2a",
    water: "#3a4a3a",
    ground: "#2a2a1a",
    accent: "#7a8a3a",
  },
  {
    name: "alien",
    sky: "#6a4a8a",
    fog: "#8a6aa0",
    sun: "#ffd8ff",
    rock: "#4a3a5a",
    foliage: "#2a6a5a",
    water: "#3a4a8a",
    ground: "#3a2a3a",
    accent: "#5affd8",
  },
];

export const CREATURE_PALETTES: readonly CreaturePalette[] = [
  { name: "ash_wolf", primary: "#5a5a52", secondary: "#8a8a7a", accent: "#d8d0c0", eye: "#b08a2a" },
  { name: "red_fox", primary: "#8a3a1a", secondary: "#d8d0c0", accent: "#2a1a12", eye: "#6b5a2a" },
  { name: "snow_leopard", primary: "#d8d0c0", secondary: "#8a8a7a", accent: "#2a2a28", eye: "#4a6b8a" },
  { name: "emerald_serpent", primary: "#1a5a3a", secondary: "#3a8a5a", accent: "#d8c05a", eye: "#d8c05a" },
  { name: "ember_drake", primary: "#6a1a12", secondary: "#b04a1a", accent: "#ff8a3a", eye: "#ffd05a" },
  { name: "deep_leviathan", primary: "#1a2a4a", secondary: "#2a5a6a", accent: "#5ad8d8", eye: "#8affd8" },
  { name: "moss_bear", primary: "#3a2a1a", secondary: "#5a4a2a", accent: "#8a7a3a", eye: "#3a2416" },
  { name: "violet_owl", primary: "#4a3a5a", secondary: "#8a6a9a", accent: "#d8c0e0", eye: "#ffd85a" },
  { name: "sand_lizard", primary: "#b08a5a", secondary: "#d8c09a", accent: "#6a4a2a", eye: "#d8a03a" },
  { name: "frost_griffin", primary: "#8aa0b8", secondary: "#d8e0e8", accent: "#3a5a8a", eye: "#5ad8ff" },
];

export const WARDROBE_STYLES: readonly string[] = [
  "utility",
  "tailored",
  "street",
  "fantasy",
  "uniform",
  "casual",
  "ceremonial",
  "workwear",
];

export const FABRIC_TYPES: readonly string[] = [
  "cotton",
  "wool",
  "leather",
  "silk",
  "synthetic",
  "linen",
  "canvas",
  "velvet",
];

export const HAIR_STYLES: readonly string[] = [
  "short_crop",
  "bob",
  "long_wavy",
  "curly_afro",
  "braids",
  "bun",
  "undercut",
  "ponytail",
  "locs",
  "pixie",
  "shoulder_length",
  "shaved",
];

export const FACIAL_HAIR_STYLES: readonly string[] = [
  "clean",
  "stubble",
  "beard",
  "goatee",
  "mustache",
  "sideburns",
];

export const EYE_SHAPES: readonly string[] = [
  "almond",
  "round",
  "hooded",
  "upturned",
  "downturned",
  "monolid",
  "deep_set",
];

export const PATTERNS: readonly string[] = [
  "solid",
  "spots",
  "stripes",
  "rosettes",
  "mottled",
  "gradient",
  "counter_shaded",
  "banded",
];

export const TEMPERAMENTS: readonly string[] = [
  "calm",
  "curious",
  "skittish",
  "aggressive",
  "playful",
  "stoic",
  "protective",
  "wary",
];
