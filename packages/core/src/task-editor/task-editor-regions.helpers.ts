import { isSaved } from './task-editor-autosave.helpers';
import { readStepDoneRequest } from './task-editor-step-done.helpers';

export const fieldChanges = {
  titleChanged: { actions: 'raiseChange' },
  statusChanged: { actions: 'raiseChange' },
  dueChanged: { actions: 'raiseChange' },
} as const;

export const stepDoneRegion = {
  initial: 'idle',
  states: {
    idle: {
      on: {
        stepDoneConfirmed: { guard: isSaved, target: 'marking', actions: 'clearErrors' },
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
  },
} as const;
