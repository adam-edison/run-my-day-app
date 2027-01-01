import { sql } from 'drizzle-orm';
import { boolean, check, index, pgTable } from 'drizzle-orm/pg-core';

import {
  createArchivableItemColumns,
  createKnownValueCheck,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';
import {
  createMusicColumns,
  hasColumnOnlyFor,
  routineMusicTypes,
} from '../music-setting/music-setting.schema';

const routineTableColumns = {
  ...createArchivableItemColumns(),
  announcesStart: boolean('announces_start').notNull().default(true),
  announcesEnd: boolean('announces_end').notNull().default(true),
  ...createMusicColumns(),
};

export const routine = pgTable('routine', routineTableColumns, table => [
  check('routine_name_is_nonblank', sql`${table.name} <> ''`),
  createKnownValueCheck('routine_music_type_is_known', table.musicType, routineMusicTypes),
  check(
    'routine_music_playlist_is_set',
    hasColumnOnlyFor(table.musicPlaylistId, { column: table.musicType, value: 'playlist' })
  ),
  index('routine_music_playlist_id_index').on(table.musicPlaylistId),
  index('routine_user_id_created_at_sequence_index').on(
    table.userId,
    table.createdAt,
    table.sequence
  ),
  createSignedInUserPolicy(table.userId),
]).enableRLS();
