import { QUALITY_LABELS, TASK_LABELS } from "./labels";
import { monthlyCost, type PricingFlags } from "./pricing";
import type {
  Assumptions,
  LineResult,
  ModelPrice,
  QualityRequirement,
  ReportResult,
  Tier,
  TierTable,
  WorkloadLine,
} from "./types";

export const ENGINE_VERSION = "0.1.0";

/** The brief: assume Meterline's committed capacity is a flat 20% off. */
export const METERLINE_DISCOUNT = 0.2;

/** Which tiers satisfy each quality requirement. */
const ALLOWED_TIERS: Record<QualityRequirement, readonly Tier[]> = {
  frontier: [1],
  good_enough: [1, 2],
  cheapest: [1, 2, 3],
};

/** Traffic split across models: routing sends part of it to a second model. */
type Allocation = ReadonlyArray<{ model: ModelPrice; share: number }>;

/** Smallest item by key; ties keep the earlier item, so results are deterministic. */
function minBy<T>(items: readonly T[], key: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestKey = Infinity;
  for (const item of items) {
    const k = key(item);
    if (k < bestKey) {
      best = item;
      bestKey = k;
    }
  }
  return best;
}

/**
 * Analyse one workload line. Levers are applied IN ORDER, and each lever's
 * saving is "cost before this step − cost after it":
 *
 *   0. Baseline: current model, with only the discounts the user already uses.
 *   1. Model change: downgrade OR routing, whichever is cheaper. They are
 *      alternatives for the same traffic, so they are never both counted.
 *   2. Caching, priced on the model(s) chosen in step 1.
 *   3. Batch, on top of step 2.
 *
 * Model change goes first because it changes the price of every token; caching
 * and batch savings are only real on the model the user will actually run.
 * Because each step starts from the previous step's cost, the savings add up
 * exactly to baseline − optimized: nothing is counted twice.
 *
 * Choosing in step 1: options are compared on their cost AFTER steps 2–3,
 * because that's what the user would pay. A model that is cheaper at list
 * price can end up dearer than one with better cache or batch discounts.
 * An option is only considered if it doesn't raise the list-price cost, so
 * the model-change saving is never negative.
 */
export function analyzeLine(
  line: WorkloadLine,
  catalog: readonly ModelPrice[],
  tiers: TierTable,
  assumptions: Assumptions,
): LineResult {
  const current = catalog.find((m) => m.id === line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);

  const cost = (alloc: Allocation, flags: PricingFlags) =>
    alloc.reduce(
      (sum, { model, share }) => sum + share * monthlyCost(model, line, flags, assumptions.cacheHitRate),
      0,
    );

  // Step 0: baseline.
  const baseFlags: PricingFlags = { cache: line.alreadyCaching, batch: line.alreadyBatching };
  const stay: Allocation = [{ model: current, share: 1 }];
  const baseline = cost(stay, baseFlags);

  // Step 1: model change, compared with the same discounts as the baseline,
  // so this step measures the effect of the model alone.
  const taskTiers = tiers[line.taskType];
  const allowed = ALLOWED_TIERS[line.quality];
  const eligible = catalog.filter((m) => {
    const tier = taskTiers[m.id];
    return tier !== undefined && allowed.includes(tier);
  });
  const single = (m: ModelPrice): Allocation => [{ model: m, share: 1 }];
  /** What the user would pay on this allocation once caching and batch are applied too. */
  const finalCost = (alloc: Allocation) => applyPricingLevers(alloc, baseFlags, cost).afterBatch;
  /** A model change may not raise the list-price cost (keeps every lever saving >= 0). */
  const noDearer = (alloc: Allocation) => cost(alloc, baseFlags) <= baseline;
  const candidates = eligible.filter((m) => noDearer(single(m)));

  const downgradeModel = minBy(candidates, (m) => finalCost(single(m)));
  // Routing: "easy" requests go to the cheapest model rated for this task at
  // ANY tier, because easy requests don't need the user's quality bar.
  // The rest stays on the current model.
  const routeTarget = minBy(
    catalog.filter((m) => taskTiers[m.id] !== undefined),
    (m) => finalCost(single(m)),
  );
  const r = assumptions.routingEasyShare;

  const options: Array<{ kind: LineResult["savings"]["modelChangeKind"]; alloc: Allocation; target: ModelPrice }> = [
    { kind: "none", alloc: stay, target: current },
  ];
  if (downgradeModel && downgradeModel.id !== current.id) {
    options.push({ kind: "downgrade", alloc: single(downgradeModel), target: downgradeModel });
  }
  if (routeTarget && routeTarget.id !== current.id && r > 0) {
    const alloc: Allocation = [{ model: current, share: 1 - r }, { model: routeTarget, share: r }];
    if (noDearer(alloc)) options.push({ kind: "routing", alloc, target: routeTarget });
  }
  // "none" is first, so a change is only chosen if it is strictly cheaper.
  const chosen = minBy(options, (o) => finalCost(o.alloc))!;
  const afterModel = cost(chosen.alloc, baseFlags);

  // Steps 2 and 3: caching, then batch, on the chosen allocation.
  const { afterCache, afterBatch } = applyPricingLevers(chosen.alloc, baseFlags, cost);

  // Top three of the same candidates, each with caching and batch applied, for
  // the comparison table. Same list and same cost as the choice above, so the
  // table's cheapest row and the recommendation always agree.
  const alternatives = candidates
    .map((m) => ({
      modelId: m.id,
      tier: taskTiers[m.id]!,
      monthly: finalCost(single(m)),
    }))
    .sort((a, b) => a.monthly - b.monthly)
    .slice(0, 3);

  const savings = {
    modelChange: baseline - afterModel,
    modelChangeKind: chosen.kind,
    caching: afterModel - afterCache,
    batch: afterCache - afterBatch,
  };

  return {
    lineId: line.id,
    currentModelId: current.id,
    recommendedModelId: chosen.target.id,
    currentMonthly: baseline,
    optimizedMonthly: afterBatch,
    savings,
    reason: explain(line, current, chosen.kind, chosen.target, taskTiers[chosen.target.id], r, savings),
    alternatives,
  };
}

/**
 * Apply caching, then batch. A lever is kept only if it lowers the cost:
 * with a cache-write premium and a low hit rate, caching can cost MORE, and
 * then the right advice is "don't cache", not a negative saving.
 */
function applyPricingLevers(
  alloc: Allocation,
  baseFlags: PricingFlags,
  cost: (alloc: Allocation, flags: PricingFlags) => number,
): { afterCache: number; afterBatch: number } {
  let flags = baseFlags;
  const start = cost(alloc, flags);

  const withCache = cost(alloc, { ...flags, cache: true });
  const afterCache = Math.min(start, withCache);
  if (withCache < start) flags = { ...flags, cache: true };

  const withBatch = cost(alloc, { ...flags, batch: true });
  const afterBatch = Math.min(afterCache, withBatch);

  return { afterCache, afterBatch };
}

/** One-sentence reason for the recommendation, built from fixed templates. */
function explain(
  line: WorkloadLine,
  current: ModelPrice,
  kind: LineResult["savings"]["modelChangeKind"],
  target: ModelPrice,
  targetTier: Tier | undefined,
  routingShare: number,
  savings: LineResult["savings"],
): string {
  const task = TASK_LABELS[line.taskType];
  const quality = QUALITY_LABELS[line.quality];

  if (kind === "downgrade") {
    return `${target.displayName} is rated tier ${targetTier} for ${task}, which meets "${quality}", and costs less at your volume.`;
  }
  if (kind === "routing") {
    const pct = Math.round(routingShare * 100);
    return `Send the ${pct}% of requests assumed to be easy to ${target.displayName} and keep the rest on ${current.displayName}, so hard requests still meet "${quality}".`;
  }
  if (savings.caching > 0 || savings.batch > 0) {
    return `${current.displayName} is already the cheapest option that meets "${quality}" for ${task}; the savings come from pricing levers you aren't using yet.`;
  }
  return `${current.displayName} is already the cheapest option that meets "${quality}" for ${task}, and there are no pricing levers left to use.`;
}

/** Analyse every line and add up the totals. */
export function analyzeWorkload(
  lines: readonly WorkloadLine[],
  catalog: readonly ModelPrice[],
  tiers: TierTable,
  assumptions: Assumptions,
): ReportResult {
  const results = lines.map((l) => analyzeLine(l, catalog, tiers, assumptions));
  const currentMonthly = results.reduce((s, r) => s + r.currentMonthly, 0);
  const optimizedMonthly = results.reduce((s, r) => s + r.optimizedMonthly, 0);
  return {
    lines: results,
    currentMonthly,
    optimizedMonthly,
    annualSavings: (currentMonthly - optimizedMonthly) * 12,
    // Shown separately, on top of the self-serve savings, so those aren't inflated.
    meterlineExtraMonthly: optimizedMonthly * METERLINE_DISCOUNT,
  };
}
