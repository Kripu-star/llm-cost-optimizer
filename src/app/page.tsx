import { WorkloadForm } from "@/components/WorkloadForm";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">LLM Cost Optimizer</h1>
        <p className="text-zinc-700 dark:text-zinc-300">
          Describe your LLM workload and see what it costs today and what it could cost.
        </p>
      </header>
      <WorkloadForm />
    </main>
  );
}
