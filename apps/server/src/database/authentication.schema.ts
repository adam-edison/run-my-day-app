import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { createCreatedAtColumn, createUpdatedAtColumn } from './timestamp-columns.schema';

export const invitationCode = pgTable.withRLS(
  'invitation_code',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    isValid: boolean('is_valid').notNull().default(true),
    createdAt: createCreatedAtColumn(),
  },
  table => [
    uniqueIndex('invitation_code_ignores_capital_letters').on(sql`lower(${table.code})`),
    check('invitation_code_fits_in_a_link', sql`${table.code} ~ '^[A-Za-z0-9-]+$'`),
  ]
);

export const user = pgTable.withRLS(
  'user',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    createdAt: createCreatedAtColumn(),
    updatedAt: createUpdatedAtColumn(),
    invitationCodeId: uuid('invitation_code_id').references(() => invitationCode.id),
  },
  table => [index('user_invitation_code_id_index').on(table.invitationCodeId)]
);

export const session = pgTable.withRLS(
  'session',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: createCreatedAtColumn(),
    updatedAt: createUpdatedAtColumn(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  table => [index('session_user_id_index').on(table.userId)]
);

export const account = pgTable.withRLS(
  'account',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    createdAt: createCreatedAtColumn(),
    updatedAt: createUpdatedAtColumn(),
  },
  table => [index('account_user_id_index').on(table.userId)]
);

export const verification = pgTable.withRLS(
  'verification',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createCreatedAtColumn(),
    updatedAt: createUpdatedAtColumn(),
  },
  table => [index('verification_identifier_index').on(table.identifier)]
);
