import type { ViewLimit } from '@run-my-day/core/block';
import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';
import { routine } from '../routine/routine.schema';
import { taskView } from '../task-view/task-view.schema';
import { block } from './block.schema';

const limitUnits: ViewLimit['unit'][] = ['tasks', 'steps', 'minutes'];

export const blockEntry = pgTable(
  'block_entry',
  {
    ...createSharedColumns(),
    blockId: uuid('block_id')
      .notNull()
      .references(() => block.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    kind: text('kind').$type<'routine' | 'view'>().notNull(),
    routineId: uuid('routine_id').references(() => routine.id, { onDelete: 'cascade' }),
    taskViewId: uuid('task_view_id').references(() => taskView.id, { onDelete: 'cascade' }),
    limitUnit: text('limit_unit').$type<ViewLimit['unit']>(),
    limitCount: integer('limit_count'),
  },
  table => [
    unique('block_entry_block_id_position_unique').on(table.blockId, table.position),
    index('block_entry_routine_id_index').on(table.routineId),
    index('block_entry_task_view_id_index').on(table.taskViewId),
    index('block_entry_user_id_index').on(table.userId),
    createKnownValueCheck('block_entry_kind_is_known', table.kind, ['routine', 'view']),
    createKnownValueCheck('block_entry_limit_unit_is_known', table.limitUnit, limitUnits),
    check(
      'block_entry_routine_has_only_a_routine',
      sql`(${table.kind} = 'routine') = (${table.routineId} is not null) and (${table.kind} = 'view' or num_nonnulls(${table.taskViewId}, ${table.limitUnit}) = 0)`
    ),
    check(
      'block_entry_limit_is_complete',
      sql`num_nonnulls(${table.limitUnit}, ${table.limitCount}) in (0, 2) and coalesce(${table.limitCount}, 1) >= 1`
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
