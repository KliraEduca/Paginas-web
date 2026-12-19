import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  photo: text('photo').notNull(),
  photos: jsonb('photos').$type<string[]>().notNull().default([]),
  price: integer('price').notNull(),
  type: text('type').notNull(),
  color: text('color').notNull(),
  description: text('description').notNull(),
  popular: boolean('popular').notNull().default(false),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  created: timestamp('created').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  address: text('address').notNull(),
  items: jsonb('items').notNull(),
  total: integer('total').notNull(),
  created: timestamp('created').defaultNow().notNull(),
});
