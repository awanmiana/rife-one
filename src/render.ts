import type { Diagnostic, ResolvedLattice } from "./types.js";

function formatValue(value: unknown): string {
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

function groupByFirstSegment(flat: Record<string, unknown>): Map<string, [string, unknown][]> {
  const groups = new Map<string, [string, unknown][]>();
  for (const path of Object.keys(flat).sort()) {
    const group = path.split(".")[0] ?? "misc";
    const values = groups.get(group) ?? [];
    values.push([path, flat[path]]);
    groups.set(group, values);
  }
  return groups;
}

function diagnosticsBySeverity(
  diagnostics: readonly Diagnostic[],
): Map<string, Diagnostic[]> {
  const groups = new Map<string, Diagnostic[]>();
  for (const diagnostic of diagnostics) {
    const values = groups.get(diagnostic.severity) ?? [];
    values.push(diagnostic);
    groups.set(diagnostic.severity, values);
  }
  return groups;
}

export function renderMarkdown(resolved: ResolvedLattice): string {
  const lines: string[] = [];
  const { request } = resolved;

  lines.push("# Lattice brief");
  lines.push("");
  lines.push(
    `**${request.class}**${request.category ? ` / ${request.category}` : ""}` +
      `${request.style ? ` · ${request.style}` : ""}` +
      `${request.platform ? ` · ${request.platform}` : ""}` +
      `${request.quality ? ` · ${request.quality}` : ""}`,
  );
  if (request.preset) lines.push(`Preset: \`${request.preset}\``);
  if (request.tags?.length) lines.push(`Tags: ${request.tags.map((tag) => `\`${tag}\``).join(", ")}`);
  lines.push("");

  lines.push("## Applied cells");
  lines.push("");
  for (const cell of resolved.cells) {
    lines.push(`- \`${cell.id}\` (${cell.layer})`);
  }
  lines.push("");

  lines.push("## Resolved specification");
  lines.push("");
  for (const [group, entries] of groupByFirstSegment(resolved.flat)) {
    lines.push(`### ${group}`);
    lines.push("");
    for (const [path, value] of entries) {
      lines.push(`- \`${path}\`: ${formatValue(value)}`);
    }
    lines.push("");
  }

  const envelopeEntries = Object.entries(resolved.envelopes);
  if (envelopeEntries.length > 0) {
    lines.push("## Open envelopes");
    lines.push("");
    lines.push("These are constraints without a literal value yet.");
    lines.push("");
    for (const [path, envelope] of envelopeEntries) {
      const bits: string[] = [];
      if (envelope.min !== undefined) bits.push(`min ${envelope.min}`);
      if (envelope.max !== undefined) bits.push(`max ${envelope.max}`);
      if (envelope.allowed) bits.push(`one of ${envelope.allowed.map(formatValue).join(", ")}`);
      if (envelope.patterns) bits.push(`matches ${envelope.patterns.map((p) => `/${p}/`).join(", ")}`);
      if (envelope.required) bits.push("required");
      if (envelope.recommended) bits.push("recommended");
      lines.push(`- \`${path}\`: ${bits.join("; ")}`);
    }
    lines.push("");
  }

  const budgets = Object.entries(resolved.budgets);
  if (budgets.length > 0) {
    lines.push("## Budgets");
    lines.push("");
    lines.push("| Budget | Value |");
    lines.push("| --- | ---: |");
    for (const [path, value] of budgets) {
      lines.push(`| \`${path}\` | ${value} |`);
    }
    lines.push("");
  }

  lines.push("## Pipeline");
  lines.push("");
  for (const task of resolved.tasks) {
    lines.push(
      `- [ ] **${task.stage}** · ${task.title} (\`${task.id}\`)${task.optional ? " _optional_" : ""}`,
    );
    if (task.details) lines.push(`  - ${task.details}`);
    if (task.dependsOn?.length) {
      lines.push(`  - depends on: ${task.dependsOn.map((id) => `\`${id}\``).join(", ")}`);
    }
  }
  lines.push("");

  if (resolved.recommendations.length > 0) {
    lines.push("## Recommendations");
    lines.push("");
    for (const recommendation of resolved.recommendations) {
      lines.push(`- ${recommendation}`);
    }
    lines.push("");
  }

  const grouped = diagnosticsBySeverity(resolved.diagnostics);
  if (resolved.diagnostics.length > 0) {
    lines.push("## Diagnostics");
    lines.push("");
    for (const severity of ["error", "warning", "info"]) {
      const diagnostics = grouped.get(severity);
      if (!diagnostics?.length) continue;
      lines.push(`### ${severity}`);
      lines.push("");
      for (const diagnostic of diagnostics) {
        lines.push(
          `- \`${diagnostic.code}\` ${diagnostic.message}` +
            (diagnostic.path ? ` _(${diagnostic.path})_` : ""),
        );
      }
      lines.push("");
    }
  } else {
    lines.push("## Diagnostics");
    lines.push("");
    lines.push("No diagnostics.");
    lines.push("");
  }

  return lines.join("\n");
}
