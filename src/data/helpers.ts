import type { Condition, ConditionOp, Constraint, ConstraintOp } from "../types.js";

export function c(
  path: string,
  op: ConstraintOp,
  value?: unknown,
  extra: Omit<Constraint, "path" | "op" | "value"> = {},
): Constraint {
  const constraint: Constraint = { path, op, ...extra };
  if (value !== undefined) constraint.value = value;
  return constraint;
}

export const set = (path: string, value: unknown, reason?: string): Constraint =>
  c(path, "set", value, reason ? { reason } : {});

export const def = (path: string, value: unknown, reason?: string): Constraint =>
  c(path, "default", value, reason ? { reason } : {});

export const min = (path: string, value: number, reason?: string): Constraint =>
  c(path, "min", value, reason ? { reason } : {});

export const max = (path: string, value: number, reason?: string): Constraint =>
  c(path, "max", value, reason ? { reason } : {});

export const range = (
  path: string,
  lower: number,
  upper: number,
  reason?: string,
): Constraint => c(path, "range", [lower, upper], reason ? { reason } : {});

export const oneOf = (path: string, values: readonly unknown[], reason?: string): Constraint =>
  c(path, "oneOf", [...values], reason ? { reason } : {});

export const req = (path: string, reason?: string): Constraint =>
  c(path, "required", undefined, reason ? { reason } : {});

export const forbid = (path: string, reason?: string): Constraint =>
  c(path, "forbidden", undefined, reason ? { reason } : {});

export const append = (path: string, value: unknown, reason?: string): Constraint =>
  c(path, "append", value, reason ? { reason } : {});

export const merge = (path: string, value: Record<string, unknown>): Constraint =>
  c(path, "merge", value);

export const rec = (path: string, value: unknown, reason?: string): Constraint =>
  c(path, "recommended", value, reason ? { reason } : {});

/** Recommend that a path be filled, without inventing a placeholder value. */
export const recommend = (path: string, reason?: string): Constraint =>
  c(path, "recommended", undefined, reason ? { reason } : {});

export const regex = (path: string, pattern: string, reason?: string): Constraint =>
  c(path, "regex", pattern, reason ? { reason } : {});

export function cond(path: string, op: ConditionOp, value?: unknown): Condition {
  return value === undefined ? { path, op } : { path, op, value };
}
