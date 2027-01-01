import type { AnnouncementSettings } from '@run-my-day/core/announcement';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const deviceAnnouncementSettings = sqliteTable('announcement_settings', {
  id: integer('id').primaryKey(),
  settings: text('settings', { mode: 'json' }).$type<AnnouncementSettings>().notNull(),
});
