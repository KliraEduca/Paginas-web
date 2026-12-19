export const products=[
 {name:'Aero Flux',photo:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1800&q=90',price:149,type:'Running',color:'Plata / Blanco',text:'Malla transpirable, refuerzos plateados y una suela de espuma ondulada para amortiguar cada zancada.'},
 {name:'Basalt',photo:'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=1800&q=90',price:169,type:'Trail',color:'Negro / Naranja',text:'Suela de tacos profundos, puntera reforzada y cordones de alta visibilidad para salir del asfalto.'},
 {name:'Vector',photo:'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1800&q=90',price:159,type:'Running',color:'Rojo / Plata',text:'Perfil aerodinámico, malla ligera y suela flexible para los entrenamientos de ritmo rápido.'}
];
export type Item={model:number,size:number,qty:number};
export const sizes=Array.from({length:11},(_,i)=>36+i);