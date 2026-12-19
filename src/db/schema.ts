import {pgTable, serial, text, integer, jsonb, timestamp} from 'drizzle-orm/pg-core';
export const orders=pgTable('orders',{
 id:serial('id').primaryKey(),name:text('name').notNull(),email:text('email').notNull(),address:text('address').notNull(),items:jsonb('items').notNull(),total:integer('total').notNull(),created:timestamp('created').defaultNow().notNull()
});