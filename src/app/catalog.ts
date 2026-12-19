export const products = [
  {
    name: 'Aero Flux',
    photo: '/images/strata-studio-detail.jpg',
    photos: ['/images/strata-studio-detail.jpg', '/images/aero-flux-top.jpg', '/images/aero-flux-heel.jpg'],
    price: 149,
    type: 'Running',
    color: 'Plata / Blanco',
    text: 'Malla transpirable, refuerzos plateados y una suela de espuma ondulada para amortiguar cada zancada.',
  },
  {
    name: 'Basalt',
    photo: '/images/strata-trail-motion.jpg',
    photos: ['/images/strata-trail-motion.jpg', '/images/basalt-side.jpg', '/images/basalt-outsole.jpg'],
    price: 169,
    type: 'Trail',
    color: 'Negro / Naranja',
    text: 'Suela de tacos profundos, puntera reforzada y cordones de alta visibilidad para salir del asfalto.',
  },
  {
    name: 'Vector',
    photo: '/images/strata-red-motion.jpg',
    photos: ['/images/strata-red-motion.jpg', '/images/vector-side.jpg', '/images/vector-detail.jpg'],
    price: 159,
    type: 'Running',
    color: 'Rojo / Plata',
    text: 'Perfil aerodinámico, malla ligera y suela flexible para los entrenamientos de ritmo rápido.',
  },
];

export type Item = { model: number; size: number; qty: number };
export const sizes = Array.from({ length: 11 }, (_, i) => 36 + i);
