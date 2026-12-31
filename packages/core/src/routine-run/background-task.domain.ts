import { z } from 'zod';

import { stepExtensionSchema, stepRunRecordSchema } from './run-record.domain';
import { type RunStep, runStepSchema, taskOriginSchema } from './run-step.domain';
import { stepSaveSchema } from './run-save.domain';

const momentSchema = z.int();

const stepIdSchema = z.string();

const backgroundStepEndSchema = z.strictObject({
  endedAt: momentSchema,
  stepRun: stepRunRecordSchema,
  extensions: z.array(stepExtensionSchema),
  save: stepSaveSchema.optional(),
});

export const backgroundTaskSchema = z.strictObject({
  id: z.string(),
  hostRunId: z.string(),
  origin: taskOriginSchema,
  timeZone: z.string(),
  steps: z.array(runStepSchema),
  currentIndex: z.int().nonnegative(),
  startedAt: momentSchema,
  extendedMilliseconds: z.int().nonnegative(),
  extensions: z.array(stepExtensionSchema),
  endedAt: momentSchema.nullable(),
  ends: z.array(backgroundStepEndSchema),
  skippedStepIds: z.array(stepIdSchema),
});

export type BackgroundStepEnd = z.infer<typeof backgroundStepEndSchema>;

export type BackgroundTask = z.infer<typeof backgroundTaskSchema>;

export type BackgroundStop =
  | { type: 'backgroundDone' | 'backgroundSkipped'; id: string; stepIndex: number }
  | { type: 'backgroundTaskSkipped'; id: string };

export interface BackgroundStepStop {
  outcome: 'done' | 'skipped';
  endedAt: number;
}

export interface TaskPlacement {
  ends: BackgroundStepEnd[];
  skippedSteps: RunStep[];
  skippedLaterSteps: RunStep[];
  returning: RunStep[];
  startsAt: number;
  awayTaskIds: string[];
  stoppedTaskIds: string[];
}

export interface BackgroundStep extends Pick<RunStep, 'taskId' | 'stepId'> {
  id: string;
  stepIndex: number;
  stepTitle: string;
  estimateSeconds: number;
  countsFrom: number;
  endsAt: number;
  nextSteps: RunStep[];
}

export interface StartedSteps {
  steps: RunStep[];
  currentIndex: number;
  isStepStarted?: boolean;
}
