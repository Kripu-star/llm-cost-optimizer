import type { ReactNode } from "react";
import { METERLINE_DISCOUNT } from "@/lib/engine/analyze";
import { QUALITY_LABELS, TASK_LABELS } from "@/lib/engine/labels";
import type { Assumptions, LineResult, ReportResult, Tier, WorkloadLine } from "@/lib/engine/types";
import { formatCount, formatPercent, formatUsd } from "@/lib/report/format";
import {
  HONEST_THRESHOLD_USD,
  METERLINE_THRESHOLD_USD,
  leverTotals,
  monthlySavings,
  savingsBand,
  type LeverTotals,
} from "@/lib/report/summary";

/**
 * The results page body. No hooks and no browser APIs, so the same component
 * renders live in the form (client) and on the shared /r/<slug> page (server).
 */
export interface ResultsProps {
  result: ReportResult;
  workload: readonly WorkloadLine[];
  /** Model id -> display name. */
  modelNames: Readonly<Record<string, string>>;
  assumptions: Assumptions;
  /** Optional call-to-action under the band message (lead form, price-drop signup). */
  bandAction?: ReactNode;
}

export function Results({ result, workload, modelNames, assumptions, bandAction }: ResultsProps) {
  const name = (id: string) => modelNames[id] ?? id;
  return (
    <div className="flex flex-col gap-8">
      <Headline result={result} />
      <BandMessage result={result} action={bandAction} />
      <LeverChart totals={leverTotals(result)} total={monthlySavings(result)} />
      <section aria-labelledby="per-line-heading" className="flex flex-col gap-4">
        <h3 id="per-line-heading" className="text-lg font-semibold">Workload by workload</h3>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          Treat a model switch as worth testing, not a promise: run a sample of your own prompts on it first. These
          numbers don&rsquo;t include retries or any drop in answer quality.
        </p>
        {result.lines.map((r, i) => {
          const line = workload.find((l) => l.id === r.lineId);
          return line ? (
            <LineCard key={r.lineId} index={i} line={line} r={r} name={name} routingShare={assumptions.routingEasyShare} />
          ) : null;
        })}
      </section>
      <Method assumptions={assumptions} />
    </div>
  );
}

// ---------- Headline ----------

function Headline({ result }: { result: ReportResult }) {
  const saved = monthlySavings(result);
  const pct = result.currentMonthly > 0 ? saved / result.currentMonthly : 0;
  return (
    <section aria-label="Summary" className="grid gap-4 sm:grid-cols-3">
      <Stat label="You spend today" value={formatUsd(result.currentMonthly)} unit="/ month" />
      <Stat label="Optimised spend" value={formatUsd(result.optimizedMonthly)} unit="/ month" />
      <Stat
        label="You could save"
        value={formatUsd(result.annualSavings)}
        unit="/ year"
        note={saved > 0.005 ? `${formatUsd(saved)} a month, ${formatPercent(pct)} less` : "No saving found"}
        highlight
      />
    </section>
  );
}

function Stat(props: { label: string; value: string; unit: string; note?: string; highlight?: boolean }) {
  return (
    <div
      className={`flex flex-col gap-1 rounded-xl border p-5 ${
        props.highlight
          ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-50"
          : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <p className="text-sm font-medium">{props.label}</p>
      <p className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
        {props.value}
        <span className="ml-1 text-base font-normal">{props.unit}</span>
      </p>
      {props.note && <p className="text-sm">{props.note}</p>}
    </div>
  );
}

// ---------- Band message: Meterline for big savings, honesty for small ones ----------

function BandMessage({ result, action }: { result: ReportResult; action?: ReactNode }) {
  const band = savingsBand(result);
  const extra = formatUsd(result.meterlineExtraMonthly);
  const discount = formatPercent(METERLINE_DISCOUNT);

  if (band === "large") {
    return (
      <section aria-labelledby="band-heading" className="flex flex-col gap-3 rounded-xl bg-zinc-900 p-6 text-white dark:bg-zinc-100 dark:text-zinc-900">
        <h3 id="band-heading" className="text-xl font-semibold">
          You could save over {formatUsd(METERLINE_THRESHOLD_USD)} a month. Meterline can help you keep more of it.
        </h3>
        <p>
          Running your optimised workload on Meterline&rsquo;s committed capacity would save about{" "}
          <strong>{extra} more each month</strong>, on top of the savings above. That assumes a flat {discount} off
          list price; your real rate depends on volume. Meterline&rsquo;s gateway can also do the routing for you.
        </p>
        {action}
      </section>
    );
  }

  if (band === "small") {
    return (
      <section aria-labelledby="band-heading" className="flex flex-col gap-3 rounded-xl border border-zinc-300 p-6 dark:border-zinc-700">
        <h3 id="band-heading" className="text-xl font-semibold">Your setup is already efficient</h3>
        <p>
          We found less than {formatUsd(HONEST_THRESHOLD_USD)} a month to save, so we won&rsquo;t pretend otherwise. Prices
          change often, though: a new model or a price cut can change this.
        </p>
        {action}
      </section>
    );
  }

  return (
    <section aria-labelledby="band-heading" className="flex flex-col gap-2 rounded-xl border border-zinc-300 p-6 dark:border-zinc-700">
      <h3 id="band-heading" className="text-lg font-semibold">On committed capacity</h3>
      <p>
        Meterline&rsquo;s committed capacity would take about {extra} more off each month (assuming a flat {discount}{" "}
        off list price).
      </p>
      {action}
    </section>
  );
}

// ---------- Lever chart ----------

const LEVERS: Array<{ key: keyof LeverTotals; label: string; color: string }> = [
  { key: "downgrade", label: "Cheaper model", color: "bg-emerald-600" },
  { key: "routing", label: "Routing easy requests", color: "bg-sky-600" },
  { key: "caching", label: "Prompt caching", color: "bg-violet-600" },
  { key: "batch", label: "Batch API", color: "bg-amber-600" },
];

/**
 * One bar per lever, scaled to the biggest lever. Plain HTML, not a chart
 * library: four bars don't need one, and every number is real text that
 * screen readers and the page's own copy/paste can read.
 */
function LeverChart({ totals, total }: { totals: LeverTotals; total: number }) {
  const max = Math.max(...LEVERS.map((l) => totals[l.key]));
  return (
    <section aria-labelledby="levers-heading" className="flex flex-col gap-3">
      <h3 id="levers-heading" className="text-lg font-semibold">Where the savings come from</h3>
      {max <= 0.005 ? (
        <p className="text-zinc-700 dark:text-zinc-300">None of the four levers lowers the cost of this workload.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {LEVERS.map((l) => {
            const v = Math.max(0, totals[l.key]);
            return (
              <li key={l.key} className="grid grid-cols-[9rem_1fr] items-center gap-3 sm:grid-cols-[12rem_1fr]">
                <span className="text-sm font-medium">{l.label}</span>
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-4 rounded bg-zinc-200 dark:bg-zinc-800" style={{ flex: "1 1 0" }}>
                    <span className={`block h-4 rounded ${l.color}`} style={{ width: `${(v / max) * 100}%` }} />
                  </span>
                  <span className="w-36 shrink-0 text-right text-sm tabular-nums">
                    {formatUsd(v)}/mo{total > 0.005 && ` · ${shareOfTotal(v, total)}`}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** A real but tiny saving shows as "<1%", not "0%", so it doesn't read as nothing. */
function shareOfTotal(part: number, total: number): string {
  const share = part / total;
  return share > 0 && share < 0.005 ? "<1%" : formatPercent(share);
}

// ---------- One workload line ----------

const TRADE_OFFS: Record<Tier, string> = {
  1: "Frontier quality: the safest choice, at the highest price.",
  2: "Good enough for most requests: test your hardest cases first.",
  3: "Cheapest that works: check quality on your own prompts first.",
};

function LineCard(props: {
  index: number;
  line: WorkloadLine;
  r: LineResult;
  name: (id: string) => string;
  routingShare: number;
}) {
  const { index, line, r, name, routingShare } = props;
  const saved = r.currentMonthly - r.optimizedMonthly;
  const title = line.label.trim() || `Workload ${index + 1}`;

  const change =
    r.savings.modelChangeKind === "downgrade"
      ? `Switch to ${name(r.recommendedModelId)}`
      : r.savings.modelChangeKind === "routing"
        ? `Route ${formatPercent(routingShare)} of requests to ${name(r.recommendedModelId)}`
        : `Keep ${name(r.currentModelId)}`;
  const extras = [r.savings.caching > 0.005 && "prompt caching", r.savings.batch > 0.005 && "batch API"].filter(Boolean);
  const headingId = `line-${r.lineId}-heading`;

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-4 rounded-xl border border-zinc-300 p-5 dark:border-zinc-700">
      <header className="flex flex-col gap-1">
        <h4 id={headingId} className="font-semibold">{title}</h4>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          {TASK_LABELS[line.taskType]} · {QUALITY_LABELS[line.quality]} · {formatCount(line.requestsPerMonth)} requests/month ·{" "}
          {formatCount(line.avgInputTokens)} in / {formatCount(line.avgOutputTokens)} out tokens
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">Now</p>
          <p className="font-medium">{name(r.currentModelId)}</p>
          <p className="tabular-nums">{formatUsd(r.currentMonthly)}/month</p>
        </div>
        <span aria-hidden="true" className="hidden text-2xl text-zinc-500 sm:block">→</span>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">Recommended</p>
          <p className="font-medium">
            {change}
            {extras.length > 0 && ` + ${extras.join(" + ")}`}
          </p>
          <p className="tabular-nums">
            {formatUsd(r.optimizedMonthly)}/month
            {saved > 0.005 && (
              <span className="ml-2 font-semibold text-emerald-800 dark:text-emerald-300">saves {formatUsd(saved)}</span>
            )}
          </p>
        </div>
      </div>

      <p className="text-sm">{r.reason}</p>

      {r.alternatives.length === 0 ? (
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          No models are rated for {TASK_LABELS[line.taskType].toLowerCase()} at this quality level yet, so we can&rsquo;t
          compare alternatives.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="mb-2 text-left text-sm font-medium">
              Top {r.alternatives.length} models that meet &ldquo;{QUALITY_LABELS[line.quality]}&rdquo; (with caching and batch where they help)
            </caption>
            <thead>
              <tr className="border-b border-zinc-300 dark:border-zinc-700">
                <th scope="col" className="py-2 pr-3 font-medium">Model</th>
                <th scope="col" className="py-2 pr-3 font-medium">Tier</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Monthly cost</th>
                <th scope="col" className="py-2 font-medium">Trade-off</th>
              </tr>
            </thead>
            <tbody>
              {r.alternatives.map((a) => (
                <tr key={a.modelId} className="border-b border-zinc-200 align-top last:border-0 dark:border-zinc-800">
                  <th scope="row" className="py-2 pr-3 font-medium">
                    {name(a.modelId)}
                    {a.modelId === r.currentModelId && <span className="block text-xs font-normal">your current model</span>}
                  </th>
                  <td className="py-2 pr-3">{a.tier}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{formatUsd(a.monthly)}</td>
                  <td className="py-2">{TRADE_OFFS[a.tier]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

// ---------- How the numbers are worked out ----------

function Method({ assumptions }: { assumptions: Assumptions }) {
  return (
    <details className="rounded-xl border border-zinc-300 p-5 text-sm dark:border-zinc-700">
      <summary className="cursor-pointer font-semibold">How we calculate this</summary>
      <div className="mt-3 flex flex-col gap-2">
        <p>For each workload we apply the levers in this order, and each saving is measured from the previous step, so nothing is counted twice:</p>
        <ol className="list-decimal pl-5">
          <li><strong>Model change:</strong> a cheaper model that meets your quality bar, <em>or</em> routing easy requests to a small model, whichever saves more. Never both.</li>
          <li><strong>Prompt caching</strong>, priced on the model from step 1. Caching on a model you&rsquo;re about to replace isn&rsquo;t a real saving.</li>
          <li><strong>Batch API</strong> for the requests that can wait up to 24 hours.</li>
        </ol>
        <p>
          Assumptions: {formatPercent(assumptions.routingEasyShare)} of requests are easy enough to route to a small model,
          and {formatPercent(assumptions.cacheHitRate)} of cached-prefix reads hit a warm cache (the rest pay the cache-write
          price). Meterline&rsquo;s committed capacity is assumed to be a flat {formatPercent(METERLINE_DISCOUNT)} off list
          price and is shown separately, not added to the savings above.
        </p>
        <p>Prices come from each provider&rsquo;s official pricing page. A model counts as good enough for a task only when its provider&rsquo;s own description and an independent leaderboard (Artificial Analysis) agree.</p>
      </div>
    </details>
  );
}
