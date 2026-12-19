-- Restore the trusted server-side Supabase role for the app tables.
-- anon and authenticated remain without grants, and RLS remains enabled.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.products, public.inventory, public.orders, public.admin_users TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.orders_id_seq, public.admin_users_id_seq TO service_role;
