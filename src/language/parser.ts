import {
  AUXILIARIES,
  CONJUNCTIONS,
  DETERMINERS,
  PERSON_NOUNS,
  PLACE_NOUNS,
  PRONOUNS,
  QUANTIFIERS,
  REQUEST_MARKERS,
  STOPWORDS,
  TIME_NOUNS,
  WH_WORDS,
  lemmaCandidates,
  lookupAdjective,
  lookupConcept,
  lookupPreposition,
  lookupVerb,
} from "./lexicon.js";
import type {
  AttributeMention,
  EntityMention,
  IntentKind,
  Phrase,
  SemanticFrame,
  SemanticRole,
  SpeechAct,
  Token,
} from "./types.js";

const ROLE_FROM_WH: Record<string, SemanticRole> = {
  who: "who",
  whom: "who",
  whose: "which",
  what: "what",
  when: "when",
  where: "where",
  why: "why",
  how: "how",
  which: "which",
};

export function tokenize(text: string): Token[] {
  const matches =
    text
      .replace(/[’]/g, "'")
      .match(/[A-Za-z]+(?:'[A-Za-z]+)?|\d+(?:\.\d+)?|[^\s]/g) ?? [];
  return matches.map((value, index) => ({
    text: value,
    normalized: value.toLowerCase(),
    index,
    kind: /^\d/.test(value) ? "number" : /^[A-Za-z]/.test(value) ? "word" : "punctuation",
  }));
}

function tokenList(tokens: readonly Token[]): string {
  return tokens.map((token) => token.text).join(" ").trim();
}

function phraseFromTokens(
  tokens: readonly Token[],
  preposition?: string,
): Phrase | undefined {
  const clean = tokens.filter((token) => token.kind !== "punctuation");
  if (clean.length === 0) return undefined;
  const content = clean.filter(
    (token) => !DETERMINERS.has(token.normalized) && !CONJUNCTIONS.has(token.normalized),
  );
  const headToken = content.at(-1) ?? clean.at(-1);
  return {
    text: tokenList(clean),
    head: headToken?.normalized ?? "",
    preposition,
    tokens: clean.map((token) => token.normalized),
  };
}

function headMatches(head: string, words: ReadonlySet<string>): boolean {
  return lemmaCandidates(head).some((candidate) => words.has(candidate));
}

interface PrepositionalPhrase {
  marker: string;
  start: number;
  end: number;
  tokens: Token[];
}

function extractPrepositionalPhrases(tokens: readonly Token[]): PrepositionalPhrase[] {
  const phrases: PrepositionalPhrase[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index] as Token;
    if (token.kind !== "word") continue;
    let marker: string | undefined;
    let contentStart = index + 1;
    if (token.normalized === "so" && tokens[index + 1]?.normalized === "that") {
      marker = "so that";
      contentStart = index + 2;
    } else if (
      token.normalized === "in" &&
      tokens[index + 1]?.normalized === "order" &&
      tokens[index + 2]?.normalized === "to"
    ) {
      marker = "in order to";
      contentStart = index + 3;
    } else if (lookupPreposition(token.normalized)) {
      marker = token.normalized;
    }
    if (!marker) continue;

    let end = contentStart;
    while (end < tokens.length) {
      const next = tokens[end] as Token;
      if (next.kind === "punctuation") break;
      if (
        next.kind === "word" &&
        (lookupPreposition(next.normalized) ||
          (next.normalized === "so" && tokens[end + 1]?.normalized === "that"))
      ) {
        break;
      }
      if (
        next.kind === "word" &&
        CONJUNCTIONS.has(next.normalized) &&
        tokens[end + 1]?.kind === "word" &&
        lookupPreposition((tokens[end + 1] as Token).normalized)
      ) {
        break;
      }
      end += 1;
    }
    if (end > contentStart) {
      phrases.push({
        marker,
        start: index,
        end,
        tokens: tokens.slice(contentStart, end),
      });
    }
    index = end - 1;
  }
  return phrases;
}

function classifyPreposition(phrase: PrepositionalPhrase): SemanticRole | undefined {
  const head = phraseFromTokens(phrase.tokens)?.head ?? "";
  const marker = phrase.marker;
  const firstWord = phrase.tokens.find((token) => token.kind === "word");
  const startsWithVerb = firstWord ? Boolean(lookupVerb(firstWord.normalized)) : false;

  if (marker === "because" || marker === "so that" || marker === "in order to") return "why";
  if (marker === "for") {
    if (headMatches(head, PERSON_NOUNS)) return "who";
    return "why";
  }
  if (marker === "about") return "what";
  if (marker === "of") return "which";
  if (marker === "by") {
    return headMatches(head, PERSON_NOUNS) ? "who" : "how";
  }
  if (["with", "without", "using", "via", "like", "as"].includes(marker)) return "how";
  if (["during", "after", "before", "until", "per"].includes(marker)) return "when";
  if (marker === "since") {
    return headMatches(head, TIME_NOUNS) ? "when" : "why";
  }
  if (marker === "from") return "where";
  if (marker === "to") {
    return startsWithVerb ? "why" : headMatches(head, PLACE_NOUNS) ? "where" : "why";
  }
  if (["in", "at", "on"].includes(marker)) {
    return headMatches(head, TIME_NOUNS) ? "when" : "where";
  }
  if (
    [
      "near",
      "under",
      "over",
      "behind",
      "inside",
      "outside",
      "around",
      "within",
      "beside",
      "between",
      "across",
      "through",
      "into",
      "onto",
      "toward",
      "towards",
      "against",
      "among",
      "along",
    ].includes(marker)
  ) {
    return "where";
  }
  return undefined;
}

function addRole(
  roles: Partial<Record<SemanticRole, Phrase>>,
  role: SemanticRole,
  phrase: Phrase,
): void {
  const existing = roles[role];
  if (!existing) {
    roles[role] = phrase;
    return;
  }
  roles[role] = {
    text: `${existing.text} and ${phrase.text}`,
    head: phrase.head,
    preposition: existing.preposition ?? phrase.preposition,
    tokens: [...existing.tokens, "and", ...phrase.tokens],
  };
}

function findPredicate(tokens: readonly Token[]): { index: number; lemma: string; intent?: IntentKind } | undefined {
  let first: { index: number; lemma: string; intent?: IntentKind } | undefined;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index] as Token;
    if (token.kind !== "word") continue;
    const verb = lookupVerb(token.normalized);
    if (!verb) continue;
    if (!first) first = { index, lemma: verb.lemma, intent: verb.intent };
    if (AUXILIARIES.has(token.normalized) || REQUEST_MARKERS.has(token.normalized)) continue;
    return { index, lemma: verb.lemma, intent: verb.intent };
  }
  return first;
}

function extractSubject(tokens: readonly Token[], predicateIndex: number | undefined): Phrase | undefined {
  if (predicateIndex === undefined) return undefined;
  let start = 0;
  while (
    start < predicateIndex &&
    (AUXILIARIES.has((tokens[start] as Token).normalized) ||
      WH_WORDS.has((tokens[start] as Token).normalized) ||
      REQUEST_MARKERS.has((tokens[start] as Token).normalized))
  ) {
    start += 1;
  }
  let end = predicateIndex;
  for (let index = start; index < predicateIndex; index += 1) {
    const token = tokens[index] as Token;
    if (token.kind !== "word") continue;
    if (
      index > start &&
      lookupVerb(token.normalized) &&
      !AUXILIARIES.has(token.normalized)
    ) {
      end = index;
      break;
    }
    if (
      token.normalized === "to" &&
      tokens[index + 1]?.kind === "word" &&
      lookupVerb((tokens[index + 1] as Token).normalized)
    ) {
      end = index;
      break;
    }
  }
  const span = tokens.slice(start, end).filter((token) => token.kind !== "punctuation");
  while (
    span.length > 0 &&
    (CONJUNCTIONS.has((span.at(-1) as Token).normalized) ||
      (span.at(-1) as Token).normalized === "to")
  ) {
    span.pop();
  }
  return phraseFromTokens(span);
}

function extractObject(tokens: readonly Token[], predicateIndex: number | undefined): Phrase | undefined {
  if (predicateIndex === undefined) return undefined;
  const start = predicateIndex + 1;
  let end = tokens.length;
  for (let index = start; index < tokens.length; index += 1) {
    const token = tokens[index] as Token;
    if (token.kind === "punctuation") {
      end = index;
      break;
    }
    if (token.kind === "word" && lookupPreposition(token.normalized)) {
      end = index;
      break;
    }
    if (
      token.kind === "word" &&
      ["because", "that", "which", "who", "where", "when"].includes(token.normalized)
    ) {
      end = index;
      break;
    }
  }
  for (let index = start; index < end; index += 1) {
    const token = tokens[index] as Token;
    if (
      index > start &&
      token.kind === "word" &&
      lookupVerb(token.normalized) &&
      !AUXILIARIES.has(token.normalized)
    ) {
      end = index;
      break;
    }
  }
  const span = tokens.slice(start, end).filter((token) => token.kind !== "punctuation");
  return phraseFromTokens(span);
}

function extractEntities(
  tokens: readonly Token[],
  predicateIndex: number | undefined,
): EntityMention[] {
  const entities: EntityMention[] = [];
  for (const token of tokens) {
    if (token.kind !== "word") continue;
    if (token.index === predicateIndex) continue;
    if (AUXILIARIES.has(token.normalized)) continue;
    const concept = lookupConcept(token.normalized);
    if (!concept) continue;
    entities.push({
      text: token.text,
      canonical: concept.canonical,
      kind: concept.kind,
      tokenIndex: token.index,
      confidence: 0.9,
    });
  }
  return entities;
}

function extractAttributes(tokens: readonly Token[]): AttributeMention[] {
  const attributes: AttributeMention[] = [];
  for (const token of tokens) {
    if (token.kind === "number") {
      attributes.push({
        key: "quantity",
        value: token.normalized,
        text: token.text,
        tokenIndex: token.index,
      });
      continue;
    }
    if (token.kind !== "word") continue;
    const adjective = lookupAdjective(token.normalized);
    if (adjective) {
      attributes.push({
        key: adjective.key,
        value: adjective.value,
        text: token.text,
        tokenIndex: token.index,
      });
      continue;
    }
    const quantifier = QUANTIFIERS.get(token.normalized);
    if (quantifier) {
      attributes.push({
        key: "quantity",
        value: quantifier,
        text: token.text,
        tokenIndex: token.index,
      });
    }
  }
  return attributes;
}

function isKnownToken(token: Token): boolean {
  if (token.kind !== "word") return true;
  return Boolean(
    STOPWORDS.has(token.normalized) ||
      PRONOUNS.has(token.normalized) ||
      WH_WORDS.has(token.normalized) ||
      AUXILIARIES.has(token.normalized) ||
      REQUEST_MARKERS.has(token.normalized) ||
      QUANTIFIERS.has(token.normalized) ||
      lookupConcept(token.normalized) ||
      lookupVerb(token.normalized) ||
      lookupAdjective(token.normalized) ||
      lookupPreposition(token.normalized),
  );
}

function speechActOf(text: string, tokens: readonly Token[], hasRequestMarker: boolean): SpeechAct {
  const first = tokens.find((token) => token.kind === "word");
  if (text.includes("?") || (first && WH_WORDS.has(first.normalized))) return "question";
  if (hasRequestMarker) return "request";
  if (first && lookupVerb(first.normalized)) return "command";
  return "statement";
}

export function parseSentence(text: string): SemanticFrame {
  const trimmed = text.trim();
  const tokens = tokenize(trimmed);
  const predicate = findPredicate(tokens);
  const subject = extractSubject(tokens, predicate?.index);
  const object = extractObject(tokens, predicate?.index);
  const roles: Partial<Record<SemanticRole, Phrase>> = {};

  for (const phrase of extractPrepositionalPhrases(tokens)) {
    const role = classifyPreposition(phrase);
    if (!role) continue;
    const content = phraseFromTokens(phrase.tokens, phrase.marker);
    if (content) addRole(roles, role, content);
  }

  const entities = extractEntities(tokens, predicate?.index);
  const attributes = extractAttributes(tokens);
  const hasRequestMarker = tokens.some((token) => REQUEST_MARKERS.has(token.normalized));
  const speechAct = speechActOf(trimmed, tokens, hasRequestMarker);
  const intent: IntentKind = predicate?.intent ?? (speechAct === "question" ? "describe" : entities.length > 0 ? "describe" : "unknown");

  if (!roles.who && subject) {
    const personish =
      subject.tokens.some(
        (token) => headMatches(token, PERSON_NOUNS) || PRONOUNS.has(token),
      ) || subject.tokens.includes("who");
    if (personish) roles.who = subject;
  }
  if (!roles.what && object) roles.what = object;

  const quantityToken = tokens.find(
    (token) =>
      token.kind === "number" ||
      (token.kind === "word" && QUANTIFIERS.has(token.normalized)),
  );
  if (!roles.howMany && quantityToken) {
    roles.howMany = {
      text: quantityToken.text,
      head: quantityToken.normalized,
      tokens: [quantityToken.normalized],
    };
  }

  const whToken = tokens.find((token, index) => {
    if (!WH_WORDS.has(token.normalized)) return false;
    const previous = tokens[index - 1];
    return !(previous?.kind === "punctuation" && previous.normalized === ",");
  });
  if (whToken) {
    const role = ROLE_FROM_WH[whToken.normalized];
    if (role && !roles[role]) {
      const fallback =
        role === "who" ? subject : role === "what" ? object : role === "which" ? object : undefined;
      if (fallback) {
        roles[role] = fallback;
      } else {
        const focusTokens = tokens
          .slice(whToken.index + 1)
          .filter(
            (token) =>
              token.kind !== "punctuation" &&
              !AUXILIARIES.has(token.normalized),
          );
        const focus = phraseFromTokens(focusTokens, whToken.normalized);
        if (focus) roles[role] = focus;
      }
    }
  }

  const residue = tokens
    .filter((token) => !isKnownToken(token))
    .map((token) => token.text);

  let confidence = 0.25;
  if (predicate) confidence += 0.2;
  if (subject) confidence += 0.15;
  if (object) confidence += 0.15;
  confidence += Math.min(0.2, Object.keys(roles).length * 0.04);
  if (entities.length > 0) confidence += 0.05;
  if (residue.length > 3) confidence -= 0.1;

  return {
    text: trimmed,
    normalized: tokens.map((token) => token.normalized).join(" "),
    speechAct,
    intent,
    predicate: predicate?.lemma,
    subject,
    object,
    roles,
    entities,
    attributes,
    modifiers: attributes.map((attribute) => attribute.text),
    confidence: Number(Math.max(0, Math.min(0.95, confidence)).toFixed(2)),
    residue,
  };
}

export function parseText(text: string): SemanticFrame[] {
  const chunks = text.match(/[^.!?;]+[.!?;]?/g) ?? [text];
  const frames = chunks
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => parseSentence(chunk));
  return frames.length > 0 ? frames : [parseSentence(text)];
}
