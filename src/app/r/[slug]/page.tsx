import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Results } from "@/components/results/Results";
import { formatUsd } from "@/lib/report/format";
import { getSavedReport } from "@/lib/report/load";
import { savingsBand } from "@/lib/report/summary";

/**
 * Title and description carry the savings figure, so a shared link reads well
 * in chat apps that show text only. The image comes from opengraph-image.tsx.
 * Uses the same cached loader as the page.
 */
export async function generateMetadata(props: PageProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const report = await getSavedReport(slug);
  if (!report) return { title: "Report not found · LLM Cost Optimizer", robots: { index: false } };

  const r = report.result;
  const title =
    savingsBand(r) === "small"
      ? "This LLM setup is already efficient · LLM Cost Optimizer"
      : `Save ${formatUsd(r.annualSavings)} a year on LLM APIs · LLM Cost Optimizer`;
  const description = `${formatUsd(r.currentMonthly)}/month today, ${formatUsd(r.optimizedMonthly)}/month optimised. See which cheaper models and pricing levers get there.`;
  return {
    title,
    description,
    openGraph: { type: "article", title, description, url: `/r/${slug}` },
    twitter: { card: "summary_large_image", title, description },
    // Shared reports are for the people they're shared with, not search results.
    robots: { index: false },
  };
}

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

      {/* Keeps heading levels in order (h1 → h2 → h3) for screen-reader navigation. */}
      <h2 className="sr-only">Results</h2>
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
