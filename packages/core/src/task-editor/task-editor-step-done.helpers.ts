import { assertEvent } from 'xstate';

import type {
  MarkStepDoneRequest,
  StepIdRequest,
  StepStatus,
  Task,
  TaskIdRequest,
} from '../task/task.domain';
import type { TaskDraft, TaskEditorContext, TaskEditorPieceInput } from './task-editor.domain';

export function toStepMarkedDoneContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, ['stepMarkedDone', 'taskCompleted', 'stepReopened']);
  const { task } = event;
  const draft = toDraftWithSavedProgress(context, task);
  return { draft, savedStatus: task.status, rejection: null };
}

export function toDraftWithSavedProgress(context: TaskEditorContext, task: Task): TaskDraft {
  const { draft, savedStatus } = context;
  const status = draft.status === savedStatus ? task.status : draft.status;
  const savedEntries = task.steps.map(step => [step.id, step.status] as const);
  const savedStatuses = new Map(savedEntries);
  return { ...withStepStatuses(draft, savedStatuses), status };
}

export function keepCurrentProgress(restored: TaskDraft, current: TaskDraft): TaskDraft {
  const status = current.status === 'done' ? current.status : restored.status;
  const currentEntries = current.steps.map(step => [step.key, step.status] as const);
  const currentStatuses = new Map(currentEntries);
  return { ...withStepStatuses(restored, currentStatuses), status };
}

export const stepDoneRegion = {
  initial: 'idle',
  states: {
    idle: {
      on: {
        stepDoneConfirmed: { guard: 'isSaved', target: 'marking', actions: 'clearErrors' },
        taskCompleteConfirmed: { guard: 'isSaved', target: 'completing', actions: 'clearErrors' },
        stepReopenRequested: { guard: 'isSaved', target: 'reopening', actions: 'clearErrors' },
      },
    },
    marking: {
      invoke: { src: 'markStepDone', input: readStepDoneRequest },
      on: {
        stepMarkedDone: { target: 'idle', actions: 'recordStepMarkedDone' },
        markRefused: { target: 'idle', actions: 'recordRefusal' },
        markUnconfirmed: { target: 'idle', actions: 'recordStepDoneUnconfirmed' },
      },
    },
    reopening: {
      invoke: { src: 'reopenStep', input: readReopenRequest },
      on: {
        stepReopened: { target: 'idle', actions: 'recordStepMarkedDone' },
        reopenRefused: { target: 'idle', actions: 'recordRefusal' },
        reopenUnconfirmed: { target: 'idle', actions: 'recordReopenUnconfirmed' },
      },
    },
    completing: {
      invoke: { src: 'completeTask', input: readCompleteRequest },
      on: {
        taskCompleted: { target: 'idle', actions: 'recordStepMarkedDone' },
        completeRefused: { target: 'idle', actions: 'recordRefusal' },
        completeUnconfirmed: { target: 'idle', actions: 'recordCompleteUnconfirmed' },
      },
    },
  },
} as const;

function readStepDoneRequest({ context, event }: TaskEditorPieceInput): MarkStepDoneRequest {
  assertEvent(event, 'stepDoneConfirmed');
  const { stepId, timeSpentSeconds } = event;
  return { id: context.taskId, stepId, timeSpentSeconds };
}

function withStepStatuses(draft: TaskDraft, statuses: Map<string, StepStatus>): TaskDraft {
  const steps = draft.steps.map(step => ({
    ...step,
    status: statuses.get(step.key) ?? step.status,
  }));
  return { ...draft, steps };
}

function readReopenRequest({ context, event }: TaskEditorPieceInput): StepIdRequest {
  assertEvent(event, 'stepReopenRequested');
  return { id: context.taskId, stepId: event.stepId };
}

function readCompleteRequest({ context }: TaskEditorPieceInput): TaskIdRequest {
  return { id: context.taskId };
}
