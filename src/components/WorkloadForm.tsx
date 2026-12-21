"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MODELS } from "@/lib/catalog/models";
import { TIERS } from "@/lib/catalog/tiers";
import { analyzeWorkload } from "@/lib/engine/analyze";
import { savingsBand } from "@/lib/report/summary";
import { DEFAULT_ASSUMPTIONS } from "@/lib/engine/assumptions";
import { QUALITY_LABELS, TASK_LABELS } from "@/lib/engine/labels";
import { PROVIDERS, QUALITY_REQUIREMENTS, TASK_TYPES, type Assumptions, type WorkloadLine } from "@/lib/engine/types";
import type { IntakeLineMeta } from "@/lib/intake/parse";
import { LIMITS, workloadLineSchema, workloadSchema } from "@/lib/workload/schema";
import { mergeExtracted, newLine } from "@/lib/workload/merge";
import {
  loadAssumptions,
  loadIntakeMeta,
  loadWorkload,
  saveAssumptions,
  saveIntakeMeta,
  saveWorkload,
} from "@/lib/workload/storage";
import { IntakeBox } from "./IntakeBox";
import { AssumptionsEditor } from "./results/AssumptionsEditor";
import { Results } from "./results/Results";
import { LeadForm } from "./results/LeadForm";
import { ShareReport } from "./results/ShareReport";

const PROVIDER_LABELS: Record<(typeof PROVIDERS)[number], string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  open_weight: "Open-weight (hosted)",
};

const MODEL_IDS = new Set(MODELS.map((m) => m.id));
const MODEL_NAMES = Object.fromEntries(MODELS.map((m) => [m.id, m.displayName]));

/** Every line complete, in range, and on a model we have prices for. */
function readyForEngine(lines: readonly WorkloadLine[]): boolean {
  return workloadSchema.safeParse(lines).success && lines.every((l) => MODEL_IDS.has(l.modelId));
}

/** What the last AI fill changed, so the banner can describe it and Undo can reverse it. */
interface LastIntake {
  previousLines: WorkloadLine[];
  previousMeta: Record<string, IntakeLineMeta>;
  added: number;
  dropped: number;
}

export function WorkloadForm() {
  // Fixed id for the first line, so server and browser render the same HTML.
  const [lines, setLines] = useState<WorkloadLine[]>(() => [newLine("line-1")]);
  const [restored, setRestored] = useState(false);
  // Which fields the AI estimated, per line. Saved too: an estimate stays marked until the user edits it.
  const [meta, setMeta] = useState<Record<string, IntakeLineMeta>>({});
  const [lastIntake, setLastIntake] = useState<LastIntake | null>(null);
  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULT_ASSUMPTIONS);
  // Costs are only shown after the user asks, so AI-filled fields get reviewed first (the brief's rule).
  const [calculated, setCalculated] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  // localStorage only exists in the browser, so read it after the first render.
  useEffect(() => {
    const saved = loadWorkload(window.localStorage);
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from an external store (localStorage) on mount
      setLines(saved);
      setMeta(loadIntakeMeta(window.localStorage, new Set(saved.map((l) => l.id))));
    }
    setAssumptions(loadAssumptions(window.localStorage));
    setRestored(true);
  }, []);

  // Save on every change, but only after restoring, so defaults never overwrite saved data.
  useEffect(() => {
    if (!restored) return;
    saveWorkload(window.localStorage, lines);
    // Drop labels of deleted lines before saving.
    const ids = new Set(lines.map((l) => l.id));
    saveIntakeMeta(window.localStorage, Object.fromEntries(Object.entries(meta).filter(([id]) => ids.has(id))));
    saveAssumptions(window.localStorage, assumptions);
  }, [lines, meta, assumptions, restored]);

  // Pure and fast, so results simply follow every edit once they're shown.
  const ready = readyForEngine(lines);
  const result = useMemo(
    () => (calculated && ready ? analyzeWorkload(lines, MODELS, TIERS, assumptions) : null),
    [calculated, ready, lines, assumptions],
  );

  const inputsKey = JSON.stringify([lines, assumptions]);
  const source = lines.some((l) => meta[l.id]) ? "intake" : "manual";

  function calculate() {
    if (!ready) {
      setCalcError("Some fields need fixing first: look for the messages in red.");
      return;
    }
    setCalcError(null);
    setCalculated(true);
    // Move focus to the results so keyboard and screen-reader users land there too.
    requestAnimationFrame(() => resultsHeading.current?.focus());
  }

  function update(id: string, patch: Partial<WorkloadLine>) {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    // Editing a field counts as reviewing it, so it's no longer an "AI guess".
    setMeta((prev) => {
      const m = prev[id];
      if (!m) return prev;
      return { ...prev, [id]: { ...m, inferred: m.inferred.filter((f) => !(f in patch)) } };
    });
  }

  function applyIntake(extracted: WorkloadLine[], extractedMeta: Record<string, IntakeLineMeta>) {
    const merged = mergeExtracted(lines, extracted);
    setLastIntake({ previousLines: lines, previousMeta: meta, added: merged.added, dropped: merged.dropped });
    setLines(merged.lines);
    setMeta({ ...meta, ...extractedMeta });
    setCalculated(false); // review the AI's values before seeing costs
  }

  function undoIntake() {
    if (!lastIntake) return;
    setLines(lastIntake.previousLines);
    setMeta(lastIntake.previousMeta);
    setLastIntake(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <IntakeBox onExtracted={applyIntake} />

      {lastIntake && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-sky-300 bg-sky-50 p-3 text-sm text-sky-950">
          <p>
            Added {lastIntake.added} workload{lastIntake.added === 1 ? "" : "s"} from your description
            {lastIntake.dropped > 0 && ` (${lastIntake.dropped} more didn't fit: the limit is ${LIMITS.maxLines})`}.
            Check every field marked <GuessBadge /> before calculating.
          </p>
          <button type="button" onClick={undoIntake} className="font-medium underline">
            Undo
          </button>
        </div>
      )}

      <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()} noValidate>
        {MODELS.length === 0 && (
          <p role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Model prices are still being verified against official pricing pages, so the model list is empty for now.
          </p>
        )}

        {lines.map((line, index) => (
          <LineEditor
            key={line.id}
            line={line}
            index={index}
            canRemove={lines.length > 1}
            meta={meta[line.id]}
            onChange={(patch) => update(line.id, patch)}
            onRemove={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
          />
        ))}

        <button
          type="button"
          disabled={lines.length >= LIMITS.maxLines}
          onClick={() => setLines((prev) => [...prev, newLine(crypto.randomUUID())])}
          className="self-start rounded-md border border-zinc-400 px-4 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-800"
        >
          + Add another workload
        </button>
      </form>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={calculate}
          className="self-start rounded-md bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800"
        >
          {calculated ? "Recalculate" : "Calculate my savings"}
        </button>
        {calcError && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{calcError}</p>}
      </div>

      {calculated && (
        <section aria-labelledby="results-heading" className="flex flex-col gap-6 border-t border-zinc-300 pt-8 dark:border-zinc-700">
          <h2 id="results-heading" ref={resultsHeading} tabIndex={-1} className="scroll-mt-4 text-2xl font-semibold tracking-tight">
            Your results
          </h2>
          {result ? (
            <>
              <Results
                result={result}
                workload={lines}
                modelNames={MODEL_NAMES}
                assumptions={assumptions}
                bandAction={
                  // New inputs = new components (via key), so an old link or "sent" message
                  // is never shown for numbers the user has since changed.
                  <div key={inputsKey} className="flex flex-col gap-6">
                    <LeadForm band={savingsBand(result)} workload={lines} assumptions={assumptions} source={source} />
                    <ShareReport workload={lines} assumptions={assumptions} source={source} />
                  </div>
                }
              />
              <AssumptionsEditor value={assumptions} onChange={setAssumptions} />
            </>
          ) : (
            <p role="status">Fix the fields marked in red above and your results will update.</p>
          )}
        </section>
      )}
    </div>
  );
}

/** Marks a value the AI estimated rather than read from the description. */
function GuessBadge() {
  return (
    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">AI guess</span>
  );
}

interface LineEditorProps {
  line: WorkloadLine;
  index: number;
  canRemove: boolean;
  meta?: IntakeLineMeta;
  onChange: (patch: Partial<WorkloadLine>) => void;
  onRemove: () => void;
}

function LineEditor({ line, index, canRemove, meta, onChange, onRemove }: LineEditorProps) {
  const guessed: readonly string[] = meta?.inferred ?? [];
  const guess = (field: keyof WorkloadLine) => guessed.includes(field);
  // Validate on every render; errors are keyed by field name.
  const result = workloadLineSchema.safeParse(line);
  const errors: Partial<Record<keyof WorkloadLine, string>> = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof WorkloadLine;
      errors[field] ??= issue.message;
    }
  }
  const fieldId = (name: string) => `${line.id}-${name}`;

  return (
    <fieldset className="grid gap-4 rounded-lg border border-zinc-300 p-4 sm:grid-cols-2 dark:border-zinc-700">
      <legend className="px-1 text-sm font-semibold">Workload {index + 1}</legend>

      <TextField id={fieldId("label")} label="Name (optional)" placeholder="e.g. support bot"
        value={line.label} maxLength={LIMITS.maxLabelLength} onChange={(v) => onChange({ label: v })} />

      <div className="flex flex-col gap-1">
        <label htmlFor={fieldId("model")} className="text-sm font-medium">
          Current model{guess("modelId") && <GuessBadge />}
        </label>
        <select id={fieldId("model")} value={line.modelId} disabled={MODELS.length === 0}
          aria-invalid={errors.modelId ? true : undefined}
          aria-describedby={errors.modelId ? fieldId("model-error") : undefined}
          onChange={(e) => onChange({ modelId: e.target.value })}
          className="rounded-md border border-zinc-400 bg-background text-foreground px-3 py-2">
          {/* Shown when no model is set (e.g. the AI intake found none), so the browser doesn't display the first model as if it were chosen. */}
          <option value="" disabled>Choose a model…</option>
          {PROVIDERS.map((p) => {
            const models = MODELS.filter((m) => m.provider === p);
            if (models.length === 0) return null;
            return (
              <optgroup key={p} label={PROVIDER_LABELS[p]}>
                {models.map((m) => <option key={m.id} value={m.id}>{m.displayName}</option>)}
              </optgroup>
            );
          })}
        </select>
        {meta?.mentionedModel && !line.modelId && (
          <p className="text-xs text-zinc-600 dark:text-zinc-400">You mentioned &ldquo;{meta.mentionedModel}&rdquo;: pick the closest match.</p>
        )}
        <FieldError id={fieldId("model-error")} message={errors.modelId} />
      </div>

      <NumberField id={fieldId("requests")} label="Requests per month" guess={guess("requestsPerMonth")} value={line.requestsPerMonth}
        error={errors.requestsPerMonth} onChange={(v) => onChange({ requestsPerMonth: v })} />
      <NumberField id={fieldId("input")} label="Avg input tokens per request" guess={guess("avgInputTokens")} value={line.avgInputTokens}
        error={errors.avgInputTokens} onChange={(v) => onChange({ avgInputTokens: v })} />
      <NumberField id={fieldId("output")} label="Avg output tokens per request" guess={guess("avgOutputTokens")} value={line.avgOutputTokens}
        error={errors.avgOutputTokens} onChange={(v) => onChange({ avgOutputTokens: v })} />

      <SelectField id={fieldId("task")} label="Task type" guess={guess("taskType")} value={line.taskType}
        options={TASK_TYPES.map((t) => [t, TASK_LABELS[t]])}
        onChange={(v) => onChange({ taskType: v as WorkloadLine["taskType"] })} />
      <SelectField id={fieldId("quality")} label="Quality requirement" guess={guess("quality")} value={line.quality}
        options={QUALITY_REQUIREMENTS.map((q) => [q, QUALITY_LABELS[q]])}
        onChange={(v) => onChange({ quality: v as WorkloadLine["quality"] })} />

      <PercentField id={fieldId("prefix")} label="Repeated prefix (% of input)" guess={guess("cachedPrefixShare")}
        hint="System prompt or shared context sent with every request"
        value={line.cachedPrefixShare} error={errors.cachedPrefixShare}
        onChange={(v) => onChange({ cachedPrefixShare: v })} />
      <PercentField id={fieldId("batch")} label="Can wait up to 24h (% of requests)" guess={guess("batchableShare")}
        hint="e.g. nightly jobs, back-fills"
        value={line.batchableShare} error={errors.batchableShare}
        onChange={(v) => onChange({ batchableShare: v })} />

      <CheckboxField id={fieldId("already-cache")} label="Already using prompt caching" guess={guess("alreadyCaching")}
        checked={line.alreadyCaching} onChange={(v) => onChange({ alreadyCaching: v })} />
      <CheckboxField id={fieldId("already-batch")} label="Already using a batch API" guess={guess("alreadyBatching")}
        checked={line.alreadyBatching} onChange={(v) => onChange({ alreadyBatching: v })} />

      {canRemove && (
        <button type="button" onClick={onRemove}
          className="justify-self-start text-sm text-red-700 underline dark:text-red-400 sm:col-span-2">
          Remove workload {index + 1}
        </button>
      )}
    </fieldset>
  );
}

// ---------- Small field components: label, input and error wired together for screen readers ----------

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} className="text-sm text-red-700 dark:text-red-400">{message}</p>;
}

function TextField(props: { id: string; label: string; guess?: boolean; value: string; placeholder?: string; maxLength?: number; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="text-sm font-medium">{props.label}{props.guess && <GuessBadge />}</label>
      <input id={props.id} type="text" value={props.value} placeholder={props.placeholder} maxLength={props.maxLength}
        onChange={(e) => props.onChange(e.target.value)}
        className="rounded-md border border-zinc-400 bg-background text-foreground px-3 py-2" />
    </div>
  );
}

function NumberField(props: { id: string; label: string; guess?: boolean; value: number; error?: string; onChange: (v: number) => void }) {
  const errorId = `${props.id}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="text-sm font-medium">{props.label}{props.guess && <GuessBadge />}</label>
      <input id={props.id} type="number" inputMode="numeric" min={1} step={1}
        // An empty box is stored as 0, which the schema rejects with "At least 1".
        value={Number.isNaN(props.value) ? "" : props.value}
        onChange={(e) => props.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? errorId : undefined}
        className="rounded-md border border-zinc-400 bg-background text-foreground px-3 py-2" />
      <FieldError id={errorId} message={props.error} />
    </div>
  );
}

/** Shows 0–100 to the user, stores 0–1 for the engine. */
function PercentField(props: { id: string; label: string; guess?: boolean; hint: string; value: number; error?: string; onChange: (v: number) => void }) {
  const hintId = `${props.id}-hint`;
  const errorId = `${props.id}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="text-sm font-medium">{props.label}{props.guess && <GuessBadge />}</label>
      <input id={props.id} type="number" inputMode="decimal" min={0} max={100} step={1}
        value={Math.round(props.value * 1000) / 10}
        onChange={(e) => props.onChange(e.target.value === "" ? 0 : Number(e.target.value) / 100)}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? `${hintId} ${errorId}` : hintId}
        className="rounded-md border border-zinc-400 bg-background text-foreground px-3 py-2" />
      <p id={hintId} className="text-xs text-zinc-600 dark:text-zinc-400">{props.hint}</p>
      <FieldError id={errorId} message={props.error} />
    </div>
  );
}

function SelectField(props: { id: string; label: string; guess?: boolean; value: string; options: Array<[string, string]>; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="text-sm font-medium">{props.label}{props.guess && <GuessBadge />}</label>
      <select id={props.id} value={props.value} onChange={(e) => props.onChange(e.target.value)}
        className="rounded-md border border-zinc-400 bg-background text-foreground px-3 py-2">
        {props.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}

function CheckboxField(props: { id: string; label: string; guess?: boolean; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input id={props.id} type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)}
        className="h-4 w-4" />
      <label htmlFor={props.id} className="text-sm">{props.label}{props.guess && <GuessBadge />}</label>
    </div>
  );
}
