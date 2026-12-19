import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const musicFolders = sqliteTable('music_folders', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  addedOrder: integer('added_order').notNull(),
});

export const catalogTracks = sqliteTable(
  'catalog_tracks',
  {
    folderId: text('folder_id')
      .notNull()
      .references(() => musicFolders.id, { onDelete: 'cascade' }),
    path: text('path').notNull(),
    title: text('title'),
    artist: text('artist'),
    album: text('album'),
    genre: text('genre'),
    year: integer('year'),
    bpm: integer('bpm'),
    key: text('key'),
    language: text('language'),
    mood: text('mood'),
    lengthInSeconds: real('length_in_seconds'),
  },
  table => [primaryKey({ columns: [table.folderId, table.path] })]
);
