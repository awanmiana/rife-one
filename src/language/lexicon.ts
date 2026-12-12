import type { EntityKind, IntentKind } from "./types.js";

export interface ConceptEntry {
  canonical: string;
  kind: EntityKind;
  words: readonly string[];
}

export interface VerbEntry {
  lemma: string;
  intent?: IntentKind;
}

export interface AdjectiveEntry {
  key: string;
  value: string;
}

export type PrepositionKind =
  | "locative"
  | "temporal"
  | "causal"
  | "manner"
  | "agent"
  | "benefactive"
  | "topic"
  | "purpose"
  | "source"
  | "possession";

export const DETERMINERS = new Set([
  "a",
  "an",
  "the",
  "this",
  "that",
  "these",
  "those",
  "my",
  "your",
  "his",
  "her",
  "their",
  "our",
  "its",
]);

export const PRONOUNS = new Set([
  "i",
  "we",
  "you",
  "he",
  "she",
  "they",
  "it",
  "me",
  "us",
  "them",
  "him",
  "her",
  "someone",
  "something",
  "anyone",
  "everything",
]);

export const CONJUNCTIONS = new Set(["and", "or", "but", "nor", "yet", "so"]);

export const WH_WORDS = new Set([
  "who",
  "whom",
  "whose",
  "what",
  "when",
  "where",
  "why",
  "how",
  "which",
]);

export const AUXILIARIES = new Set([
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "do",
  "does",
  "did",
  "can",
  "could",
  "should",
  "would",
  "will",
  "shall",
  "may",
  "might",
  "must",
  "have",
  "has",
  "had",
]);

export const REQUEST_MARKERS = new Set([
  "want",
  "wants",
  "wanted",
  "need",
  "needs",
  "needed",
  "please",
  "like",
  "prefer",
]);

export const STOPWORDS = new Set([
  ...DETERMINERS,
  ...CONJUNCTIONS,
  "of",
  "to",
  "for",
  "in",
  "on",
  "at",
  "by",
  "with",
  "without",
  "from",
  "as",
  "than",
  "then",
  "there",
  "here",
  "also",
  "very",
  "more",
  "most",
  "less",
  "least",
  "just",
  "only",
  "really",
  "please",
]);

export const TIME_NOUNS = new Set([
  "dawn",
  "morning",
  "noon",
  "afternoon",
  "dusk",
  "evening",
  "night",
  "midnight",
  "winter",
  "spring",
  "summer",
  "autumn",
  "fall",
  "today",
  "tomorrow",
  "yesterday",
  "week",
  "month",
  "year",
  "decade",
  "age",
  "era",
  "day",
  "hour",
  "minute",
  "moment",
]);

export const PLACE_NOUNS = new Set([
  "forest",
  "wood",
  "woods",
  "mountain",
  "river",
  "coast",
  "swamp",
  "desert",
  "tundra",
  "village",
  "town",
  "city",
  "market",
  "harbor",
  "castle",
  "dungeon",
  "cave",
  "shrine",
  "road",
  "street",
  "square",
  "valley",
  "hill",
  "sea",
  "ocean",
  "island",
  "kingdom",
  "realm",
  "world",
  "camp",
  "monastery",
]);

export const PERSON_NOUNS = new Set([
  "guard",
  "merchant",
  "blacksmith",
  "innkeeper",
  "priest",
  "noble",
  "child",
  "elder",
  "bard",
  "alchemist",
  "farmer",
  "hunter",
  "knight",
  "outlaw",
  "villager",
  "man",
  "woman",
  "person",
  "npc",
  "hero",
  "player",
  "king",
  "queen",
  "lord",
  "lady",
  "smith",
  "soldier",
]);

export const CONCEPTS: readonly ConceptEntry[] = [
  {
    canonical: "character",
    kind: "asset",
    words: [
      "character",
      "hero",
      "npc",
      "person",
      "humanoid",
      "avatar",
      "player",
      "protagonist",
      "enemy",
    ],
  },
  {
    canonical: "creature",
    kind: "asset",
    words: [
      "creature",
      "animal",
      "beast",
      "monster",
      "wolf",
      "deer",
      "dragon",
      "bird",
      "fish",
      "horse",
      "bear",
      "boar",
      "fox",
      "rabbit",
      "cat",
      "dog",
    ],
  },
  {
    canonical: "prop",
    kind: "asset",
    words: [
      "prop",
      "weapon",
      "sword",
      "gun",
      "item",
      "tool",
      "furniture",
      "crate",
      "barrel",
      "cart",
      "shield",
      "axe",
      "bow",
    ],
  },
  {
    canonical: "environment",
    kind: "asset",
    words: [
      "environment",
      "scene",
      "level",
      "biome",
      "zone",
      "terrain",
      "landscape",
    ],
  },
  {
    canonical: "settlement",
    kind: "place",
    words: [
      "settlement",
      "village",
      "town",
      "city",
      "hamlet",
      "camp",
      "harbor",
      "monastery",
      "market",
    ],
  },
  {
    canonical: "architecture",
    kind: "asset",
    words: [
      "architecture",
      "building",
      "house",
      "hut",
      "shop",
      "tavern",
      "castle",
      "temple",
      "keep",
      "tower",
      "gate",
      "wall",
      "longhouse",
      "smithy",
      "stable",
    ],
  },
  {
    canonical: "vehicle",
    kind: "asset",
    words: ["vehicle", "car", "ship", "aircraft", "mech", "wagon", "boat", "plane", "helicopter"],
  },
  {
    canonical: "vegetation",
    kind: "asset",
    words: ["vegetation", "tree", "grass", "plant", "bush", "shrub", "flower", "fern", "moss"],
  },
  {
    canonical: "vfx",
    kind: "asset",
    words: ["vfx", "effect", "particle", "spell", "explosion", "magic", "aura", "trail"],
  },
  {
    canonical: "world",
    kind: "asset",
    words: ["world", "realm", "kingdom", "continent", "region", "map"],
  },
  {
    canonical: "material",
    kind: "material",
    words: [
      "material",
      "texture",
      "shader",
      "skin",
      "hair",
      "fur",
      "feather",
      "cloth",
      "fabric",
      "metal",
      "wood",
      "stone",
      "leather",
      "glass",
      "emissive",
      "scale",
    ],
  },
  {
    canonical: "face",
    kind: "feature",
    words: [
      "face",
      "head",
      "eye",
      "eyes",
      "nose",
      "mouth",
      "lip",
      "lips",
      "jaw",
      "chin",
      "cheek",
      "brow",
      "ear",
      "teeth",
    ],
  },
  {
    canonical: "body",
    kind: "feature",
    words: ["body", "build", "height", "proportion", "hand", "foot", "shoulder", "hip", "limb"],
  },
  {
    canonical: "rig",
    kind: "feature",
    words: ["rig", "skeleton", "bone", "animation", "motion", "walk", "run", "idle", "jump", "attack", "clip"],
  },
  {
    canonical: "lod",
    kind: "feature",
    words: ["lod", "impostor", "hlod"],
  },
  {
    canonical: "collision",
    kind: "feature",
    words: ["collision", "physics", "hitbox", "navmesh"],
  },
  {
    canonical: "quest",
    kind: "feature",
    words: ["quest", "mission", "story", "dialogue", "lifestyle"],
  },
  {
    canonical: "language",
    kind: "feature",
    words: [
      "sentence",
      "grammar",
      "phrase",
      "intent",
      "intention",
      "meaning",
      "subject",
      "object",
      "predicate",
      "role",
      "clause",
      "word",
    ],
  },
  {
    canonical: "place",
    kind: "place",
    words: [
      "forest",
      "mountain",
      "river",
      "coast",
      "swamp",
      "desert",
      "tundra",
      "valley",
      "hill",
      "sea",
      "ocean",
      "island",
      "cave",
      "dungeon",
      "shrine",
      "road",
      "street",
      "square",
      "marketplace",
    ],
  },
  {
    canonical: "time",
    kind: "time",
    words: [
      "time",
      "day",
      "night",
      "dawn",
      "dusk",
      "winter",
      "summer",
      "spring",
      "autumn",
      "today",
      "tomorrow",
    ],
  },
  {
    canonical: "role:guard",
    kind: "person",
    words: ["guard", "soldier", "watchman"],
  },
  {
    canonical: "role:merchant",
    kind: "person",
    words: ["merchant", "trader", "shopkeeper"],
  },
  {
    canonical: "role:blacksmith",
    kind: "person",
    words: ["blacksmith", "smith"],
  },
  {
    canonical: "role:innkeeper",
    kind: "person",
    words: ["innkeeper", "tavernkeeper"],
  },
  {
    canonical: "role:priest",
    kind: "person",
    words: ["priest", "monk", "cleric"],
  },
  {
    canonical: "role:noble",
    kind: "person",
    words: ["noble", "lord", "lady", "king", "queen"],
  },
  {
    canonical: "role:child",
    kind: "person",
    words: ["child", "kid"],
  },
  {
    canonical: "role:elder",
    kind: "person",
    words: ["elder", "grandparent"],
  },
];

const CONCEPT_INDEX = new Map<string, ConceptEntry>();
for (const concept of CONCEPTS) {
  for (const word of concept.words) CONCEPT_INDEX.set(word, concept);
}

const VERBS = new Map<string, VerbEntry>();

function addVerbs(intent: IntentKind | undefined, lemma: string, words: readonly string[]): void {
  for (const word of words) VERBS.set(word, { lemma, intent });
}

addVerbs("create", "create", ["create", "make", "build", "generate", "design", "produce", "spawn", "add", "construct"]);
addVerbs("modify", "modify", [
  "modify",
  "change",
  "improve",
  "update",
  "adjust",
  "tune",
  "vary",
  "randomize",
  "randomise",
  "texture",
  "rig",
  "animate",
  "resolve",
  "fix",
  "reduce",
  "increase",
  "darken",
  "lighten",
  "reconstruct",
]);
addVerbs("query", "find", ["find", "show", "list", "describe", "explain", "tell", "get", "search"]);
addVerbs("compare", "compare", ["compare", "contrast"]);
addVerbs("analyze", "analyze", ["parse", "deconstruct", "analyze", "analyse", "derive", "extract", "understand", "interpret"]);
addVerbs("modify", "remove", ["remove", "delete", "destroy", "drop"]);
addVerbs(undefined, "want", ["want", "wants", "wanted"]);
addVerbs(undefined, "need", ["need", "needs", "needed"]);
addVerbs(undefined, "render", ["render", "rendering"]);
addVerbs(undefined, "train", ["train", "trained", "training"]);
addVerbs(undefined, "know", ["know", "knows", "knew"]);
addVerbs(undefined, "mean", ["mean", "means", "meant"]);
addVerbs(undefined, "use", ["use", "uses", "used", "using"]);
addVerbs(undefined, "work", ["work", "works", "worked"]);
addVerbs(undefined, "live", ["live", "lives", "lived", "living"]);
addVerbs(undefined, "have", ["have", "has", "had"]);
addVerbs(undefined, "be", ["is", "are", "was", "were", "be", "been", "being"]);
addVerbs(undefined, "do", ["do", "does", "did", "done"]);
addVerbs(undefined, "can", ["can", "could"]);
addVerbs(undefined, "will", ["will", "would", "should", "shall", "may", "might", "must"]);

export const ADJECTIVES = new Map<string, AdjectiveEntry>([
  ["stylized", { key: "style", value: "stylized" }],
  ["stylised", { key: "style", value: "stylized" }],
  ["cartoon", { key: "style", value: "stylized" }],
  ["painterly", { key: "style", value: "stylized" }],
  ["realistic", { key: "style", value: "realistic" }],
  ["real", { key: "style", value: "realistic" }],
  ["photoreal", { key: "style", value: "realistic" }],
  ["photorealistic", { key: "style", value: "realistic" }],
  ["semi-real", { key: "style", value: "semi-real" }],
  ["semireal", { key: "style", value: "semi-real" }],
  ["hyperreal", { key: "style", value: "hyperreal" }],
  ["medieval", { key: "era", value: "medieval" }],
  ["fantasy", { key: "genre", value: "fantasy" }],
  ["gothic", { key: "era", value: "gothic" }],
  ["sci-fi", { key: "genre", value: "sci-fi" }],
  ["futuristic", { key: "genre", value: "sci-fi" }],
  ["fluffy", { key: "surface", value: "fur" }],
  ["furry", { key: "surface", value: "fur" }],
  ["hairy", { key: "surface", value: "hair" }],
  ["feathered", { key: "surface", value: "feathers" }],
  ["scaly", { key: "surface", value: "scales" }],
  ["smooth", { key: "surface", value: "smooth" }],
  ["rough", { key: "surface", value: "rough" }],
  ["detailed", { key: "quality", value: "detailed" }],
  ["mobile", { key: "platform", value: "mobile" }],
  ["pc", { key: "platform", value: "pc" }],
  ["console", { key: "platform", value: "console" }],
  ["vr", { key: "platform", value: "vr" }],
  ["web", { key: "platform", value: "web" }],
  ["snowy", { key: "weather", value: "snow" }],
  ["tropical", { key: "biome", value: "tropical" }],
  ["dark", { key: "mood", value: "dark" }],
  ["bright", { key: "mood", value: "bright" }],
  ["ancient", { key: "age", value: "ancient" }],
  ["worn", { key: "condition", value: "worn" }],
  ["clean", { key: "condition", value: "clean" }],
  ["warm", { key: "temperature", value: "warm" }],
  ["cold", { key: "temperature", value: "cold" }],
]);

export const PREPOSITIONS = new Map<string, PrepositionKind>([
  ["in", "locative"],
  ["at", "locative"],
  ["on", "locative"],
  ["near", "locative"],
  ["under", "locative"],
  ["over", "locative"],
  ["behind", "locative"],
  ["inside", "locative"],
  ["outside", "locative"],
  ["around", "locative"],
  ["within", "locative"],
  ["beside", "locative"],
  ["between", "locative"],
  ["across", "locative"],
  ["through", "locative"],
  ["from", "source"],
  ["into", "locative"],
  ["onto", "locative"],
  ["toward", "locative"],
  ["towards", "locative"],
  ["against", "locative"],
  ["among", "locative"],
  ["along", "locative"],
  ["during", "temporal"],
  ["after", "temporal"],
  ["before", "temporal"],
  ["since", "temporal"],
  ["until", "temporal"],
  ["by", "agent"],
  ["with", "manner"],
  ["without", "manner"],
  ["using", "manner"],
  ["via", "manner"],
  ["like", "manner"],
  ["as", "manner"],
  ["for", "benefactive"],
  ["because", "causal"],
  ["about", "topic"],
  ["of", "possession"],
  ["to", "purpose"],
  ["per", "temporal"],
]);

export const QUANTIFIERS = new Map<string, string>([
  ["one", "1"],
  ["two", "2"],
  ["three", "3"],
  ["four", "4"],
  ["five", "5"],
  ["six", "6"],
  ["seven", "7"],
  ["eight", "8"],
  ["nine", "9"],
  ["ten", "10"],
  ["eleven", "11"],
  ["twelve", "12"],
  ["twenty", "20"],
  ["hundred", "100"],
  ["many", "many"],
  ["few", "few"],
  ["some", "some"],
  ["all", "all"],
  ["every", "every"],
  ["each", "each"],
  ["several", "several"],
  ["dozen", "12"],
]);

export function lemmaCandidates(word: string): string[] {
  const normalized = word.toLowerCase();
  const candidates = [normalized];
  if (normalized.endsWith("ies") && normalized.length > 4) {
    candidates.push(`${normalized.slice(0, -3)}y`);
  }
  if (normalized.endsWith("es") && normalized.length > 3) {
    candidates.push(normalized.slice(0, -2));
  }
  if (normalized.endsWith("s") && normalized.length > 2) {
    candidates.push(normalized.slice(0, -1));
  }
  if (normalized.endsWith("ing") && normalized.length > 5) {
    const base = normalized.slice(0, -3);
    candidates.push(base, `${base}e`);
  }
  if (normalized.endsWith("ed") && normalized.length > 4) {
    const base = normalized.slice(0, -2);
    candidates.push(base, `${base}e`);
  }
  if (normalized.endsWith("er") && normalized.length > 4) {
    candidates.push(normalized.slice(0, -2), normalized.slice(0, -1));
  }
  return [...new Set(candidates)];
}

export function lookupConcept(word: string): ConceptEntry | undefined {
  for (const candidate of lemmaCandidates(word)) {
    const concept = CONCEPT_INDEX.get(candidate);
    if (concept) return concept;
  }
  return undefined;
}

export function lookupVerb(word: string): VerbEntry | undefined {
  for (const candidate of lemmaCandidates(word)) {
    const verb = VERBS.get(candidate);
    if (verb) return verb;
  }
  return undefined;
}

export function lookupAdjective(word: string): AdjectiveEntry | undefined {
  return ADJECTIVES.get(word.toLowerCase());
}

export function lookupPreposition(word: string): PrepositionKind | undefined {
  return PREPOSITIONS.get(word.toLowerCase());
}
