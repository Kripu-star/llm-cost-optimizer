import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Results } from "@/components/results/Results";
import { getSavedReport } from "@/lib/report/load";

// The real title and Open Graph image come on Day 5 (generateMetadata + OG route).
export const metadata: Metadata = {
  title: "Shared LLM cost report · LLM Cost Optimizer",
  description: "What this LLM workload costs today, and which cheaper models and pricing levers would cut it.",
};

/**
 * Public, read-only view of a saved report. Shows models, volumes and
 * savings; never email or company (those live in a table this page doesn't read).
 *
 * `params` is awaited inside <Suspense>, as Next.js recommends with Cache
 * Components and Partial Prefetching: the page shell is served instantly and
 * the report streams in.
 */
export default function SharedReportPage(props: PageProps<"/r/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-16">
      <Suspense fallback={<p role="status">Loading report…</p>}>
        <SharedReport params={props.params} />
      </Suspense>
    </main>
  );
}

async function SharedReport({ params }: Pick<PageProps<"/r/[slug]">, "params">) {
  const { slug } = await params;
  const report = await getSavedReport(slug);
  if (!report) notFound();

  const created = new Date(report.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Shared LLM cost report</p>
        <h1 className="text-3xl font-semibold tracking-tight">What this LLM workload could cost instead</h1>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          Saved {created}. Prices as checked on {report.catalogCheckedOn} from each provider&rsquo;s official pricing page;
          they may have changed since.
        </p>
      </header>

      <Results
        result={report.result}
        workload={report.workload}
        modelNames={report.modelNames}
        assumptions={report.assumptions}
        bandAction={<RunYourOwn />}
      />

      <RunYourOwn />
    </>
  );
}

/** The growth loop: every shared report invites the reader to run their own numbers. */
function RunYourOwn() {
  return (
    <Link href="/" className="self-start rounded-md bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800">
      Check your own LLM bill, free
    </Link>
  );
}
