import { z } from 'zod';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import type { Label } from '../label/label.domain';
import { routineSchema } from '../routine/routine.domain';
import type { RoutineMembers } from '../routine/routine-views.domain';
import {
  type RunRoutine,
  runRoutineSchema,
  type RunStep,
  runStepSchema,
} from '../routine-run/run-step.domain';
import { taskViewSchema } from '../task-view/task-view.domain';
import type { SkippedTask } from '../skipped-task/skipped-task.domain';
import type { Task } from '../task/task.domain';

const countSchema = z.int().nonnegative();

const secondsSchema = z.number().nonnegative();

const taskIdSchema = z.string();

const taskIdsSchema = z.array(taskIdSchema);

const runRoutinesSchema = z.array(runRoutineSchema).default([]);

const plannedRoutineSchema = z.strictObject({
  id: z.string(),
  routine: routineSchema,
  routines: runRoutinesSchema,
});

const plannedViewSchema = z.strictObject({
  id: z.string(),
  viewKey: z.string(),
  name: z.string().optional(),
  query: taskViewSchema
    .pick({ filter: true, sorts: true, manualOrder: true })
    .partial({ manualOrder: true }),
  limit: taskViewSchema.shape.limit,
  routines: runRoutinesSchema,
});

const plannedEntrySchema = z.union([plannedRoutineSchema, plannedViewSchema]);

export const blockPlanSchema = z.strictObject({
  isRepeating: z.boolean(),
  entries: z.array(plannedEntrySchema),
});

const entryRunSchema = z.strictObject({
  steps: z.array(runStepSchema),
  taskIds: taskIdsSchema,
  stepCount: countSchema,
  playedSeconds: secondsSchema,
});

const skippedLoopSchema = z.strictObject({ taskId: z.string(), stepId: z.string() });

const stoppedTaskSchema = z.strictObject({
  viewKey: z.string(),
  taskId: z.string(),
  entryKey: z.string(),
});

export const blockProgressSchema = z.strictObject({
  position: countSchema,
  hasPassPlayed: z.boolean(),
  playCount: countSchema,
  passCount: countSchema.default(0),
  entryRun: entryRunSchema.nullable(),
  completedTaskIds: taskIdsSchema,
  outTaskIds: taskIdsSchema,
  skippedLoops: z.array(skippedLoopSchema),
  stoppedTasks: z.array(stoppedTaskSchema),
});

export const blockPlaySchema = z.strictObject({
  plan: blockPlanSchema,
  progress: blockProgressSchema,
});

export type PlannedRoutine = z.infer<typeof plannedRoutineSchema>;

export type PlannedView = z.infer<typeof plannedViewSchema>;

export type PlannedEntry = z.infer<typeof plannedEntrySchema>;

export type BlockPlan = z.infer<typeof blockPlanSchema>;

export type EntryRun = z.infer<typeof entryRunSchema>;

export type SkippedLoop = z.infer<typeof skippedLoopSchema>;

export type BlockProgress = z.infer<typeof blockProgressSchema>;

export type BlockPlay = z.infer<typeof blockPlaySchema>;

export interface BlockLists {
  tasks: Task[];
  members: RoutineMembers;
  skippedTasks: ReadonlyMap<string, SkippedTask>;
  labels: Label[];
  history: DayAndTimeHistory;
  now: string;
}

export interface PlanPlace {
  id: string;
  routines: RunRoutine[];
}

export type TaskLists = Pick<BlockLists, 'tasks'>;

export type RoutineLists = Pick<BlockLists, 'tasks' | 'history' | 'now'>;

export interface BlockMoment extends BlockLists {
  viewTasks: ReadonlyMap<string, Task[]>;
}

export type NextStep =
  | { type: 'step'; step: RunStep; progress: BlockProgress }
  | { type: 'over'; progress: BlockProgress };

export interface StepAhead {
  step: RunStep;
  openSteps: RunStep[];
}

export interface PassAhead {
  steps: StepAhead[];
  progress: BlockProgress;
  moment: BlockMoment;
}

export interface PlayedStep {
  outcome: 'done' | 'skipped';
  playedSeconds: number;
}

export interface RunStops {
  blockEndsAt: number | null;
  bufferMinutes: number;
  nextBlockStartsAt: number | null;
}

export interface BlockLength {
  startsAt: number;
  endsAt: number;
  bufferMinutes: number;
}
