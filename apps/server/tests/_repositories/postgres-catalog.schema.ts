import { boolean, integer, pgSchema, text } from 'drizzle-orm/pg-core';

const pgCatalog = pgSchema('pg_catalog');

export const pgClass = pgCatalog.table('pg_class', {
  oid: integer('oid').notNull(),
  relname: text('relname').notNull(),
  relnamespace: integer('relnamespace').notNull(),
  relkind: text('relkind').notNull(),
  relowner: integer('relowner').notNull(),
  relrowsecurity: boolean('relrowsecurity').notNull(),
});

export const pgNamespace = pgCatalog.table('pg_namespace', {
  oid: integer('oid').notNull(),
  nspname: text('nspname').notNull(),
});

export const pgAttribute = pgCatalog.table('pg_attribute', {
  attrelid: integer('attrelid').notNull(),
  attname: text('attname').notNull(),
  attisdropped: boolean('attisdropped').notNull(),
});

export const pgRoles = pgCatalog.table('pg_roles', {
  oid: integer('oid').notNull(),
  rolname: text('rolname').notNull(),
  rolbypassrls: boolean('rolbypassrls').notNull(),
});
