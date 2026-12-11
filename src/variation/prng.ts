export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Weighted<T> {
  value: T;
  weight: number;
}

export class Random {
  readonly seed: number;
  private readonly next: () => number;

  constructor(seed: string | number) {
    this.seed = typeof seed === "number" ? seed >>> 0 : hashString(seed);
    this.next = mulberry32(this.seed);
  }

  float(): number {
    return this.next();
  }

  range(min: number, max: number): number {
    if (max <= min) return min;
    return min + this.next() * (max - min);
  }

  int(min: number, max: number): number {
    const lower = Math.ceil(min);
    const upper = Math.floor(max);
    if (upper <= lower) return lower;
    return lower + Math.floor(this.next() * (upper - lower + 1));
  }

  chance(probability: number): boolean {
    return this.next() < Math.max(0, Math.min(1, probability));
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error("Cannot pick from an empty list.");
    return items[Math.floor(this.next() * items.length)] as T;
  }

  weighted<T>(items: readonly Weighted<T>[]): T {
    if (items.length === 0) throw new Error("Cannot pick from an empty list.");
    const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
    if (total <= 0) return this.pick(items).value;
    let ticket = this.next() * total;
    for (const item of items) {
      ticket -= Math.max(0, item.weight);
      if (ticket <= 0) return item.value;
    }
    return items[items.length - 1]!.value;
  }

  shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(this.next() * (index + 1));
      [copy[index], copy[swap]] = [copy[swap] as T, copy[index] as T];
    }
    return copy;
  }

  normal(mean = 0, standardDeviation = 1): number {
    const u1 = Math.max(this.next(), Number.EPSILON);
    const u2 = this.next();
    const magnitude = Math.sqrt(-2 * Math.log(u1));
    return mean + standardDeviation * magnitude * Math.cos(2 * Math.PI * u2);
  }

  sign(): number {
    return this.next() < 0.5 ? -1 : 1;
  }
}
