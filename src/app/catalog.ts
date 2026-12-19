export type Product = {
  id: string;
  name: string;
  photo: string;
  photos: string[];
  price: number;
  type: string;
  color: string;
  text: string;
  popular: boolean;
  features: string[];
};

// Catálogo de respaldo: la tienda sigue disponible aunque PostgreSQL todavía no esté conectado.
export const products: Product[] = [
  {
    id: 'aero-flux',
    name: 'Aero Flux',
    photo: '/images/strata-studio-detail.jpg',
    photos: ['/images/strata-studio-detail.jpg', '/images/aero-flux-top.jpg', '/images/aero-flux-heel.jpg'],
    price: 149,
    type: 'Running',
    color: 'Plata / Blanco',
    text: 'Malla transpirable, refuerzos plateados y una suela de espuma ondulada para amortiguar cada zancada.',
    popular: true,
    features: ['Malla transpirable', 'Amortiguación suave', 'Entrenamiento diario'],
  },
  {
    id: 'basalt',
    name: 'Basalt',
    photo: '/images/strata-trail-motion.jpg',
    photos: ['/images/strata-trail-motion.jpg', '/images/basalt-side.jpg', '/images/basalt-outsole.jpg'],
    price: 169,
    type: 'Trail',
    color: 'Negro / Naranja',
    text: 'Suela de tacos profundos, puntera reforzada y cordones de alta visibilidad para salir del asfalto.',
    popular: true,
    features: ['Suela con agarre', 'Puntera reforzada', 'Terreno mixto'],
  },
  {
    id: 'vector',
    name: 'Vector',
    photo: '/images/strata-red-motion.jpg',
    photos: ['/images/strata-red-motion.jpg', '/images/vector-side.jpg', '/images/vector-detail.jpg'],
    price: 159,
    type: 'Running',
    color: 'Rojo / Plata',
    text: 'Perfil aerodinámico, malla ligera y suela flexible para los entrenamientos de ritmo rápido.',
    popular: true,
    features: ['Diseño ligero', 'Suela flexible', 'Ritmo rápido'],
  },
];

export type Item = { model: string; size: number; qty: number };
export const sizes = Array.from({ length: 11 }, (_, i) => 36 + i);
