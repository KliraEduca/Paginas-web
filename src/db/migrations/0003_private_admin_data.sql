ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.products, public.orders, public.inventory, public.admin_users FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.orders_id_seq, public.admin_users_id_seq FROM PUBLIC, anon, authenticated, service_role;
