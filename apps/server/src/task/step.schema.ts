import { type StepStatus, stepStatusSchema } from '@run-my-day/core/task';
import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';
import {
  createMusicColumns,
  hasColumnOnlyFor,
  stepMusicTypes,
} from '../music-setting/music-setting.schema';
import { track } from '../playlist/track.schema';
import { stepGroup } from './step-group.schema';
import { task } from './task.schema';

export const step = pgTable(
  'step',
  {
    ...createSharedColumns(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    groupId: uuid('group_id').references(() => stepGroup.id),
    position: integer('position').notNull(),
    title: text('title').notNull(),
    estimateSeconds: integer('estimate_seconds').notNull(),
    loopCount: integer('loop_count').notNull(),
    waitForDone: boolean('wait_for_done').notNull(),
    announcesStart: boolean('announces_start').notNull().default(true),
    runsInBackground: boolean('runs_in_background').notNull().default(false),
    ...createMusicColumns(),
    musicTrackId: uuid('music_track_id').references(() => track.id),
    status: text('status').$type<StepStatus>().notNull(),
    timeSpentSeconds: integer('time_spent_seconds'),
    elapsedSeconds: integer('elapsed_seconds'),
    finishedOuterRounds: integer('finished_outer_rounds').notNull().default(0),
    finishedRounds: integer('finished_rounds').notNull().default(0),
    finishedLoops: integer('finished_loops').notNull().default(0),
  },
  table => [
    check('step_title_is_nonblank', sql`${table.title} <> ''`),
    check('step_estimate_is_positive', sql`${table.estimateSeconds} > 0`),
    check('step_loop_count_is_in_range', sql`${table.loopCount} BETWEEN 1 AND 999`),
    createKnownValueCheck('step_status_is_known', table.status, stepStatusSchema.options),
    createKnownValueCheck('step_music_type_is_known', table.musicType, stepMusicTypes),
    check(
      'step_music_playlist_is_set',
      hasColumnOnlyFor(table.musicPlaylistId, { column: table.musicType, value: 'playlist' })
    ),
    check(
      'step_music_track_is_set',
      hasColumnOnlyFor(table.musicTrackId, { column: table.musicType, value: 'track' })
    ),
    check('step_time_spent_is_positive', sql`${table.timeSpentSeconds} > 0`),
    check('step_elapsed_is_not_negative', sql`${table.elapsedSeconds} >= 0`),
    check('step_finished_outer_rounds_is_in_range', sql`${table.finishedOuterRounds} >= 0`),
    check('step_finished_rounds_is_in_range', sql`${table.finishedRounds} >= 0`),
    check('step_finished_loops_is_in_range', sql`${table.finishedLoops} >= 0`),
    unique('step_task_id_position_unique').on(table.taskId, table.position),
    index('step_user_id_index').on(table.userId),
    index('step_group_id_index').on(table.groupId),
    index('step_music_playlist_id_index').on(table.musicPlaylistId),
    index('step_music_track_id_index').on(table.musicTrackId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
