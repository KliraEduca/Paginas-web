CREATE TABLE IF NOT EXISTS orders (
  id serial PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  address text NOT NULL,
  items jsonb NOT NULL,
  total integer NOT NULL,
  created timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  name text NOT NULL,
  photo text NOT NULL,
  photos jsonb NOT NULL DEFAULT '[]'::jsonb,
  price integer NOT NULL CHECK (price > 0),
  type text NOT NULL,
  color text NOT NULL,
  description text NOT NULL,
  popular boolean NOT NULL DEFAULT false,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  created timestamp NOT NULL DEFAULT now()
);

INSERT INTO products (id, name, photo, photos, price, type, color, description, popular, features)
VALUES
  ('aero-flux', 'Aero Flux', '/images/strata-studio-detail.jpg', '["/images/strata-studio-detail.jpg", "/images/aero-flux-top.jpg", "/images/aero-flux-heel.jpg"]'::jsonb, 149, 'Running', 'Plata / Blanco', 'Malla transpirable, refuerzos plateados y una suela de espuma ondulada para amortiguar cada zancada.', true, '["Malla transpirable", "Amortiguación suave", "Entrenamiento diario"]'::jsonb),
  ('basalt', 'Basalt', '/images/strata-trail-motion.jpg', '["/images/strata-trail-motion.jpg", "/images/basalt-side.jpg", "/images/basalt-outsole.jpg"]'::jsonb, 169, 'Trail', 'Negro / Naranja', 'Suela de tacos profundos, puntera reforzada y cordones de alta visibilidad para salir del asfalto.', true, '["Suela con agarre", "Puntera reforzada", "Terreno mixto"]'::jsonb),
  ('vector', 'Vector', '/images/strata-red-motion.jpg', '["/images/strata-red-motion.jpg", "/images/vector-side.jpg", "/images/vector-detail.jpg"]'::jsonb, 159, 'Running', 'Rojo / Plata', 'Perfil aerodinámico, malla ligera y suela flexible para los entrenamientos de ritmo rápido.', true, '["Diseño ligero", "Suela flexible", "Ritmo rápido"]'::jsonb)
ON CONFLICT (id) DO NOTHING;
