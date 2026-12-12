import type { BuildingFunction, NpcRole, WorldPlan } from "./types.js";

function countBy<T extends string>(values: readonly T[]): [T, number][] {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function renderWorld(plan: WorldPlan): string {
  const lines: string[] = [];
  lines.push(`# ${plan.name}`);
  lines.push("");
  lines.push(
    `**Seed:** \`${plan.seed}\` · **Style:** ${plan.style} · **Size:** ${plan.sizeKm} km · **Regions:** ${plan.summary.regions}`,
  );
  lines.push("");

  lines.push("## Summary");
  lines.push("");
  lines.push("| Thing | Count |");
  lines.push("| --- | ---: |");
  lines.push(`| Regions | ${plan.summary.regions} |`);
  lines.push(`| Settlements | ${plan.summary.settlements} |`);
  lines.push(`| Buildings | ${plan.summary.buildings} |`);
  lines.push(`| NPCs | ${plan.summary.npcs} |`);
  lines.push(`| Fauna groups | ${plan.summary.fauna} |`);
  lines.push(`| Quests | ${plan.summary.quests} |`);
  lines.push(`| Encounters | ${plan.summary.encounters} |`);
  lines.push(`| Streaming cells | ${plan.summary.streamingCells} |`);
  lines.push("");

  lines.push("## Render budget");
  lines.push("");
  lines.push(
    `Per settlement cell: ${plan.streaming.budget.triangles.toLocaleString()} triangles · ` +
      `${plan.streaming.budget.textureMB} MB textures · ` +
      `${plan.streaming.budget.drawCalls} draw calls · ` +
      `${plan.streaming.budget.bones} bones. Cell size ${plan.streaming.cellSizeM} m.`,
  );
  lines.push("");

  for (const region of plan.regions) {
    lines.push(`## ${region.name}`);
    lines.push("");
    lines.push(
      `Biome **${region.biome}** · ${region.climate} · faction **${region.faction}** · danger ${pct(region.danger)} · magic ${pct(region.magic)}`,
    );
    lines.push("");
    lines.push("### Settlements");
    lines.push("");
    if (region.settlements.length === 0) {
      lines.push("No settlements.");
      lines.push("");
    }
    for (const settlement of region.settlements) {
      lines.push(
        `#### ${settlement.name} · ${settlement.type.replaceAll("_", " ")}`,
      );
      lines.push("");
      lines.push(
        `Population ${settlement.population} · prosperity ${pct(settlement.prosperity)} · defense ${pct(settlement.defense)} · magic ${pct(settlement.magic)} · ${settlement.culture} culture · ${settlement.faction}`,
      );
      lines.push("");
      lines.push(
        `Palette: \`${settlement.palette.primary}\` \`${settlement.palette.secondary}\` \`${settlement.palette.accent}\` \`${settlement.palette.roof}\``,
      );
      lines.push("");
      lines.push("Buildings:");
      for (const [fn, count] of countBy(
        settlement.buildings.map((building) => building.function as BuildingFunction),
      )) {
        lines.push(`- ${fn.replaceAll("_", " ")} × ${count}`);
      }
      lines.push("");
      lines.push("NPC roles:");
      for (const [role, count] of countBy(
        settlement.npcs.map((npc) => npc.role as NpcRole),
      )) {
        lines.push(`- ${role.replaceAll("_", " ")} × ${count}`);
      }
      lines.push("");
      if (settlement.fauna.length > 0) {
        lines.push(
          `Fauna: ${settlement.fauna
            .map((fauna) => `${fauna.species} (${fauna.role}, ${fauna.count})`)
            .join(", ")}.`,
        );
        lines.push("");
      }
      if (settlement.quests.length > 0) {
        lines.push("Quest hooks:");
        for (const quest of settlement.quests) {
          const giver = settlement.npcs.find((npc) => npc.id === quest.giverNpcId);
          lines.push(
            `- **${quest.title}** · ${quest.type} · level ${quest.level} · from ${giver?.name ?? "unknown"} · ${quest.reward.coins} coins`,
          );
          lines.push(`  - ${quest.summary}`);
        }
        lines.push("");
      }
      if (settlement.encounters.length > 0) {
        lines.push("Encounters:");
        for (const encounter of settlement.encounters) {
          lines.push(
            `- ${encounter.type.replaceAll("_", " ")} · level ${encounter.level} · ${encounter.creatures.join(", ")} · ${encounter.location}`,
          );
        }
        lines.push("");
      }
    }

    lines.push("### Landmarks");
    lines.push("");
    if (region.landmarks.length === 0) {
      lines.push("No landmarks.");
    }
    for (const landmark of region.landmarks) {
      lines.push(
        `- **${landmark.name}** · ${landmark.type.replaceAll("_", " ")} · ${landmark.description}`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}
