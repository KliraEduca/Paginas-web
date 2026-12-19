-- Datos sintéticos para probar el panel y los estados de pedido.
-- Se identifican con correos example.com y se pueden borrar al cargar pedidos reales.
INSERT INTO public.orders (name, email, address, items, total, status, created)
SELECT sample.name, sample.email, sample.address, sample.items, sample.total, sample.status, sample.created
FROM (
  VALUES
    (
      'Cliente de demostración 1',
      'pedido-demo-1@example.com',
      'DATOS DE EJEMPLO — no preparar ni enviar',
      jsonb_build_array(jsonb_build_object('model', 'Aero Flux', 'size', 38, 'qty', 1)),
      149,
      'new',
      now() - interval '2 hours'
    ),
    (
      'Cliente de demostración 2',
      'pedido-demo-2@example.com',
      'DATOS DE EJEMPLO — no preparar ni enviar',
      jsonb_build_array(jsonb_build_object('model', 'Basalt', 'size', 42, 'qty', 1)),
      169,
      'processing',
      now() - interval '1 day'
    ),
    (
      'Cliente de demostración 3',
      'pedido-demo-3@example.com',
      'DATOS DE EJEMPLO — no preparar ni enviar',
      jsonb_build_array(jsonb_build_object('model', 'Vector', 'size', 37, 'qty', 2)),
      318,
      'sent',
      now() - interval '2 days'
    )
) AS sample(name, email, address, items, total, status, created)
WHERE NOT EXISTS (
  SELECT 1 FROM public.orders existing WHERE existing.email = sample.email
);
