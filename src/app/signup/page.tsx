import Link from "next/link";
import { Brain } from "lucide-react";

import { getRegistrationStats } from "@/app/actions/auth";
import { SignupForm } from "@/components/signup-form";
import { MAX_REGISTERED_USERS } from "@/lib/auth/constants";

export default async function SignupPage() {
  const stats = await getRegistrationStats();
  const slotsRemaining = Math.max(0, stats.max - stats.count);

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
        <SignupForm
          slotsRemaining={slotsRemaining}
          maxUsers={MAX_REGISTERED_USERS}
          registrationsOpen={stats.open}
        />
      </main>
    </div>
  );
}
