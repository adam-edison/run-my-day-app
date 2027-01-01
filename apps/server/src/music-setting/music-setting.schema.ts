import type { PlaylistTrack } from '@run-my-day/core/playlist';
import { defaultMusic, type RoutineMusic, type StepMusic } from '@run-my-day/core/run-music';
import { type AnyPgColumn, text, uuid } from 'drizzle-orm/pg-core';
import { type SQL, sql } from 'drizzle-orm';

import { playlist } from '../playlist/playlist.schema';
import type { PlaylistMusicRow } from './music-setting.domain';

export const routineMusicTypes = ['alreadyPlaying', 'silence', 'playlist'];

export const stepMusicTypes = [...routineMusicTypes, 'track'];

export function createMusicColumns() {
  return {
    musicType: text('music_type').$type<StepMusic['type']>().notNull().default(defaultMusic.type),
    musicPlaylistId: uuid('music_playlist_id').references(() => playlist.id),
  };
}

export function hasColumnOnlyFor(
  column: AnyPgColumn,
  type: { column: AnyPgColumn; value: StepMusic['type'] }
): SQL {
  return sql`(${column} IS NOT NULL) = (${type.column} = ${sql.raw(`'${type.value}'`)})`;
}

export function toMusicColumns(music: StepMusic = defaultMusic): PlaylistMusicRow {
  return {
    musicType: music.type,
    musicPlaylistId: music.type === 'playlist' ? music.playlistId : null,
  };
}

export function toRoutineMusic({ musicType, musicPlaylistId }: PlaylistMusicRow): {
  music?: RoutineMusic;
} {
  if (musicPlaylistId !== null) {
    return { music: { type: 'playlist', playlistId: musicPlaylistId } };
  }

  return musicType === 'silence' ? { music: { type: 'silence' } } : {};
}

export function toStepMusic(
  row: PlaylistMusicRow,
  track: PlaylistTrack | null
): { music?: StepMusic } {
  return track === null ? toRoutineMusic(row) : { music: { type: 'track', track } };
}
