import Link from "next/link";
import { Brain } from "lucide-react";

import { LoginForm } from "@/components/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-primary/5">
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 sm:px-6">
          <Brain className="size-7 text-primary" />
          <Link href="/" className="text-xl font-bold tracking-tight">
            MeetingMind
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col items-center px-4 py-16 sm:px-6">
        {params.registered === "1" && (
          <p className="mb-6 rounded-md border border-primary/20 bg-primary/5 px-4 py-2 text-sm text-primary">
            Account creato. Se richiesto, conferma l&apos;email e poi accedi.
          </p>
        )}
        {params.error === "auth_callback_failed" && (
          <p className="mb-6 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive">
            Errore durante la conferma email. Riprova ad accedere.
          </p>
        )}
        <LoginForm />
      </main>
    </div>
  );
}
