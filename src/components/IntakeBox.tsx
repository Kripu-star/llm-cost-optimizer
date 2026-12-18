"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/engine/types";
import { INTAKE_LIMITS } from "@/lib/guards/limits";
import type { IntakeLineMeta } from "@/lib/intake/parse";

interface IntakeBoxProps {
  onExtracted: (lines: WorkloadLine[], meta: Record<string, IntakeLineMeta>) => void;
}

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string };

/** Plain-English description → workload lines, via /api/intake. Any failure leaves the manual form as it was. */
export function IntakeBox({ onExtracted }: IntakeBoxProps) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: "loading" });
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text }),
      });
      const data = await res.json();
      if (data.fallback === false) {
        onExtracted(data.lines, data.meta);
        setStatus({ kind: "idle" });
      } else {
        setStatus({ kind: "error", message: data.message ?? "Something went wrong. Please fill in the form below." });
      }
    } catch {
      setStatus({ kind: "error", message: "Couldn't reach the AI assistant. Please fill in the form below." });
    }
  }

  const tooShort = text.trim().length < INTAKE_LIMITS.minChars;

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700">
      <label htmlFor="intake-text" className="font-medium">
        Describe your workload in your own words
      </label>
      <textarea
        id="intake-text"
        rows={4}
        maxLength={INTAKE_LIMITS.maxChars}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. We run a support bot on a GPT-4-class model, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets."
        aria-describedby="intake-help intake-count"
        className="rounded-md border border-zinc-400 bg-background px-3 py-2 text-foreground"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
        <p id="intake-help">
          Sent to Google&apos;s Gemini API to fill in the form for you. Google may use it to improve its products, so
          don&apos;t include secrets or customer data.
        </p>
        <p id="intake-count">
          {text.length} / {INTAKE_LIMITS.maxChars}
        </p>
      </div>
      <button
        type="submit"
        disabled={tooShort || status.kind === "loading"}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {status.kind === "loading" ? "Reading your description (can take up to a minute)…" : "Fill the form for me"}
      </button>
      {status.kind === "error" && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {status.message}
        </p>
      )}
    </form>
  );
}
