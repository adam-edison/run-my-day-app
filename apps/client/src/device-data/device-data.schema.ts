import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { SavedRoutine } from '@run-my-day/core/routine';
import type { SavedRun } from '@run-my-day/core/routine-run';
import type { OutboxChange } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const deviceTask = sqliteTable('task', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  task: text('task', { mode: 'json' }).$type<Task>().notNull(),
});

export const deviceRoutine = sqliteTable('routine', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  routine: text('routine', { mode: 'json' }).$type<SavedRoutine>().notNull(),
});

export const deviceTaskView = sqliteTable('task_view', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  taskView: text('task_view', { mode: 'json' }).$type<TaskView>().notNull(),
});

export const deviceDayAndTimeVersion = sqliteTable('day_and_time_version', {
  position: integer('position').primaryKey(),
  version: text('version', { mode: 'json' }).$type<DayAndTimeVersion>().notNull(),
});

export const deviceCalendarRead = sqliteTable('calendar_read', {
  id: integer('id').primaryKey(),
  read: text('read', { mode: 'json' }).$type<CalendarEventsRead>().notNull(),
});

export const outboxEntry = sqliteTable('outbox_entry', {
  sequence: integer('sequence').primaryKey({ autoIncrement: true }),
  id: text('id').notNull().unique(),
  change: text('change', { mode: 'json' }).$type<OutboxChange>().notNull(),
  refusal: text('refusal'),
});

export const deviceRun = sqliteTable('routine_run', {
  id: text('id').primaryKey(),
  run: text('run', { mode: 'json' }).$type<SavedRun>().notNull(),
});

export const deviceAppVersion = sqliteTable('app_version', {
  id: integer('id').primaryKey(),
  version: text('version').notNull(),
});

export const deviceLoad = sqliteTable('device_load', {
  id: integer('id').primaryKey(),
  loadedAt: text('loaded_at').notNull(),
  hasTaskViews: integer('has_task_views', { mode: 'boolean' }).notNull().default(false),
});
