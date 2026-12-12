import type { BuildingPlan, PropPlan, SettlementPlan, WorldPlan } from "./types.js";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const value = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  return [
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  ];
}

function safeName(value: string): string {
  return value.replace(/[^A-Za-z0-9_.-]+/g, "_");
}

function rotate(x: number, z: number, degrees: number): [number, number] {
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return [x * cos - z * sin, x * sin + z * cos];
}

class ObjBuilder {
  readonly lines: string[] = [];
  readonly materials = new Map<string, string>();
  private vertex = 1;

  material(name: string, color: string): string {
    const key = safeName(name);
    if (!this.materials.has(key)) this.materials.set(key, color);
    return key;
  }

  object(name: string): void {
    this.lines.push(`o ${safeName(name)}`);
  }

  private addVertex(x: number, y: number, z: number): number {
    this.lines.push(`v ${x.toFixed(3)} ${y.toFixed(3)} ${z.toFixed(3)}`);
    return this.vertex++;
  }

  private face(indices: readonly number[], material: string): void {
    this.lines.push(`usemtl ${material}`);
    this.lines.push(`f ${indices.join(" ")}`);
  }

  private quad(
    a: number,
    b: number,
    c: number,
    d: number,
    material: string,
  ): void {
    this.face([a, b, c, d], material);
  }

  box(
    cx: number,
    baseY: number,
    cz: number,
    width: number,
    height: number,
    depth: number,
    rotationDeg: number,
    material: string,
  ): void {
    const hw = width / 2;
    const hd = depth / 2;
    const corners: [number, number][] = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ].map(([x, z]) => rotate(x as number, z as number, rotationDeg));
    const bottom = corners.map(([x, z]) => this.addVertex(cx + x, baseY, cz + z));
    const top = corners.map(([x, z]) => this.addVertex(cx + x, baseY + height, cz + z));
    const [b0, b1, b2, b3] = bottom as [number, number, number, number];
    const [t0, t1, t2, t3] = top as [number, number, number, number];
    this.quad(b0, b1, b2, b3, material);
    this.quad(t0, t3, t2, t1, material);
    this.quad(b3, b2, t2, t3, material);
    this.quad(b1, b0, t0, t1, material);
    this.quad(b2, b1, t1, t2, material);
    this.quad(b0, b3, t3, t0, material);
  }

  gableRoof(
    cx: number,
    baseY: number,
    cz: number,
    width: number,
    height: number,
    depth: number,
    rotationDeg: number,
    material: string,
  ): void {
    const hw = width / 2;
    const hd = depth / 2;
    const base: [number, number][] = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ].map(([x, z]) => rotate(x as number, z as number, rotationDeg));
    const ridgeA = rotate(0, -hd, rotationDeg);
    const ridgeB = rotate(0, hd, rotationDeg);
    const p0 = this.addVertex(cx + base[0]![0], baseY, cz + base[0]![1]);
    const p1 = this.addVertex(cx + base[1]![0], baseY, cz + base[1]![1]);
    const p2 = this.addVertex(cx + base[2]![0], baseY, cz + base[2]![1]);
    const p3 = this.addVertex(cx + base[3]![0], baseY, cz + base[3]![1]);
    const r0 = this.addVertex(cx + ridgeA[0], baseY + height, cz + ridgeA[1]);
    const r1 = this.addVertex(cx + ridgeB[0], baseY + height, cz + ridgeB[1]);
    this.face([p3, p2, r1], material);
    this.face([p1, p0, r0], material);
    this.quad(p0, p3, r1, r0, material);
    this.quad(p2, p1, r0, r1, material);
  }

  cylinder(
    cx: number,
    baseY: number,
    cz: number,
    radius: number,
    height: number,
    segments: number,
    material: string,
  ): void {
    const bottom: number[] = [];
    const top: number[] = [];
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2;
      bottom.push(this.addVertex(cx + Math.cos(angle) * radius, baseY, cz + Math.sin(angle) * radius));
      top.push(this.addVertex(cx + Math.cos(angle) * radius, baseY + height, cz + Math.sin(angle) * radius));
    }
    const centerBottom = this.addVertex(cx, baseY, cz);
    const centerTop = this.addVertex(cx, baseY + height, cz);
    for (let index = 0; index < segments; index += 1) {
      const next = (index + 1) % segments;
      this.quad(bottom[index]!, top[index]!, top[next]!, bottom[next]!, material);
      this.face([centerTop, top[next]!, top[index]!], material);
      this.face([centerBottom, bottom[index]!, bottom[next]!], material);
    }
  }

  cone(
    cx: number,
    baseY: number,
    cz: number,
    radius: number,
    height: number,
    segments: number,
    material: string,
  ): void {
    const base: number[] = [];
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2;
      base.push(this.addVertex(cx + Math.cos(angle) * radius, baseY, cz + Math.sin(angle) * radius));
    }
    const apex = this.addVertex(cx, baseY + height, cz);
    const center = this.addVertex(cx, baseY, cz);
    for (let index = 0; index < segments; index += 1) {
      const next = (index + 1) % segments;
      this.face([base[index]!, apex, base[next]!], material);
      this.face([center, base[index]!, base[next]!], material);
    }
  }

  plane(cx: number, y: number, cz: number, size: number, material: string): void {
    const half = size / 2;
    const a = this.addVertex(cx - half, y, cz - half);
    const b = this.addVertex(cx + half, y, cz - half);
    const c = this.addVertex(cx + half, y, cz + half);
    const d = this.addVertex(cx - half, y, cz + half);
    this.quad(a, b, c, d, material);
  }
}

function settlementMaterials(builder: ObjBuilder, settlement: SettlementPlan): Record<string, string> {
  const prefix = safeName(settlement.id);
  return {
    wood: builder.material(`${prefix}_wood`, settlement.palette.secondary),
    stone: builder.material(`${prefix}_stone`, settlement.palette.primary),
    roof: builder.material(`${prefix}_roof`, settlement.palette.roof),
    thatch: builder.material(`${prefix}_thatch`, settlement.palette.accent),
    accent: builder.material(`${prefix}_accent`, settlement.palette.accent),
    foliage: builder.material(`${prefix}_foliage`, settlement.palette.foliage),
    ground: builder.material(`${prefix}_ground`, settlement.palette.ground),
    metal: builder.material(`${prefix}_metal`, "#5a6068"),
    water: builder.material(`${prefix}_water`, "#3a6a7a"),
  };
}

function addBuilding(
  builder: ObjBuilder,
  materials: Record<string, string>,
  building: BuildingPlan,
): void {
  const [x, z] = building.position;
  const [width, depth] = building.footprint;
  const height = building.heightM;
  builder.object(building.id);

  if (building.function === "well") {
    builder.cylinder(x, 0, z, 1, 1.2, 8, materials.stone!);
    builder.cone(x, 1.2, z, 1.3, 0.9, 8, materials.roof!);
    return;
  }

  if (building.function === "market_stall") {
    builder.box(x, 0, z, width, 2.3, depth, building.rotationDeg, materials.wood!);
    builder.box(x, 2.3, z, width + 0.4, 0.15, depth + 0.4, building.rotationDeg, materials.accent!);
    return;
  }

  const wallMaterial = ["hut", "longhouse", "farmhouse", "tavern", "shop", "stable", "dock", "warehouse", "bakery", "butcher", "apothecary", "mill"].includes(
    building.function,
  )
    ? materials.wood!
    : materials.stone!;
  const roofMaterial = ["hut", "farmhouse", "stable", "longhouse"].includes(building.function)
    ? materials.thatch!
    : materials.roof!;

  builder.box(x, 0, z, width, height, depth, building.rotationDeg, wallMaterial);
  if (building.function === "dock") {
    return;
  }
  const roofHeight = Math.min(4, Math.max(1.2, height * 0.25));
  builder.gableRoof(
    x,
    height,
    z,
    width + 0.6,
    roofHeight,
    depth + 0.6,
    building.rotationDeg,
    roofMaterial,
  );
}

function addProp(
  builder: ObjBuilder,
  materials: Record<string, string>,
  prop: PropPlan,
): void {
  const [centerX, centerZ] = prop.position;
  builder.object(prop.id);

  for (let index = 0; index < prop.count; index += 1) {
    const angle = index * 2.399963;
    const distance = Math.sqrt((index + 1) / Math.max(1, prop.count)) * prop.spreadM;
    const x = centerX + Math.cos(angle) * distance;
    const z = centerZ + Math.sin(angle) * distance;
    const wobble = 0.75 + ((index * 37) % 100) / 200;

    if (prop.type === "tree") {
      const height = 3.2 * wobble;
      builder.cylinder(x, 0, z, 0.22 * wobble, height, 6, materials.wood!);
      builder.cone(x, height * 0.65, z, 1.5 * wobble, 4.2 * wobble, 6, materials.foliage!);
      continue;
    }
    if (prop.type === "fence") {
      builder.box(x, 0, z, 0.16, 1.1, 0.16, 0, materials.wood!);
      builder.box(x, 0.55, z, 1.3, 0.12, 0.12, ((index * 47) % 180) - 90, materials.wood!);
      continue;
    }
    if (prop.type === "cart") {
      builder.box(x, 0.35, z, 1.6, 0.7, 2.4, (index * 31) % 360, materials.wood!);
      builder.box(x, 0.2, z, 2.1, 0.2, 0.2, (index * 31) % 360, materials.metal!);
      continue;
    }
    if (prop.type === "barrel") {
      builder.cylinder(x, 0, z, 0.38, 0.9, 8, materials.wood!);
      continue;
    }
    if (prop.type === "crate") {
      builder.box(x, 0, z, 0.9, 0.9, 0.9, (index * 23) % 360, materials.wood!);
      continue;
    }
    if (prop.type === "lantern") {
      builder.box(x, 0, z, 0.12, 2.2, 0.12, 0, materials.metal!);
      builder.box(x, 2.2, z, 0.35, 0.35, 0.35, 0, materials.accent!);
    }
  }
}

export function worldToObj(
  plan: WorldPlan,
  mtlName = "world.mtl",
): { obj: string; mtl: string } {
  const builder = new ObjBuilder();

  for (const region of plan.regions) {
    const ground = builder.material(`ground_${region.id}`, region.palette.ground);
    builder.object(`region_${region.id}_ground`);
    builder.plane(region.center[0], -0.05, region.center[1], region.radiusM * 2, ground);
  }

  for (const region of plan.regions) {
    for (const settlement of region.settlements) {
      const materials = settlementMaterials(builder, settlement);
      for (const building of settlement.buildings) {
        addBuilding(builder, materials, building);
      }
      for (const prop of settlement.props) {
        addProp(builder, materials, prop);
      }
    }
  }

  const mtlLines = [
    "# Lattice world blockout materials",
    "",
  ];
  for (const [name, color] of builder.materials) {
    const [r, g, b] = hexToRgb(color);
    mtlLines.push(`newmtl ${name}`);
    mtlLines.push(`Ka 0.000 0.000 0.000`);
    mtlLines.push(`Kd ${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)}`);
    mtlLines.push(`Ks 0.100 0.100 0.100`);
    mtlLines.push(`Ns 10.000`);
    mtlLines.push(`d 1.000`);
    mtlLines.push(`illum 2`);
    mtlLines.push("");
  }

  return {
    obj: [
      "# Lattice world blockout",
      `# world: ${plan.name} (${plan.seed})`,
      `mtllib ${mtlName}`,
      "",
      ...builder.lines,
      "",
    ].join("\n"),
    mtl: mtlLines.join("\n"),
  };
}
