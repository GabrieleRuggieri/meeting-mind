-- MeetingMind: profiles + 50 user cap
-- Run in Supabase SQL Editor (Dashboard → SQL → New query)

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Enforce max 50 registered users
CREATE OR REPLACE FUNCTION public.enforce_max_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
  max_users  INTEGER := 50;
BEGIN
  SELECT COUNT(*)::INTEGER INTO user_count FROM auth.users;

  IF user_count >= max_users THEN
    RAISE EXCEPTION 'USER_LIMIT_REACHED: Registrazioni chiuse. Massimo % utenti.', max_users;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_max_users_before_insert ON auth.users;
CREATE TRIGGER check_max_users_before_insert
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_max_users();

-- Public read-only count for signup page (no PII)
CREATE OR REPLACE FUNCTION public.get_user_count()
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INTEGER FROM auth.users;
$$;

REVOKE ALL ON FUNCTION public.get_user_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_count() TO anon, authenticated;

-- Trigger-only functions must not be callable via RPC
REVOKE ALL ON FUNCTION public.enforce_max_users() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
