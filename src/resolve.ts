import {
  LAYER_RANK,
  type AppliedConstraint,
  type Condition,
  type Constraint,
  type Diagnostic,
  type Envelope,
  type LatticeCell,
  type LatticeRequest,
  type ProvenanceEntry,
  type ResolvedCell,
  type ResolvedLattice,
  type ResolvedTask,
  type Selector,
  type SimilarityMatch,
  type SimilarityQuery,
} from "./types.js";
import {
  asArray,
  compareValues,
  deepEqual,
  deepMerge,
  hasOwn,
  isPlainObject,
  matchesGlob,
  uniquePush,
  unflatten,
} from "./util.js";

interface PathState {
  hasValue: boolean;
  value?: unknown;
  min?: number;
  max?: number;
  allowed?: unknown[];
  required: boolean;
  forbidden: boolean;
  recommended: boolean;
  regexes: string[];
  provenance: ProvenanceEntry[];
}

interface SelectedCell {
  cell: LatticeCell;
  specificity: number;
}

const INSTANCE_ID = "instance.overrides";

function newPathState(): PathState {
  return {
    hasValue: false,
    required: false,
    forbidden: false,
    recommended: false,
    regexes: [],
    provenance: [],
  };
}

function cloneValue<T>(value: T): T {
  if (value === undefined || value === null || typeof value !== "object") return value;
  return structuredClone(value);
}

function ensureState(state: Map<string, PathState>, path: string): PathState {
  let current = state.get(path);
  if (!current) {
    current = newPathState();
    state.set(path, current);
  }
  return current;
}

function flatValues(state: Map<string, PathState>): Record<string, unknown> {
  const flat: Record<string, unknown> = {};
  for (const [path, entry] of state) {
    if (entry.hasValue) flat[path] = entry.value;
  }
  return flat;
}

export function conditionMatches(
  flat: Record<string, unknown>,
  condition: Condition,
): boolean {
  const actual = flat[condition.path];
  switch (condition.op) {
    case "exists":
      return hasOwn(flat, condition.path) && actual !== undefined;
    case "eq":
      return deepEqual(actual, condition.value);
    case "neq":
      return !deepEqual(actual, condition.value);
    case "in": {
      const allowed = Array.isArray(condition.value) ? condition.value : [condition.value];
      if (Array.isArray(actual)) {
        return actual.some((item) => allowed.some((candidate) => deepEqual(item, candidate)));
      }
      return allowed.some((candidate) => deepEqual(actual, candidate));
    }
    case "notIn": {
      const denied = Array.isArray(condition.value) ? condition.value : [condition.value];
      if (Array.isArray(actual)) {
        return actual.every((item) => !denied.some((candidate) => deepEqual(item, candidate)));
      }
      return !denied.some((candidate) => deepEqual(actual, candidate));
    }
    case "includes":
      if (Array.isArray(actual)) {
        return actual.some((item) => deepEqual(item, condition.value));
      }
      return typeof actual === "string" && actual.includes(String(condition.value));
    case "truthy":
      return Boolean(actual);
    case "falsy":
      return !actual;
    case "gt": {
      const comparison = compareValues(actual, condition.value);
      return comparison !== undefined && comparison > 0;
    }
    case "gte": {
      const comparison = compareValues(actual, condition.value);
      return comparison !== undefined && comparison >= 0;
    }
    case "lt": {
      const comparison = compareValues(actual, condition.value);
      return comparison !== undefined && comparison < 0;
    }
    case "lte": {
      const comparison = compareValues(actual, condition.value);
      return comparison !== undefined && comparison <= 0;
    }
    default:
      return false;
  }
}

export function conditionsMatch(
  flat: Record<string, unknown>,
  conditions: Condition | readonly Condition[] | undefined,
): boolean {
  if (!conditions) return true;
  return asArray(conditions).every((condition) => conditionMatches(flat, condition));
}

export function selectorMatches(selector: Selector | undefined, request: LatticeRequest): boolean {
  if (!selector) return false;
  if (selector.all) return true;

  const tags = request.tags ?? [];

  if (selector.classes && !selector.classes.includes(request.class)) return false;

  if (selector.categories) {
    if (!request.category) return false;
    if (!selector.categories.some((pattern) => matchesGlob(pattern, request.category as string))) {
      return false;
    }
  }

  if (selector.tags && !selector.tags.every((tag) => tags.includes(tag))) return false;
  if (selector.anyTags && !selector.anyTags.some((tag) => tags.includes(tag))) return false;
  if (selector.excludeTags && selector.excludeTags.some((tag) => tags.includes(tag))) return false;

  if (
    selector.platforms &&
    (!request.platform || !selector.platforms.includes(request.platform))
  ) {
    return false;
  }
  if (selector.styles && (!request.style || !selector.styles.includes(request.style))) {
    return false;
  }
  if (selector.qualities && (!request.quality || !selector.qualities.includes(request.quality))) {
    return false;
  }

  return true;
}

export function selectorSpecificity(selector: Selector | undefined): number {
  if (!selector || selector.all) return 0;
  let score = 0;
  score += (selector.classes?.length ?? 0) * 4;
  for (const category of selector.categories ?? []) {
    score += category.includes("*") ? 2 : 4;
  }
  score += Math.min(selector.tags?.length ?? 0, 4);
  if (selector.anyTags?.length) score += 1;
  if (selector.platforms?.length) score += 2;
  if (selector.styles?.length) score += 2;
  if (selector.qualities?.length) score += 2;
  return score;
}

function record(
  entry: PathState,
  cell: LatticeCell,
  constraint: Constraint,
  previousValue?: unknown,
): void {
  entry.provenance.push({
    cellId: cell.id,
    layer: cell.layer,
    priority: cell.priority ?? 0,
    op: constraint.op,
    value: cloneValue(constraint.value),
    reason: constraint.reason,
    previousValue: cloneValue(previousValue),
  });
}

function setLiteral(
  entry: PathState,
  cell: LatticeCell,
  constraint: Constraint,
  diagnostics: Diagnostic[],
): void {
  const previousValue = entry.hasValue ? entry.value : undefined;
  if (entry.hasValue && !deepEqual(entry.value, constraint.value)) {
    const previous = entry.provenance[entry.provenance.length - 1];
    if (
      previous &&
      previous.cellId !== cell.id &&
      LAYER_RANK[previous.layer] === LAYER_RANK[cell.layer] &&
      previous.priority === (cell.priority ?? 0)
    ) {
      diagnostics.push({
        code: "constraint.ambiguous_override",
        severity: "warning",
        message: `${cell.id} overwrites ${previous.cellId} at "${constraint.path}" inside the same stratum. Use min/max/oneOf or priority to make the intent explicit.`,
        path: constraint.path,
        cellIds: [previous.cellId, cell.id],
      });
    }
  }
  entry.value = cloneValue(constraint.value);
  entry.hasValue = true;
  record(entry, cell, constraint, previousValue);
}

function applyConstraint(
  state: Map<string, PathState>,
  cell: LatticeCell,
  constraint: Constraint,
  request: LatticeRequest,
  diagnostics: Diagnostic[],
  applied: AppliedConstraint[],
  recommendations: string[],
): void {
  if (!constraint.path || typeof constraint.path !== "string") {
    diagnostics.push({
      code: "constraint.invalid_path",
      severity: "error",
      message: `${cell.id} has a constraint without a path.`,
      cellIds: [cell.id],
    });
    return;
  }

  const entry = ensureState(state, constraint.path);
  applied.push({ cellId: cell.id, constraint });

  switch (constraint.op) {
    case "set":
      setLiteral(entry, cell, constraint, diagnostics);
      return;

    case "default":
      if (!entry.hasValue && !entry.forbidden) {
        entry.value = cloneValue(constraint.value);
        entry.hasValue = true;
        record(entry, cell, constraint);
      }
      return;

    case "recommended":
      entry.recommended = true;
      recommendations.push(
        `${constraint.path}${constraint.reason ? `: ${constraint.reason}` : ""}`,
      );
      if (
        constraint.value !== undefined &&
        (request.includeRecommended ?? true) &&
        !entry.hasValue &&
        !entry.forbidden
      ) {
        entry.value = cloneValue(constraint.value);
        entry.hasValue = true;
        record(entry, cell, constraint);
      }
      return;

    case "min": {
      if (typeof constraint.value !== "number") {
        diagnostics.push({
          code: "constraint.invalid_number",
          severity: "error",
          message: `min on "${constraint.path}" needs a numeric value (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      entry.min =
        entry.min === undefined ? constraint.value : Math.max(entry.min, constraint.value);
      record(entry, cell, constraint);
      return;
    }

    case "max": {
      if (typeof constraint.value !== "number") {
        diagnostics.push({
          code: "constraint.invalid_number",
          severity: "error",
          message: `max on "${constraint.path}" needs a numeric value (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      entry.max =
        entry.max === undefined ? constraint.value : Math.min(entry.max, constraint.value);
      record(entry, cell, constraint);
      return;
    }

    case "oneOf": {
      if (!Array.isArray(constraint.value)) {
        diagnostics.push({
          code: "constraint.invalid_enum",
          severity: "error",
          message: `oneOf on "${constraint.path}" needs an array (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      const values = constraint.value as unknown[];
      if (!entry.allowed) {
        entry.allowed = values.map((value) => cloneValue(value));
      } else {
        entry.allowed = entry.allowed.filter((current) =>
          values.some((candidate) => deepEqual(current, candidate)),
        );
        if (entry.allowed.length === 0) {
          diagnostics.push({
            code: "constraint.empty_enum",
            severity: "error",
            message: `oneOf constraints on "${constraint.path}" have no value left in common.`,
            path: constraint.path,
            cellIds: [cell.id],
          });
        }
      }
      record(entry, cell, constraint);
      return;
    }

    case "range": {
      let min: number | undefined;
      let max: number | undefined;
      if (Array.isArray(constraint.value) && constraint.value.length === 2) {
        if (typeof constraint.value[0] === "number") min = constraint.value[0];
        if (typeof constraint.value[1] === "number") max = constraint.value[1];
      } else if (isPlainObject(constraint.value)) {
        if (typeof constraint.value.min === "number") min = constraint.value.min;
        if (typeof constraint.value.max === "number") max = constraint.value.max;
      }
      if (min === undefined && max === undefined) {
        diagnostics.push({
          code: "constraint.invalid_range",
          severity: "error",
          message: `range on "${constraint.path}" needs [min, max] or { min, max } (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      if (min !== undefined) entry.min = entry.min === undefined ? min : Math.max(entry.min, min);
      if (max !== undefined) entry.max = entry.max === undefined ? max : Math.min(entry.max, max);
      if (
        entry.min !== undefined &&
        entry.max !== undefined &&
        entry.min > entry.max
      ) {
        diagnostics.push({
          code: "constraint.empty_range",
          severity: "error",
          message: `Range constraints on "${constraint.path}" are empty (${entry.min} > ${entry.max}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
      }
      record(entry, cell, constraint);
      return;
    }

    case "required":
      entry.required = true;
      if (entry.forbidden) {
        diagnostics.push({
          code: "constraint.required_and_forbidden",
          severity: "error",
          message: `"${constraint.path}" is marked both required and forbidden (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
      }
      record(entry, cell, constraint);
      return;

    case "forbidden":
      entry.forbidden = true;
      if (entry.required) {
        diagnostics.push({
          code: "constraint.required_and_forbidden",
          severity: "error",
          message: `"${constraint.path}" is marked both required and forbidden (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
      }
      record(entry, cell, constraint);
      return;

    case "append": {
      const additions = Array.isArray(constraint.value) ? constraint.value : [constraint.value];
      if (!entry.hasValue) {
        entry.value = [];
        entry.hasValue = true;
      }
      if (!Array.isArray(entry.value)) {
        diagnostics.push({
          code: "constraint.append_to_non_array",
          severity: "error",
          message: `Cannot append to non-array "${constraint.path}" (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      const array = entry.value as unknown[];
      const previousValue = [...array];
      let changed = false;
      for (const addition of additions) {
        if (uniquePush(array, cloneValue(addition))) changed = true;
      }
      if (changed) record(entry, cell, constraint, previousValue);
      return;
    }

    case "merge": {
      if (!isPlainObject(constraint.value)) {
        diagnostics.push({
          code: "constraint.merge_non_object",
          severity: "error",
          message: `merge on "${constraint.path}" needs an object (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      if (!entry.hasValue) {
        entry.value = {};
        entry.hasValue = true;
      }
      if (!isPlainObject(entry.value)) {
        diagnostics.push({
          code: "constraint.merge_into_non_object",
          severity: "error",
          message: `Cannot merge into non-object "${constraint.path}" (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      const previousValue = cloneValue(entry.value);
      entry.value = deepMerge(entry.value, constraint.value);
      record(entry, cell, constraint, previousValue);
      return;
    }

    case "regex": {
      if (typeof constraint.value !== "string") {
        diagnostics.push({
          code: "constraint.invalid_regex",
          severity: "error",
          message: `regex on "${constraint.path}" needs a string pattern (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      try {
        new RegExp(constraint.value);
      } catch {
        diagnostics.push({
          code: "constraint.invalid_regex",
          severity: "error",
          message: `Invalid regular expression on "${constraint.path}" (from ${cell.id}).`,
          path: constraint.path,
          cellIds: [cell.id],
        });
        return;
      }
      entry.regexes.push(constraint.value);
      record(entry, cell, constraint);
      return;
    }

    default:
      diagnostics.push({
        code: "constraint.unknown_op",
        severity: "error",
        message: `Unknown constraint op "${String(constraint.op)}" on "${constraint.path}".`,
        path: constraint.path,
        cellIds: [cell.id],
      });
  }
}

function finalizeState(
  state: Map<string, PathState>,
  request: LatticeRequest,
): {
  flat: Record<string, unknown>;
  envelopes: Record<string, Envelope>;
  provenance: Record<string, readonly ProvenanceEntry[]>;
  diagnostics: Diagnostic[];
} {
  const flat: Record<string, unknown> = {};
  const envelopes: Record<string, Envelope> = {};
  const provenance: Record<string, readonly ProvenanceEntry[]> = {};
  const diagnostics: Diagnostic[] = [];

  for (const path of [...state.keys()].sort()) {
    const entry = state.get(path) as PathState;
    provenance[path] = entry.provenance;

    if (entry.forbidden) {
      if (entry.hasValue) {
        diagnostics.push({
          code: "constraint.forbidden_value",
          severity: "error",
          message: `"${path}" is forbidden but a value was supplied.`,
          path,
          cellIds: entry.provenance.map((item) => item.cellId),
        });
      }
      if (entry.required) {
        diagnostics.push({
          code: "constraint.required_and_forbidden",
          severity: "error",
          message: `"${path}" is required and forbidden at the same time.`,
          path,
          cellIds: entry.provenance.map((item) => item.cellId),
        });
      }
      continue;
    }

    if (entry.required && !entry.hasValue) {
      diagnostics.push({
        code: "constraint.missing_required",
        severity: request.strict ? "error" : "warning",
        message: `"${path}" is required but has no value.`,
        path,
        cellIds: entry.provenance.map((item) => item.cellId),
      });
    }

    if (entry.min !== undefined && entry.max !== undefined && entry.min > entry.max) {
      diagnostics.push({
        code: "constraint.empty_range",
        severity: "error",
        message: `"${path}" has incompatible bounds: min ${entry.min} is greater than max ${entry.max}.`,
        path,
      });
    }

    if (entry.hasValue) {
      if (entry.min !== undefined) {
        if (typeof entry.value !== "number" || entry.value < entry.min) {
          diagnostics.push({
            code: "constraint.below_min",
            severity: "error",
            message: `"${path}" must be >= ${entry.min}, received ${JSON.stringify(entry.value)}.`,
            path,
          });
        }
      }
      if (entry.max !== undefined) {
        if (typeof entry.value !== "number" || entry.value > entry.max) {
          diagnostics.push({
            code: "constraint.above_max",
            severity: "error",
            message: `"${path}" must be <= ${entry.max}, received ${JSON.stringify(entry.value)}.`,
            path,
          });
        }
      }
      if (entry.allowed) {
        if (!entry.allowed.some((candidate) => deepEqual(candidate, entry.value))) {
          diagnostics.push({
            code: "constraint.not_in_enum",
            severity: "error",
            message: `"${path}" is ${JSON.stringify(entry.value)} but must be one of ${entry.allowed
              .map((candidate) => JSON.stringify(candidate))
              .join(", ")}.`,
            path,
          });
        }
      }
      for (const pattern of entry.regexes) {
        if (typeof entry.value !== "string" || !new RegExp(pattern).test(entry.value)) {
          diagnostics.push({
            code: "constraint.regex_mismatch",
            severity: "error",
            message: `"${path}" does not match /${pattern}/.`,
            path,
          });
        }
      }
      flat[path] = entry.value;
    } else if (
      entry.min !== undefined ||
      entry.max !== undefined ||
      entry.allowed !== undefined ||
      entry.regexes.length > 0 ||
      entry.required ||
      entry.recommended
    ) {
      envelopes[path] = {
        min: entry.min,
        max: entry.max,
        allowed: entry.allowed,
        patterns: entry.regexes.length ? entry.regexes : undefined,
        required: entry.required || undefined,
        recommended: entry.recommended || undefined,
      };
    }
  }

  return { flat, envelopes, provenance, diagnostics };
}

function resolveTasks(
  cells: readonly LatticeCell[],
  flat: Record<string, unknown>,
  diagnostics: Diagnostic[],
): { tasks: ResolvedTask[]; order: string[] } {
  const taskMap = new Map<string, ResolvedTask>();
  for (const cell of cells) {
    for (const task of cell.tasks ?? []) {
      if (!conditionsMatch(flat, task.when)) continue;
      taskMap.set(task.id, { ...task, cellId: cell.id });
    }
  }

  const ids = [...taskMap.keys()];
  const indegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const id of ids) {
    indegree.set(id, 0);
    dependents.set(id, []);
  }

  for (const task of taskMap.values()) {
    for (const dependency of task.dependsOn ?? []) {
      if (!taskMap.has(dependency)) {
        diagnostics.push({
          code: "task.missing_dependency",
          severity: "warning",
          message: `Task "${task.id}" depends on missing task "${dependency}".`,
          cellIds: [task.cellId],
        });
        continue;
      }
      indegree.set(task.id, (indegree.get(task.id) ?? 0) + 1);
      dependents.get(dependency)?.push(task.id);
    }
  }

  const queue = ids.filter((id) => (indegree.get(id) ?? 0) === 0).sort();
  const order: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    order.push(id);
    for (const dependent of dependents.get(id) ?? []) {
      const next = (indegree.get(dependent) ?? 0) - 1;
      indegree.set(dependent, next);
      if (next === 0) queue.push(dependent);
    }
    queue.sort();
  }

  if (order.length !== ids.length) {
    const remaining = ids.filter((id) => !order.includes(id));
    diagnostics.push({
      code: "task.cycle",
      severity: "error",
      message: `Task dependency cycle between: ${remaining.join(", ")}.`,
      cellIds: [...new Set(remaining.map((id) => taskMap.get(id)?.cellId ?? "unknown"))],
    });
    order.push(...remaining.sort());
  }

  return {
    tasks: order.map((id) => taskMap.get(id) as ResolvedTask),
    order,
  };
}

function applyCrossRules(
  cells: readonly LatticeCell[],
  flat: Record<string, unknown>,
  diagnostics: Diagnostic[],
): void {
  for (const cell of cells) {
    for (const rule of cell.crossRules ?? []) {
      if (!conditionsMatch(flat, rule.when)) continue;
      const missing = (rule.require ?? []).filter(
        (path) => !hasOwn(flat, path) || flat[path] === undefined,
      );
      const present = (rule.forbid ?? []).filter(
        (path) => hasOwn(flat, path) && flat[path] !== undefined,
      );
      if (missing.length === 0 && present.length === 0) continue;
      const details: string[] = [];
      if (missing.length) details.push(`missing ${missing.join(", ")}`);
      if (present.length) details.push(`unexpected ${present.join(", ")}`);
      diagnostics.push({
        code: `cross_rule.${rule.id}`,
        severity: rule.severity ?? "error",
        message: `${rule.message} (${details.join("; ")})`,
        cellIds: [cell.id],
      });
    }
  }
}

function collectSelectedCells(
  cells: readonly LatticeCell[],
  request: LatticeRequest,
  diagnostics: Diagnostic[],
): SelectedCell[] {
  const byId = new Map(cells.map((cell) => [cell.id, cell]));
  const selected = new Map<string, SelectedCell>();

  const add = (cell: LatticeCell, reason: string, ignoreExclude = false): void => {
    if (selected.has(cell.id)) return;
    if (!ignoreExclude && request.exclude?.includes(cell.id)) {
      diagnostics.push({
        code: "cell.excluded",
        severity: "info",
        message: `Cell "${cell.id}" was excluded (${reason}).`,
        cellIds: [cell.id],
      });
      return;
    }
    selected.set(cell.id, {
      cell,
      specificity: selectorSpecificity(cell.selector),
    });
  };

  for (const id of [...(request.include ?? []), ...(request.preset ? [request.preset] : [])]) {
    const cell = byId.get(id);
    if (!cell) {
      diagnostics.push({
        code: "cell.missing",
        severity: "error",
        message: `Requested cell "${id}" does not exist.`,
        cellIds: [id],
      });
      continue;
    }
    add(cell, "explicitly requested");
  }

  for (const cell of cells) {
    if (selectorMatches(cell.selector, request)) {
      add(cell, "selector matched");
    }
  }

  const queue = [...selected.keys()];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    const cell = byId.get(id);
    if (!cell) continue;
    for (const parentId of cell.extends ?? []) {
      const parent = byId.get(parentId);
      if (!parent) {
        diagnostics.push({
          code: "cell.missing_parent",
          severity: "error",
          message: `Cell "${cell.id}" extends missing cell "${parentId}".`,
          cellIds: [cell.id, parentId],
        });
        continue;
      }
      if (!selected.has(parent.id)) {
        add(parent, `parent of ${cell.id}`, true);
        queue.push(parent.id);
      }
    }
  }

  return [...selected.values()].sort((a, b) => {
    const layer = LAYER_RANK[a.cell.layer] - LAYER_RANK[b.cell.layer];
    if (layer !== 0) return layer;
    const priority = (a.cell.priority ?? 0) - (b.cell.priority ?? 0);
    if (priority !== 0) return priority;
    const specificity = a.specificity - b.specificity;
    if (specificity !== 0) return specificity;
    return a.cell.id.localeCompare(b.cell.id);
  });
}

export function resolveLattice(
  cells: readonly LatticeCell[],
  request: LatticeRequest,
): ResolvedLattice {
  const diagnostics: Diagnostic[] = [];
  const selected = collectSelectedCells(cells, request, diagnostics);

  if (request.overrides?.length) {
    selected.push({
      cell: {
        id: INSTANCE_ID,
        layer: "instance",
        name: "Instance overrides",
        summary: "Literal values supplied with the request.",
        constraints: request.overrides,
      },
      specificity: 0,
    });
  }

  const state = new Map<string, PathState>();
  const applied: AppliedConstraint[] = [];
  const recommendations: string[] = [];

  const seed = (path: string, value: unknown): void => {
    if (value === undefined) return;
    const entry = ensureState(state, path);
    entry.hasValue = true;
    entry.value = cloneValue(value);
    entry.provenance.push({
      cellId: "request",
      layer: "instance",
      priority: -1000,
      op: "set",
      value: cloneValue(value),
      reason: "request seed",
    });
  };

  seed("meta.assetClass", request.class);
  seed("meta.category", request.category);
  seed("meta.style", request.style);
  seed("meta.platform", request.platform);
  seed("meta.quality", request.quality);
  seed("meta.preset", request.preset);
  seed("meta.tags", request.tags?.length ? request.tags : undefined);

  for (const { cell } of selected) {
    for (const constraint of cell.constraints ?? []) {
      const flat = flatValues(state);
      if (!conditionsMatch(flat, constraint.when)) continue;
      applyConstraint(state, cell, constraint, request, diagnostics, applied, recommendations);
    }
  }

  const finalized = finalizeState(state, request);
  diagnostics.push(...finalized.diagnostics);

  const { tasks, order } = resolveTasks(
    selected.map((item) => item.cell),
    finalized.flat,
    diagnostics,
  );
  applyCrossRules(
    selected.map((item) => item.cell),
    finalized.flat,
    diagnostics,
  );

  const budgets: Record<string, number> = {};
  for (const [path, value] of Object.entries(finalized.flat)) {
    if (/(^|\.)budget\./.test(path) && typeof value === "number") {
      budgets[path] = value;
    }
  }
  for (const [path, envelope] of Object.entries(finalized.envelopes)) {
    if (/(^|\.)budget\./.test(path) && envelope.max !== undefined) {
      budgets[path] = envelope.max;
    }
  }

  const resolvedCells: ResolvedCell[] = selected.map((item) => ({
    id: item.cell.id,
    layer: item.cell.layer,
    priority: item.cell.priority ?? 0,
    specificity: item.specificity,
  }));

  return {
    request,
    spec: unflatten(finalized.flat),
    flat: finalized.flat,
    envelopes: finalized.envelopes,
    provenance: finalized.provenance,
    cells: resolvedCells,
    constraints: applied,
    tasks,
    taskOrder: order,
    budgets,
    recommendations: [...new Set(recommendations)].sort(),
    diagnostics,
  };
}

export function findSimilarCells(
  cells: readonly LatticeCell[],
  query: SimilarityQuery,
): SimilarityMatch[] {
  const queryTags = query.tags ?? [];
  const queryFacets = query.facets ?? [];
  const matches: SimilarityMatch[] = [];

  for (const cell of cells) {
    let score = 0;
    const reasons: string[] = [];

    const cellClasses = cell.selector?.classes ?? [];
    if (query.class && cellClasses.includes(query.class)) {
      score += 0.35;
      reasons.push(`class:${query.class}`);
    }

    if (query.category && cell.selector?.categories) {
      const exact = cell.selector.categories.some((pattern) => pattern === query.category);
      const glob = cell.selector.categories.some((pattern) =>
        matchesGlob(pattern, query.category as string),
      );
      if (exact) {
        score += 0.2;
        reasons.push(`category:${query.category}`);
      } else if (glob) {
        score += 0.1;
        reasons.push(`category-family:${query.category}`);
      }
    }

    if (queryTags.length > 0) {
      const cellTags = cell.tags ?? [];
      const union = new Set([...queryTags, ...cellTags]);
      const intersection = queryTags.filter((tag) => cellTags.includes(tag));
      if (union.size > 0) {
        score += (intersection.length / union.size) * 0.25;
        if (intersection.length) reasons.push(`tags:${intersection.join(",")}`);
      }
    }

    if (queryFacets.length > 0) {
      const cellFacets = cell.facets ?? [];
      const overlap = queryFacets.filter((facet) => cellFacets.includes(facet));
      if (overlap.length) {
        score += (overlap.length / queryFacets.length) * 0.1;
        reasons.push(`facets:${overlap.join(",")}`);
      }
    }

    const layerBonus: Record<string, number> = {
      preset: 0.05,
      archetype: 0.04,
      domain: 0.03,
      profile: 0.02,
      facet: 0.01,
    };
    score += layerBonus[cell.layer] ?? 0;

    if (score > 0) {
      matches.push({
        cellId: cell.id,
        name: cell.name,
        layer: cell.layer,
        score: Number(score.toFixed(4)),
        reasons,
      });
    }
  }

  return matches
    .sort((a, b) => b.score - a.score || a.cellId.localeCompare(b.cellId))
    .slice(0, query.limit ?? 10);
}
