"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useEffect, useState } from "react";

import { MeetingInputForm } from "@/components/meeting-input-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

export function AuthGate() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.getSession();

        if (!isMounted) return;

        if (error) {
          setAuthError(error.message);
          setIsAuthenticated(false);
          return;
        }

        setIsAuthenticated(Boolean(data.session?.user));
      } catch (error) {
        if (!isMounted) return;
        setAuthError(
          error instanceof Error ? error.message : "Errore verifica sessione."
        );
        setIsAuthenticated(false);
      }
    }

    void checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isAuthenticated === null) {
    return (
      <Card className="w-full max-w-3xl border-primary/10 shadow-lg">
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          Verifica sessione…
        </CardContent>
      </Card>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card className="w-full max-w-3xl border-primary/10 shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Lock className="size-5 text-primary" />
            Accedi per analizzare
          </CardTitle>
          <CardDescription>
            MeetingMind è riservato agli utenti registrati (max 50 account).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 pb-8">
          {authError && (
            <p className="w-full rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {authError}
            </p>
          )}
          <div className="flex gap-3">
            <Button asChild>
              <Link href="/login">Accedi</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/signup">Registrati</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return <MeetingInputForm />;
}
