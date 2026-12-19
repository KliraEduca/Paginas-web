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

export const inventory = pgTable('inventory', {
  productId: text('product_id').primaryKey().references(() => products.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull().default(0),
  updated: timestamp('updated').defaultNow().notNull(),
});

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull(),
  active: boolean('active').notNull().default(true),
  created: timestamp('created').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  address: text('address').notNull(),
  items: jsonb('items').notNull(),
  total: integer('total').notNull(),
  status: text('status').notNull().default('new'),
  created: timestamp('created').defaultNow().notNull(),
});
