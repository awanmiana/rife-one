import type { VariationContext } from "../types.js";
import type { Weighted } from "../prng.js";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** A numeric spread that shrinks toward the midpoint as intensity drops. */
export function span(ctx: VariationContext, min: number, max: number): number {
  const midpoint = (min + max) / 2;
  const raw = ctx.random.range(min, max);
  return midpoint + (raw - midpoint) * ctx.intensity;
}

export function optional(ctx: VariationContext, probability: number): boolean {
  return ctx.random.chance(probability * ctx.intensity);
}

export function put(
  ctx: VariationContext,
  path: string,
  value: unknown,
  reason?: string,
): boolean {
  return ctx.writer.set(path, value, reason);
}

export function putNumber(
  ctx: VariationContext,
  path: string,
  min: number,
  max: number,
  digits = 3,
  reason?: string,
): number {
  const value = round(span(ctx, min, max), digits);
  put(ctx, path, value, reason);
  return value;
}

export function putInt(
  ctx: VariationContext,
  path: string,
  min: number,
  max: number,
  reason?: string,
): number {
  const value = Math.round(span(ctx, min, max));
  put(ctx, path, value, reason);
  return value;
}

export function putColor(
  ctx: VariationContext,
  name: string,
  value: string,
  path?: string,
): void {
  ctx.writer.color(name, value, path);
}

export function pick<T>(ctx: VariationContext, items: readonly T[]): T {
  return ctx.random.pick(items);
}

export function weighted<T>(ctx: VariationContext, items: readonly Weighted<T>[]): T {
  return ctx.random.weighted(items);
}

export function chance(ctx: VariationContext, probability: number): boolean {
  return ctx.random.chance(probability);
}

export function familiesOf(ctx: VariationContext): Set<string> {
  const value = ctx.resolved.flat["surface.material.families"];
  return new Set(Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
}
