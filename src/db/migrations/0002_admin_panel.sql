ALTER TABLE orders ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new';

CREATE TABLE IF NOT EXISTS inventory (
  product_id text PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner', 'manager', 'inventory', 'sales')),
  active boolean NOT NULL DEFAULT true,
  created timestamp NOT NULL DEFAULT now()
);

INSERT INTO inventory (product_id, quantity)
VALUES ('aero-flux', 18), ('basalt', 7), ('vector', 3)
ON CONFLICT (product_id) DO NOTHING;
