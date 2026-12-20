"use client";

import { useState } from "react";
import type { Assumptions, WorkloadLine } from "@/lib/engine/types";
import { LEAD_FIELD_LIMITS, SPEND_BANDS, SPEND_BAND_LABELS, type SpendBand } from "@/lib/leads/schema";
import type { SavingsBand } from "@/lib/report/summary";

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; url: string | null; emailSent: boolean; email: string }
  | { kind: "error"; message: string };

/** Wording per savings band: a call offer for big savings, a price-drop alert for small ones. */
const COPY: Record<SavingsBand, { title: string; intro: string; button: string }> = {
  large: {
    title: "Get this report by email, and talk to Meterline",
    intro: "We'll email you the report. Tick the box if you'd like a short call about capturing more of these savings.",
    button: "Email me the report",
  },
  medium: {
    title: "Email me this report",
    intro: "We'll send you a link to this report so you can come back to it or forward it to your team.",
    button: "Email me the report",
  },
  small: {
    title: "Tell me when prices drop for my stack",
    intro: "We'll email you this report now, and again if a price change means you could save more.",
    button: "Notify me",
  },
};

/**
 * Email capture, shown only after results (the brief's rule). Email is the only
 * required field. The parent remounts this (via `key`) when inputs change.
 */
export function LeadForm(props: {
  band: SavingsBand;
  workload: readonly WorkloadLine[];
  assumptions: Assumptions;
  source: "manual" | "intake";
}) {
  const copy = COPY[props.band];
  const [state, setState] = useState<State>({ kind: "idle" });
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<SpendBand | "">("");
  const [wantsCall, setWantsCall] = useState(false);
  const [priceAlerts, setPriceAlerts] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          workload: props.workload,
          assumptions: props.assumptions,
          source: props.source,
          email,
          company,
          role,
          spendBand: spendBand || null,
          wantsCall: props.band === "large" && wantsCall,
          // The small-band form exists to sign up for alerts; elsewhere it's an opt-in box.
          priceAlerts: props.band === "small" || priceAlerts,
          website,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setState({ kind: "error", message: body?.message ?? "Couldn't send that. Please try again." });
        return;
      }
      const url = typeof body?.slug === "string" ? `${window.location.origin}/r/${body.slug}` : null;
      setState({ kind: "done", url, emailSent: body?.emailSent === true, email });
    } catch {
      setState({ kind: "error", message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  if (state.kind === "done") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-lg border border-current p-4">
        <p className="font-medium">
          {state.emailSent
            ? `Done. Check your inbox at ${state.email}.`
            : "Saved. We couldn't send the email just now, so here's your link."}
        </p>
        {state.url && <a href={state.url} className="break-all font-mono text-sm underline">{state.url}</a>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" aria-labelledby="lead-heading">
      <div className="flex flex-col gap-1">
        <h4 id="lead-heading" className="font-semibold">{copy.title}</h4>
        <p className="text-sm">{copy.intro}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="lead-email" label="Work email (required)">
          <input id="lead-email" type="email" required autoComplete="email" maxLength={LEAD_FIELD_LIMITS.email}
            value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field id="lead-company" label="Company (optional)">
          <input id="lead-company" type="text" autoComplete="organization" maxLength={LEAD_FIELD_LIMITS.company}
            value={company} onChange={(e) => setCompany(e.target.value)} className={inputClass} />
        </Field>
        <Field id="lead-role" label="Role (optional)">
          <input id="lead-role" type="text" autoComplete="organization-title" maxLength={LEAD_FIELD_LIMITS.role}
            value={role} onChange={(e) => setRole(e.target.value)} className={inputClass} />
        </Field>
        <Field id="lead-spend" label="Monthly LLM spend (optional)">
          <select id="lead-spend" value={spendBand} onChange={(e) => setSpendBand(e.target.value as SpendBand | "")} className={inputClass}>
            <option value="">Prefer not to say</option>
            {SPEND_BANDS.map((b) => <option key={b} value={b}>{SPEND_BAND_LABELS[b]}</option>)}
          </select>
        </Field>
      </div>

      {props.band === "large" && (
        <Checkbox id="lead-call" checked={wantsCall} onChange={setWantsCall}
          label="Yes, I'd like a short call with Meterline about committed capacity" />
      )}
      {props.band === "medium" && (
        <Checkbox id="lead-alerts" checked={priceAlerts} onChange={setPriceAlerts}
          label="Also tell me when prices drop for my stack" />
      )}

      {/* Honeypot: off-screen and hidden from assistive tech. People never fill it; many bots do. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="lead-website">Website</label>
        <input id="lead-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      <p className="text-xs">We use your email only for this report{props.band === "large" ? " and the call, if you ask for one" : ""}. It&rsquo;s never shown on the public link.</p>

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={state.kind === "sending"}
          className="self-start rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
          {state.kind === "sending" ? "Sending…" : copy.button}
        </button>
        {state.kind === "error" && <p role="alert" className="text-sm font-medium">{state.message}</p>}
      </div>
    </form>
  );
}

const inputClass = "rounded-md border border-zinc-400 bg-background px-3 py-2 text-foreground";

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}

function Checkbox(props: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start gap-2">
      <input id={props.id} type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} className="mt-1 h-4 w-4" />
      <label htmlFor={props.id} className="text-sm">{props.label}</label>
    </div>
  );
}
