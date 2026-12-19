import {products,sizes,Item} from '../../catalog';
export async function POST(req:Request){
 if(!process.env.DATABASE_URL)return Response.json({error:'Pedidos no configurados'},{status:503});
 const [{db},{orders}]=await Promise.all([import('@/db'),import('@/db/schema')]);
 const bad=()=>Response.json({error:'Datos no válidos'},{status:400});
 const {name,email,address,items}=await req.json().catch(()=>null)??{};
 if(![name,email,address].every(v=>typeof v==='string'&&v.trim().length>=2&&v.length<=300)||!/^\S+@\S+\.\S+$/.test(email)||!Array.isArray(items)||!items.length||items.length>33)return bad();
 let total=0; const lines=[];
 for(const i of items as Item[]){if(!i||!Number.isInteger(i.model)||!products[i.model]||!sizes.includes(i.size)||!Number.isInteger(i.qty)||i.qty<1||i.qty>10)return bad();
 const p=products[i.model];total+=p.price*i.qty;lines.push({model:p.name,size:i.size,qty:i.qty,price:p.price});}
 const [order]=await db.insert(orders).values({name,email,address,items:lines,total}).returning({id:orders.id});
 return Response.json(order);
}