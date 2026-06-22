"use client";

import { LogOut, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export function SiteHeader() {
  const router = useRouter();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    async function initAuth() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.getSession();

        if (!isMounted) return;

        if (error) {
          console.error("auth.session.error", error.message);
          setUser(null);
        } else {
          setUser(data.session?.user ?? null);
        }

        const {
          data: { subscription: authSubscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user ?? null);
          setLoading(false);
        });
        subscription = authSubscription;
      } catch (error) {
        if (!isMounted) return;
        console.error("auth.session.error", error);
        setUser(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void initAuth();

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-tight">MeetingMind</span>
        </Link>

        <div className="flex items-center gap-3">
          {!loading && user ? (
            <>
              <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
                <User className="size-4" />
                {user.email}
              </span>
              <Button variant="destructive" size="sm" onClick={handleSignOut}>
                <LogOut className="size-4" />
                Esci
              </Button>
            </>
          ) : !loading ? (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Accedi</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/signup">Registrati</Link>
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
