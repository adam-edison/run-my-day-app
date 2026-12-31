import type { DefaultSoundName } from '@run-my-day/core/announcement';
import type { StartSound } from '@run-my-day/core/task';
import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core';

import { user } from '../database/authentication.schema';
import {
  createKnownValueCheck,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';
import { ownSound } from '../own-sound/own-sound.schema';
import { track } from '../playlist/track.schema';
import { step } from './step.schema';

const soundTypes: StartSound['type'][] = [
  'announcement',
  'vibration',
  'builtInSound',
  'ownSound',
  'track',
];

export const stepSound = pgTable(
  'step_sound',
  {
    stepId: uuid('step_id')
      .notNull()
      .references(() => step.id, { onDelete: 'cascade' }),
    id: uuid('id').notNull(),
    position: integer('position').notNull(),
    type: text('type').$type<StartSound['type']>().notNull(),
    builtInSound: text('built_in_sound').$type<DefaultSoundName>(),
    ownSoundId: uuid('own_sound_id').references(() => ownSound.id, { onDelete: 'cascade' }),
    trackId: uuid('track_id').references(() => track.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  table => [
    primaryKey({ columns: [table.stepId, table.id] }),
    createKnownValueCheck('step_sound_type_is_known', table.type, soundTypes),
    check(
      'step_sound_built_in_sound_fits_its_type',
      sql`(${table.type} = 'builtInSound') = (${table.builtInSound} is not null)`
    ),
    check(
      'step_sound_own_sound_fits_its_type',
      sql`(${table.type} = 'ownSound') = (${table.ownSoundId} is not null)`
    ),
    check(
      'step_sound_track_fits_its_type',
      sql`(${table.type} = 'track') = (${table.trackId} is not null)`
    ),
    index('step_sound_user_id_index').on(table.userId),
    index('step_sound_own_sound_id_index').on(table.ownSoundId),
    index('step_sound_track_id_index').on(table.trackId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
