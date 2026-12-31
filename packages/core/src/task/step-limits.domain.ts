import { z } from 'zod';

export const maxStepEstimateSeconds = 24 * 60 * 60;

export const maxTaskEstimateSeconds = 24 * 60 * 60;

export const maxStepLoopCount = 999;

export const maxTimeSpentSeconds = 2_147_483_647;

export const defaultStepLoopCount = 1;

export const defaultStepWaitForDone = false;

export const defaultStepRunsInBackground = false;

export const fewerThanOneSecondMessage = 'Enter at least 1 second.';

export const fewerThanOneLoopMessage = 'Enter at least 1 loop.';

export const tooManyLoopsMessage = `A step can loop at most ${maxStepLoopCount} times.`;

export const stepTooLongMessage = 'A step can be at most 24 hours.';

export const taskTooLongMessage = 'A task can be at most 24 hours.';

export const groupTooLongMessage = 'A group can be at most 24 hours.';

export const timeSpentTooLongMessage = 'A time spent can be at most 2,147,483,647 seconds.';

export const repeatedStepMessage = 'Each step can appear once.';

export const stepNeededMessage = 'A task needs at least one step.';

export type StepLimitRefusal =
  'repeatedStep' | 'stepTooLong' | 'groupTooLong' | 'groupNestedTooDeep' | 'timeSpentTooLong';

export type TaskLimitRefusal = StepLimitRefusal | 'taskTooLong' | 'routineTooLong';

export const stepEstimateSecondsSchema = z
  .int()
  .min(1, fewerThanOneSecondMessage)
  .max(maxStepEstimateSeconds, stepTooLongMessage);

export const timeSpentSecondsSchema = z
  .int()
  .positive()
  .max(maxTimeSpentSeconds, timeSpentTooLongMessage)
  .nullable();

export const elapsedSecondsSchema = z.int().min(0).max(maxTimeSpentSeconds);

export const finishedLoopsSchema = z.int().min(0).max(maxStepLoopCount).default(0);

export const finishedOuterRoundsSchema = z.int().min(0).max(maxStepLoopCount).optional();

export const stepLoopCountSchema = z
  .int()
  .min(1, fewerThanOneLoopMessage)
  .max(maxStepLoopCount, tooManyLoopsMessage);
