"use server";

import { redirect } from "next/navigation";

import { MAX_REGISTERED_USERS } from "@/lib/auth/constants";
import { createClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
}

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email e password sono obbligatorie." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return {
        error:
          "Email non confermata. Disabilita 'Confirm email' in Supabase oppure conferma l'email.",
      };
    }
    return { error: "Credenziali non valide." };
  }

  redirect("/");
}

export async function signUp(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email e password sono obbligatorie." };
  }

  if (password.length < 8) {
    return { error: "La password deve avere almeno 8 caratteri." };
  }

  const supabase = await createClient();

  const { data: slotsLeft, error: countError } = await supabase.rpc(
    "get_user_count"
  );

  if (!countError && typeof slotsLeft === "number" && slotsLeft >= MAX_REGISTERED_USERS) {
    return {
      error: `Registrazioni chiuse. Raggiunto il limite di ${MAX_REGISTERED_USERS} utenti.`,
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/auth/callback`,
    },
  });

  if (error) {
    if (error.message.includes("USER_LIMIT_REACHED")) {
      return {
        error: `Registrazioni chiuse. Massimo ${MAX_REGISTERED_USERS} utenti.`,
      };
    }
    return { error: error.message };
  }

  // Con "Confirm email" disabilitato, Supabase restituisce sessione → login immediato
  if (data.session) {
    redirect("/");
  }

  redirect("/login?registered=1");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function getRegistrationStats(): Promise<{
  count: number;
  max: number;
  open: boolean;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_user_count");

    const count = !error && typeof data === "number" ? data : 0;

    return {
      count,
      max: MAX_REGISTERED_USERS,
      open: count < MAX_REGISTERED_USERS,
    };
  } catch {
    return { count: 0, max: MAX_REGISTERED_USERS, open: true };
  }
}
