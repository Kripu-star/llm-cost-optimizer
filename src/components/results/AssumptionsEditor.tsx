"use client";

import { DEFAULT_ASSUMPTIONS } from "@/lib/engine/assumptions";
import type { Assumptions } from "@/lib/engine/types";

/** The two engine assumptions, shown with their reasons and editable. Results update as you type. */
export function AssumptionsEditor({ value, onChange }: { value: Assumptions; onChange: (a: Assumptions) => void }) {
  const isDefault =
    value.routingEasyShare === DEFAULT_ASSUMPTIONS.routingEasyShare && value.cacheHitRate === DEFAULT_ASSUMPTIONS.cacheHitRate;

  return (
    <fieldset className="grid gap-4 rounded-xl border border-zinc-300 p-5 sm:grid-cols-2 dark:border-zinc-700">
      <legend className="px-1 text-sm font-semibold">Assumptions (change them if you know your traffic)</legend>
      <ShareInput
        id="assume-routing"
        label="Easy requests (% that a small model could handle)"
        hint="Default 30%: roughly a third of traffic is short or simple. Used for the routing option."
        value={value.routingEasyShare}
        onChange={(v) => onChange({ ...value, routingEasyShare: v })}
      />
      <ShareInput
        id="assume-cache"
        label="Cache hit rate (% of prefix reads)"
        hint="Default 70%: caches expire after minutes, so some reads miss and pay the cache-write price."
        value={value.cacheHitRate}
        onChange={(v) => onChange({ ...value, cacheHitRate: v })}
      />
      {!isDefault && (
        <button type="button" onClick={() => onChange(DEFAULT_ASSUMPTIONS)} className="justify-self-start text-sm underline sm:col-span-2">
          Reset to defaults
        </button>
      )}
    </fieldset>
  );
}

function ShareInput(props: { id: string; label: string; hint: string; value: number; onChange: (v: number) => void }) {
  const hintId = `${props.id}-hint`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="text-sm font-medium">{props.label}</label>
      <input
        id={props.id}
        type="number"
        inputMode="numeric"
        min={0}
        max={100}
        step={5}
        value={Math.round(props.value * 100)}
        // Clamp instead of showing an error: any value 0–100 is a valid assumption.
        onChange={(e) => {
          const n = e.target.value === "" ? 0 : Number(e.target.value);
          props.onChange(Number.isFinite(n) ? Math.min(100, Math.max(0, n)) / 100 : 0);
        }}
        aria-describedby={hintId}
        className="rounded-md border border-zinc-400 bg-background px-3 py-2 text-foreground"
      />
      <p id={hintId} className="text-xs text-zinc-600 dark:text-zinc-400">{props.hint}</p>
    </div>
  );
}
