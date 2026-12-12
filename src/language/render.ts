import type { AssetClass } from "../types.js";
import type { Phrase, SemanticFrame, SemanticRole } from "./types.js";

export interface LatticeHint {
  class?: AssetClass;
  category?: string;
  tags: string[];
  style?: string;
  platform?: string;
  quality?: string;
}

const CANONICAL_TO_CLASS: Record<string, AssetClass> = {
  character: "character",
  creature: "creature",
  prop: "prop",
  environment: "environment",
  architecture: "architecture",
  settlement: "architecture",
  vehicle: "vehicle",
  vegetation: "vegetation",
  vfx: "vfx",
  world: "environment",
};

const CLASS_TO_CATEGORY: Partial<Record<AssetClass, string>> = {
  character: "humanoid",
  creature: "quadruped",
  prop: "gameplay",
  environment: "exterior",
  architecture: "building",
  vehicle: "ground",
  vegetation: "tree",
  vfx: "particle",
};

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function withPreposition(phrase: Phrase | undefined, fallback: string): string | undefined {
  if (!phrase) return undefined;
  return `${phrase.preposition ?? fallback} ${phrase.text}`;
}

export function renderFrame(frame: SemanticFrame): string {
  const what = frame.object?.text ?? frame.roles.what?.text ?? "the asset";
  const quantity = frame.roles.howMany?.text;
  const style = frame.attributes
    .filter((attribute) => attribute.key === "style")
    .map((attribute) => attribute.value);

  const verb =
    frame.intent === "query"
      ? "Find"
      : frame.intent === "modify"
        ? "Modify"
        : frame.intent === "analyze"
          ? "Analyse"
          : frame.intent === "compare"
            ? "Compare"
            : frame.intent === "describe"
              ? "Describe"
              : "Create";

  const parts = [`${verb} ${quantity ? `${quantity} ` : ""}${what}`];
  if (frame.roles.who) {
    parts.push(
      frame.roles.who.preposition
        ? `${frame.roles.who.preposition} ${frame.roles.who.text}`
        : `for ${frame.roles.who.text}`,
    );
  }
  const where = withPreposition(frame.roles.where, "in");
  const when = withPreposition(frame.roles.when, "at");
  const why = withPreposition(frame.roles.why, "because");
  const how = withPreposition(frame.roles.how, "using");
  if (where) parts.push(where);
  if (when) parts.push(when);
  if (why) parts.push(why);
  if (how) parts.push(how);
  if (style.length > 0) parts.push(`in a ${style.join(" ")} style`);
  return `${parts.join(" ")}.`;
}

export function frameToLatticeHint(frame: SemanticFrame): LatticeHint {
  const tags = new Set<string>();
  let assetClass: AssetClass | undefined;

  for (const entity of frame.entities) {
    tags.add(entity.canonical);
    if (!assetClass) {
      const mapped = CANONICAL_TO_CLASS[entity.canonical];
      if (mapped) assetClass = mapped;
    }
  }
  for (const attribute of frame.attributes) {
    tags.add(`${attribute.key}:${attribute.value}`);
  }
  for (const role of Object.keys(frame.roles) as SemanticRole[]) {
    tags.add(`role:${role}`);
  }

  const style = frame.attributes.find((attribute) => attribute.key === "style")?.value;
  const platform = frame.attributes.find((attribute) => attribute.key === "platform")?.value;
  const quality = frame.attributes.find((attribute) => attribute.key === "quality")?.value;

  return {
    class: assetClass,
    category: assetClass ? CLASS_TO_CATEGORY[assetClass] : undefined,
    tags: [...tags],
    style,
    platform,
    quality,
  };
}

export function renderFrameMarkdown(frame: SemanticFrame): string {
  const lines: string[] = [];
  lines.push(`## ${frame.text}`);
  lines.push("");
  lines.push(`- Speech act: **${frame.speechAct}**`);
  lines.push(`- Intent: **${frame.intent}**`);
  lines.push(`- Predicate: ${frame.predicate ?? "-"}`);
  lines.push(`- Subject: ${frame.subject?.text ?? "-"}`);
  lines.push(`- Object: ${frame.object?.text ?? "-"}`);
  lines.push(`- Confidence: ${frame.confidence}`);
  lines.push("");

  const roles = Object.entries(frame.roles) as [SemanticRole, Phrase][];
  lines.push("### Semantic roles");
  lines.push("");
  if (roles.length === 0) {
    lines.push("No roles found.");
  } else {
    lines.push("| Role | Phrase | Preposition | Head |");
    lines.push("| --- | --- | --- | --- |");
    for (const [role, phrase] of roles) {
      lines.push(
        `| ${role} | ${phrase.text} | ${phrase.preposition ?? "-"} | ${phrase.head} |`,
      );
    }
  }
  lines.push("");

  lines.push("### Entities");
  lines.push("");
  if (frame.entities.length === 0) {
    lines.push("No known entities.");
  } else {
    for (const entity of frame.entities) {
      lines.push(
        `- \`${entity.text}\` → **${entity.canonical}** (${entity.kind})`,
      );
    }
  }
  lines.push("");

  lines.push("### Attributes");
  lines.push("");
  if (frame.attributes.length === 0) {
    lines.push("No known attributes.");
  } else {
    for (const attribute of frame.attributes) {
      lines.push(`- \`${attribute.text}\` → ${attribute.key}=${attribute.value}`);
    }
  }
  lines.push("");

  lines.push("### Lattice hint");
  lines.push("");
  lines.push("```json");
  lines.push(JSON.stringify(frameToLatticeHint(frame), null, 2));
  lines.push("```");
  lines.push("");

  lines.push("### Canonical reconstruction");
  lines.push("");
  lines.push(`> ${capitalise(renderFrame(frame))}`);
  lines.push("");

  if (frame.residue.length > 0) {
    lines.push("### Residue");
    lines.push("");
    lines.push(frame.residue.map((word) => `\`${word}\``).join(", "));
    lines.push("");
  }

  return lines.join("\n");
}

export function renderFramesMarkdown(frames: readonly SemanticFrame[]): string {
  const lines: string[] = ["# Intent frames", ""];
  frames.forEach((frame, index) => {
    if (index > 0) lines.push("---", "");
    lines.push(renderFrameMarkdown(frame));
  });
  return lines.join("\n");
}
