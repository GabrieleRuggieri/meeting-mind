"use client";

import Link from "next/link";
import { useActionState } from "react";

import { signUp, type AuthActionState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const initialState: AuthActionState = {};

interface SignupFormProps {
  slotsRemaining: number;
  maxUsers: number;
  registrationsOpen: boolean;
}

export function SignupForm({
  slotsRemaining,
  maxUsers,
  registrationsOpen,
}: SignupFormProps) {
  const [state, formAction, isPending] = useActionState(signUp, initialState);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Registrati</CardTitle>
        <CardDescription>
          {registrationsOpen
            ? `${slotsRemaining} posti disponibili su ${maxUsers} totali.`
            : `Registrazioni chiuse. Limite di ${maxUsers} utenti raggiunto.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={isPending || !registrationsOpen}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              disabled={isPending || !registrationsOpen}
            />
            <p className="text-xs text-muted-foreground">Minimo 8 caratteri.</p>
          </div>

          {state.error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={isPending || !registrationsOpen}
          >
            {isPending
              ? "Registrazione…"
              : registrationsOpen
                ? "Crea account"
                : "Registrazioni chiuse"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Hai già un account?{" "}
          <Link href="/login" className="text-primary hover:underline">
            Accedi
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
