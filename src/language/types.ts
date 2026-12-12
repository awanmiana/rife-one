export type TokenKind = "word" | "number" | "punctuation";

export interface Token {
  text: string;
  normalized: string;
  index: number;
  kind: TokenKind;
}

export type SemanticRole =
  | "who"
  | "what"
  | "when"
  | "where"
  | "why"
  | "how"
  | "which"
  | "howMany";

export type IntentKind =
  | "create"
  | "modify"
  | "query"
  | "describe"
  | "compare"
  | "analyze"
  | "unknown";

export type SpeechAct = "command" | "request" | "question" | "statement";

export type EntityKind =
  | "asset"
  | "material"
  | "feature"
  | "place"
  | "person"
  | "time"
  | "attribute"
  | "unknown";

export interface Phrase {
  text: string;
  head: string;
  preposition?: string;
  tokens: string[];
}

export interface EntityMention {
  text: string;
  canonical: string;
  kind: EntityKind;
  tokenIndex: number;
  confidence: number;
}

export interface AttributeMention {
  key: string;
  value: string;
  text: string;
  tokenIndex: number;
}

export interface SemanticFrame {
  text: string;
  normalized: string;
  speechAct: SpeechAct;
  intent: IntentKind;
  predicate?: string;
  subject?: Phrase;
  object?: Phrase;
  roles: Partial<Record<SemanticRole, Phrase>>;
  entities: EntityMention[];
  attributes: AttributeMention[];
  modifiers: string[];
  confidence: number;
  residue: string[];
}
