import { Brain, CheckCircle2, GitBranch, Kanban } from "lucide-react";

import { MeetingInputForm } from "@/components/meeting-input-form";

const features = [
  {
    icon: GitBranch,
    title: "Mind Map interattiva",
    description: "Visualizza i temi principali con zoom, pan e navigazione.",
  },
  {
    icon: CheckCircle2,
    title: "Action Items",
    description: "Task con owner, deadline e priorità estratti automaticamente.",
  },
  {
    icon: Kanban,
    title: "Kanban Board",
    description: "Organizza le task con drag-and-drop tra le colonne.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-primary/5">
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Brain className="size-7 text-primary" />
            <span className="text-xl font-bold tracking-tight">MeetingMind</span>
          </div>
          <p className="hidden text-sm text-muted-foreground sm:block">
            Trasforma le riunioni in azione — in secondi
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <section className="mb-12 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Da note confuse a{" "}
            <span className="text-primary">piano d&apos;azione</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Incolla il testo di una riunione e ottieni mind map, summary, action
            items e kanban pronti all&apos;uso.
          </p>
        </section>

        <section className="mb-16 flex justify-center">
          <MeetingInputForm />
        </section>

        <section className="grid gap-6 sm:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border bg-card p-6 shadow-sm"
            >
              <feature.icon className="mb-3 size-8 text-primary" />
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        MeetingMind · Powered by Groq + Vercel AI SDK
      </footer>
    </div>
  );
}
