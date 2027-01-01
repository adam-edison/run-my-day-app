import { z } from 'zod';

import { announcementMusicFields } from '../run-music/announcement-music.domain';
import { routineMusicSchema, stepMusicSchema } from '../run-music/music-setting.domain';
import { startSoundSchema } from '../task/start-sound.domain';
import { runSourceSchema } from './run-source.domain';

const countSchema = z.int().nonnegative();

const secondsSchema = z.number().nonnegative();

const stepIdSchema = z.string();

const runGroupSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  roundNumber: countSchema,
  roundCount: countSchema,
  estimateSeconds: secondsSchema,
});

export const routineSettingFields = {
  announcesStart: z.boolean().optional(),
  announcesEnd: z.boolean().optional(),
  music: routineMusicSchema.optional(),
  ...announcementMusicFields,
};

export const runRoutineSchema = z.strictObject({
  key: z.string(),
  name: z.string(),
  routineId: z.string().optional(),
  runId: z.string().optional(),
  isInBlock: z.boolean().optional(),
  ...routineSettingFields,
});

export const taskOriginSchema = z.strictObject({
  runId: z.string(),
  source: runSourceSchema,
  name: z.string(),
  position: countSchema,
});

const taskReturnSchema = z.strictObject({
  origin: taskOriginSchema,
  skippedStepIds: z.array(stepIdSchema),
});

export const runStepSchema = z.strictObject({
  entryKey: z.string(),
  routines: z.array(runRoutineSchema),
  viewName: z.string().optional(),
  taskId: z.string(),
  taskTitle: z.string(),
  completionCount: countSchema,
  stepId: z.string(),
  stepTitle: z.string(),
  estimateSeconds: secondsSchema,
  elapsedSeconds: secondsSchema.optional(),
  viewSecondsLeft: secondsSchema.optional(),
  stoppedAfterSeconds: secondsSchema.optional(),
  waitForDone: z.boolean(),
  runsInBackground: z.boolean().optional(),
  loopNumber: countSchema,
  loopCount: countSchema,
  groups: z.array(runGroupSchema),
  announcesStart: z.boolean().optional(),
  startSounds: z.array(startSoundSchema).optional(),
  announcesResuming: z.boolean().optional(),
  music: stepMusicSchema.optional(),
  isResumed: z.boolean().optional(),
  returned: taskReturnSchema.optional(),
});

export type RunGroup = z.infer<typeof runGroupSchema>;

export type RunRoutine = z.infer<typeof runRoutineSchema>;

export type TaskOrigin = z.infer<typeof taskOriginSchema>;

export type RunStep = z.infer<typeof runStepSchema>;
