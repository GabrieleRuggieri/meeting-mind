-- Revoke RPC access on trigger-only functions
REVOKE ALL ON FUNCTION public.enforce_max_users() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
