import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { StepProgress } from './step-loops.domain';
import type { Step, Task } from './task.domain';
import type { StepGroupRequest, StepRequest } from './step-request.domain';

export type StepEdit = Omit<StepRequest, 'groupId'> &
  Pick<Step, 'loopCount' | 'waitForDone' | 'runsInBackground'> & { groupId?: string | null };

export type StepUpdate = Omit<StepEdit, 'progress'> & StepProgress;

export type EstimatedStep = Pick<Step, 'estimateSeconds' | 'loopCount'> & {
  groupId?: string | null;
};

export interface EstimatedStepGroup {
  id: string;
  loopCount: number;
  parentGroupId?: string | null | undefined;
}

export type CompletionRecord = Pick<
  Task,
  'lastCompletedAt' | 'completionCount' | 'postponeCount' | 'statusBeforeDone'
>;

export type TaskCompletionState = CompletionRecord & Pick<Task, 'status'>;

export type DoneState = Pick<Task, 'status' | 'statusBeforeDone'> & {
  steps: Pick<Step, 'status'>[];
};

export type TaskEdit = Pick<
  Task,
  | 'title'
  | 'priority'
  | 'categoryId'
  | 'tagIds'
  | 'notes'
  | 'announcesResuming'
  | 'extraCompletions'
  | 'due'
  | 'repeat'
> & {
  groups: StepGroupRequest[];
  steps: StepEdit[];
};

export type TaskUpdate = Pick<
  Task,
  | 'id'
  | 'title'
  | 'status'
  | 'priority'
  | 'categoryId'
  | 'tagIds'
  | 'notes'
  | 'announcesResuming'
  | 'extraCompletions'
  | 'due'
  | 'repeat'
> &
  CompletionRecord & {
    groups: StepGroupRequest[];
    steps: StepUpdate[];
    removedRepeat?: Task['repeat'];
  };

export type TaskEditRefusal = 'taskLocked' | 'doneStepLocked' | 'endCountBelowCompletions';

export type TaskUpdateResult =
  | {
      type: 'update';
      update: TaskUpdate;
      edit: TaskEdit;
      postponeCount: Task['postponeCount'];
    }
  | { type: 'refused'; refusal: TaskEditRefusal };

export interface TaskUpdateMoment {
  previousRepeat: Task['repeat'];
  history: DayAndTimeVersion[];
  now: string;
}
