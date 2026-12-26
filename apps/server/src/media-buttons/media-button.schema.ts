import {
  type MediaAction,
  type MediaButtonName,
  mediaButtonNames,
} from '@run-my-day/core/media-buttons';
import { jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const mediaButton = pgTable(
  'media_button',
  {
    ...createSharedColumns(),
    button: text('button').$type<MediaButtonName>().notNull(),
    action: jsonb('action').$type<MediaAction>().notNull(),
  },
  table => [
    createKnownValueCheck('media_button_button_is_known', table.button, [...mediaButtonNames]),
    uniqueIndex('media_button_user_id_button_index').on(table.userId, table.button),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
