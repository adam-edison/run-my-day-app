import { type LabelColor, labelColorSchema } from '@run-my-day/core/label';
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from '../database/authentication.schema';
import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const category = pgTable(
  'category',
  { ...createSharedColumns(), ...createLabelColumns() },
  table => [
    check('category_name_is_nonblank', sql`${table.name} <> ''`),
    createKnownValueCheck('category_color_is_known', table.color, labelColorSchema.options),
    index('category_user_id_position_index').on(table.userId, table.position),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();

export const tag = pgTable(
  'tag',
  {
    ...createSharedColumns(),
    parentId: uuid('parent_id').references((): AnyPgColumn => tag.id),
    ...createLabelColumns(),
  },
  table => [
    check('tag_name_is_nonblank', sql`${table.name} <> ''`),
    check('tag_is_not_inside_itself', sql`${table.parentId} <> ${table.id}`),
    createKnownValueCheck('tag_color_is_known', table.color, labelColorSchema.options),
    index('tag_user_id_position_index').on(table.userId, table.position),
    index('tag_parent_id_index').on(table.parentId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();

export const joinedLabel = pgTable(
  'joined_label',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    id: uuid('id').notNull(),
    newId: uuid('new_id').notNull(),
  },
  table => [
    primaryKey({ columns: [table.userId, table.id] }),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();

function createLabelColumns() {
  return {
    name: text('name').notNull(),
    color: text('color').$type<LabelColor>().notNull(),
    position: integer('position').notNull(),
  };
}
