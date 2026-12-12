# Language and intent frames

The lattice is not trained for English grammar. Its native input is structured: selectors, paths, constraints and JSON. This module adds a deterministic shallow semantic parser in front of it.

```bash
node dist/cli.js parse "Build a fluffy realistic wolf creature in the snowy forest at night for a mobile RPG"
```

```ts
import { parseText, renderFrame, frameToLatticeHint } from "@rife/lattice";

const [frame] = parseText("Build a fluffy wolf creature in the forest at night");
console.log(frame.roles);
console.log(renderFrame(frame));
console.log(frameToLatticeHint(frame));
```

## What it extracts

- **Speech act**: command, request, question or statement.
- **Intent**: create, modify, query, describe, compare, analyze or unknown.
- **Predicate**: the main verb lemma.
- **Subject** and **object** phrases.
- **Semantic roles**:
  - `who` - person, role or agent
  - `what` - patient, theme or topic
  - `when` - time, season, era
  - `where` - place, biome, settlement
  - `why` - reason or purpose
  - `how` - method, instrument, manner
  - `which` - selection or possession
  - `howMany` - quantity
- **Entities** from a small domain lexicon.
- **Attributes** such as style, platform, surface, era, mood and condition.
- **Confidence** and **residue** (unknown words), instead of pretending everything was understood.

## Example

Input:

```text
Build a fluffy realistic wolf creature in the snowy forest at night for a mobile RPG
```

Frame:

```json
{
  "speechAct": "command",
  "intent": "create",
  "predicate": "create",
  "object": "a fluffy realistic wolf creature",
  "roles": {
    "where": "in the snowy forest",
    "when": "at night",
    "why": "for a mobile RPG",
    "what": "a fluffy realistic wolf creature"
  },
  "attributes": [
    "surface=fur",
    "style=realistic",
    "weather=snow",
    "platform=mobile"
  ]
}
```

Canonical reconstruction:

```text
Create a fluffy realistic wolf creature in the snowy forest at night for a mobile RPG.
```

## How it works

1. **Tokenize** words, numbers and punctuation.
2. **Find the predicate** by scanning verb lemmas, skipping auxiliaries and request markers.
3. **Split subject and object** around the predicate.
4. **Extract prepositional phrases** and classify them by preposition, head noun and context.
5. **Map wh-words** to roles when they are not part of a comma-separated list.
6. **Extract entities and attributes** from the lexicon.
7. **Classify intent** from the predicate, speech act and entity evidence.
8. **Score confidence** and collect unknown tokens as residue.
9. **Reconstruct** a canonical sentence from the frame.

The parser is deterministic. There is no model, no training data and no hidden probability distribution.

## Lattice hint

`frameToLatticeHint(frame)` is deliberately conservative:

```ts
{
  class: "creature",
  category: "quadruped",
  tags: ["creature", "surface:fur", "style:realistic", "role:where"],
  style: "realistic",
  platform: "mobile"
}
```

It only suggests a class when an entity maps cleanly to one. A vague sentence produces a vague hint.

## Extending the lexicon

Add concepts, verbs, adjectives or prepositions in `src/language/lexicon.ts`:

```ts
export const CONCEPTS = [
  {
    canonical: "material",
    kind: "material",
    words: ["wax", "resin", "amber"],
  },
];
```

Then add a test in `test/language.test.mjs`.

## Limits

This is a shallow semantic parser, not human language understanding. It does not handle:

- arbitrary nested clauses or full dependency syntax
- coreference ("she", "it", "the former")
- sarcasm, metaphor or presupposition
- implicit subjects across long sentences
- language other than English
- world knowledge beyond the lexicon

It is designed to be explainable, deterministic and useful for asset/world requests. A trained parser or language model could later sit in front of the same `SemanticFrame` interface.
