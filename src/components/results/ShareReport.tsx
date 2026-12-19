"use client";

import { useState } from "react";
import type { Assumptions, WorkloadLine } from "@/lib/engine/types";

type State =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; url: string; copied: boolean }
  | { kind: "error"; message: string };

/**
 * Saves the report and shows its public link. Nothing is stored until the
 * user clicks: the results themselves are computed in the browser.
 * The parent remounts this (via `key`) when the inputs change, so a link
 * never points at numbers the user has since edited.
 */
export function ShareReport(props: { workload: readonly WorkloadLine[]; assumptions: Assumptions; source: "manual" | "intake" }) {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function save() {
    setState({ kind: "saving" });
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workload: props.workload, assumptions: props.assumptions, source: props.source }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || typeof body?.slug !== "string") {
        setState({ kind: "error", message: body?.message ?? "Couldn't save the report. Please try again." });
        return;
      }
      setState({ kind: "saved", url: `${window.location.origin}/r/${body.slug}`, copied: false });
    } catch {
      setState({ kind: "error", message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setState({ kind: "saved", url, copied: true });
    } catch {
      // Clipboard can be blocked; the link is still visible and selectable.
    }
  }

  if (state.kind === "saved") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-xl border border-emerald-600 p-4">
        <p className="text-sm font-medium">Your report has its own public link. Your email and company are never shown on it.</p>
        <div className="flex flex-wrap items-center gap-2">
          <a href={state.url} className="break-all font-mono text-sm underline">{state.url}</a>
          <button type="button" onClick={() => copy(state.url)} className="rounded-md border border-current px-3 py-1 text-sm font-medium">
            {state.copied ? "Copied" : "Copy link"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={save}
        disabled={state.kind === "saving"}
        className="self-start rounded-md border-2 border-current px-4 py-2 text-sm font-semibold disabled:opacity-60"
      >
        {state.kind === "saving" ? "Creating link…" : "Get a shareable link"}
      </button>
      {state.kind === "error" && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{state.message}</p>}
    </div>
  );
}
