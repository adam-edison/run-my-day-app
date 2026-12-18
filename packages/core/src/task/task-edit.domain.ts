import type { Step, Task } from './task.domain';
import type { StepGroupRequest, StepRequest } from './task-request.domain';

export type StepEdit = Omit<StepRequest, 'groupId'> &
  Pick<Step, 'loopCount' | 'waitForDone'> & { groupId?: string | null };

export type StepUpdate = StepEdit & Pick<Step, 'status' | 'timeSpentSeconds'>;

export type EstimatedStep = Pick<Step, 'estimateSeconds' | 'loopCount'> & {
  groupId?: string | null;
};

export interface EstimatedStepGroup {
  id: string;
  loopCount: number;
}

export type TaskEdit = Pick<Task, 'title' | 'priority' | 'notes' | 'due' | 'repeat'> & {
  groups: StepGroupRequest[];
  steps: StepEdit[];
};
