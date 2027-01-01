import type { DefaultSoundSettings } from '@run-my-day/core/announcement';
import type { Block } from '@run-my-day/core/block';
import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Label } from '@run-my-day/core/label';
import type { OwnSound } from '@run-my-day/core/own-sound';
import type { Playlist, PlaylistTrack } from '@run-my-day/core/playlist';
import type { SavedRoutine } from '@run-my-day/core/routine';
import type { BackgroundTask, EventMemory, SavedRun } from '@run-my-day/core/routine-run';
import type { OutboxChange } from '@run-my-day/core/sync';
import type { RunningDevice } from '@run-my-day/core/running-device';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import type { ListSingleValue } from '@run-my-day/core/list-query';
import { customType, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const comparedValue = customType<{ data: ListSingleValue; driverData: string | number | null }>({
  dataType: () => 'blob',
  toDriver: value => (typeof value === 'boolean' ? Number(value) : value),
});

const soundBytes = customType<{
  data: Uint8Array<ArrayBuffer>;
  driverData: Uint8Array<ArrayBuffer>;
}>({
  dataType: () => 'blob',
});

export const deviceTask = sqliteTable(
  'task',
  {
    id: text('id').primaryKey(),
    position: integer('position').notNull(),
    task: text('task', { mode: 'json' }).$type<Task>().notNull(),
  },
  table => [index('task_position').on(table.position)]
);

export const deviceTaskValues = sqliteTable(
  'task_values',
  {
    id: text('id').primaryKey(),
    searchText: text('search_text').notNull(),
    staleAfter: text('stale_after'),
    speechTexts: text('speech_texts', { mode: 'json' }).$type<string[]>().notNull().default([]),
    title: comparedValue('title'),
    titleOrder: comparedValue('title_order'),
    status: comparedValue('status'),
    statusOrder: comparedValue('status_order'),
    priority: comparedValue('priority'),
    priorityOrder: comparedValue('priority_order'),
    category: comparedValue('category'),
    tags: comparedValue('tags'),
    due: comparedValue('due'),
    dueOrder: comparedValue('due_order'),
    repeat: comparedValue('repeat'),
    repeatOrder: comparedValue('repeat_order'),
    estimate: comparedValue('estimate'),
    estimateOrder: comparedValue('estimate_order'),
    steps: comparedValue('steps'),
    stepsOrder: comparedValue('steps_order'),
    createdAt: comparedValue('created_at'),
    createdAtOrder: comparedValue('created_at_order'),
  },
  table => [index('task_values_title_order').on(table.titleOrder)]
);

export const deviceTaskValuesMoment = sqliteTable('task_values_moment', {
  id: integer('id').primaryKey(),
  settings: text('settings').notNull(),
  today: text('today').notNull(),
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

export const devicePlaylist = sqliteTable('playlist', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  playlist: text('playlist', { mode: 'json' }).$type<Playlist>().notNull(),
});

export const deviceBlock = sqliteTable('block', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  block: text('block', { mode: 'json' }).$type<Block>().notNull(),
});

export const devicePlayedTrack = sqliteTable('played_track', {
  key: text('key').primaryKey(),
  track: text('track', { mode: 'json' }).$type<PlaylistTrack>().notNull(),
  playCount: integer('play_count').notNull(),
  lastPlayedAt: text('last_played_at').notNull(),
});

export const deviceLabel = sqliteTable('label', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  label: text('label', { mode: 'json' }).$type<Label>().notNull(),
});

export const deviceDayAndTimeVersion = sqliteTable('day_and_time_version', {
  position: integer('position').primaryKey(),
  version: text('version', { mode: 'json' }).$type<DayAndTimeVersion>().notNull(),
});

export const deviceDefaultSound = sqliteTable('default_sound', {
  id: integer('id').primaryKey(),
  settings: text('settings', { mode: 'json' }).$type<DefaultSoundSettings>().notNull(),
});

export const deviceAnnouncementVolume = sqliteTable('announcement_volume', {
  id: integer('id').primaryKey(),
  voice: integer('voice').notNull().default(100),
  defaultSound: integer('default_sound').notNull().default(100),
});

export const deviceOwnSound = sqliteTable('own_sound', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  milliseconds: integer('milliseconds').notNull(),
  isUsed: integer('is_used', { mode: 'boolean' }).notNull(),
});

export const deviceOwnSoundPart = sqliteTable('own_sound_part', {
  position: integer('position').primaryKey(),
  bytes: soundBytes('bytes').notNull(),
});

export const deviceSound = sqliteTable('sound', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  sound: text('sound', { mode: 'json' }).$type<OwnSound>().notNull(),
});

export const deviceSoundFile = sqliteTable('sound_file', {
  id: text('id').primaryKey(),
  milliseconds: integer('milliseconds').notNull(),
});

export const deviceSoundFilePart = sqliteTable(
  'sound_file_part',
  {
    soundId: text('sound_id').notNull(),
    position: integer('position').notNull(),
    bytes: soundBytes('bytes').notNull(),
  },
  table => [primaryKey({ columns: [table.soundId, table.position] })]
);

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

export const deviceRunItem = sqliteTable(
  'routine_run_item',
  {
    runId: text('run_id').notNull(),
    list: text('list').notNull(),
    position: integer('position').notNull(),
    item: text('item', { mode: 'json' }).$type<unknown>().notNull(),
  },
  table => [primaryKey({ columns: [table.runId, table.list, table.position] })]
);

export const deviceRunningDevice = sqliteTable('running_device', {
  id: integer('id').primaryKey(),
  deviceId: text('device_id').notNull(),
  takenAt: integer('taken_at').notNull(),
  savedAt: integer('saved_at').notNull(),
  earlyStepEnds: text('early_step_ends', { mode: 'json' })
    .$type<RunningDevice['earlyStepEnds']>()
    .notNull()
    .default([]),
  elsewhere: text('elsewhere', { mode: 'json' }).$type<
    Pick<RunningDevice, 'deviceId' | 'takenAt' | 'savedAt'>
  >(),
});

export const deviceBackgroundTasks = sqliteTable('background_tasks', {
  id: integer('id').primaryKey(),
  tasks: text('tasks', { mode: 'json' }).$type<BackgroundTask[]>().notNull(),
});

export const deviceEventMemory = sqliteTable('event_memory', {
  id: integer('id').primaryKey(),
  memory: text('memory', { mode: 'json' }).$type<EventMemory>().notNull(),
});

export const deviceAppVersion = sqliteTable('app_version', {
  id: integer('id').primaryKey(),
  version: text('version').notNull(),
});

export const deviceLoad = sqliteTable('device_load', {
  id: integer('id').primaryKey(),
  loadedAt: text('loaded_at').notNull(),
  hasTaskViews: integer('has_task_views', { mode: 'boolean' }).notNull().default(false),
  hasPlaylists: integer('has_playlists', { mode: 'boolean' }).notNull().default(false),
  hasBlocks: integer('has_blocks', { mode: 'boolean' }).notNull().default(false),
  hasLabels: integer('has_labels', { mode: 'boolean' }).notNull().default(false),
  hasOwnSounds: integer('has_own_sounds', { mode: 'boolean' }).notNull().default(false),
});
