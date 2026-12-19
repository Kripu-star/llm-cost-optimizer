import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">We couldn&rsquo;t find that report</h1>
      <p>The link may be mistyped, or the report may have been removed.</p>
      <Link href="/" className="self-start rounded-md bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800">
        Check your own LLM bill, free
      </Link>
    </main>
  );
}
