import { z } from 'zod';

import { stepMusicSchema } from '../run-music/music-setting.domain';
import { createRequiredTextSchemas } from './required-text.domain';
import { startSoundListSchema } from './start-sound.domain';
import {
  elapsedSecondsSchema,
  finishedLoopsSchema,
  finishedOuterRoundsSchema,
  stepEstimateSecondsSchema,
  stepLoopCountSchema,
  timeSpentSecondsSchema,
} from './step-limits.domain';
import {
  groupPositionSchema,
  parentGroupIdSchema,
  stepStatusSchema,
  taskTitleSchema,
} from './task.domain';

const stepGroupNameSchema = createRequiredTextSchemas('group name').request;

export const stepGroupRequestSchema = z.strictObject({
  id: z.uuid(),
  name: stepGroupNameSchema,
  loopCount: stepLoopCountSchema,
  position: groupPositionSchema,
  parentGroupId: parentGroupIdSchema,
});

export const progressShape = {
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
  elapsedSeconds: elapsedSecondsSchema.optional(),
  finishedOuterRounds: finishedOuterRoundsSchema,
  finishedRounds: finishedLoopsSchema,
  finishedLoops: finishedLoopsSchema,
};

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: stepEstimateSecondsSchema,
  loopCount: stepLoopCountSchema.optional(),
  waitForDone: z.boolean().optional(),
  announcesStart: z.boolean().optional(),
  startSounds: startSoundListSchema.optional(),
  music: stepMusicSchema.optional(),
  runsInBackground: z.boolean().optional(),
  groupId: z.uuid().nullable().optional(),
  progress: z.strictObject(progressShape).optional(),
});

export type StepRequest = z.infer<typeof stepRequestSchema>;
export type StepGroupRequest = z.infer<typeof stepGroupRequestSchema>;
