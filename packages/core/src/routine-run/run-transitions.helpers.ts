import { and } from 'xstate';

import { backgroundStepLeft } from './run-background.helpers';
import { isRunGoing } from './run-going.helpers';

export const runTransitions = {
  tasksPlaced: [
    {
      guard: and([isRunGoing, 'isStepHeld']),
      target: '.advancing',
      actions: ['placeTasks', 'releaseStep', 'saveRun'],
    },
    { guard: isRunGoing, actions: ['placeTasks', 'saveRun'] },
  ],
  calendarFollowed: [
    {
      guard: and([isRunGoing, 'isStepHeld']),
      target: '.advancing',
      actions: ['followCalendar', 'releaseStep', 'saveRun'],
    },
    { guard: isRunGoing, actions: ['followCalendar', 'planSteps', 'saveRun'] },
  ],
  blockEnded: {
    guard: isRunGoing,
    target: '.stopped',
    actions: ['endBlock', 'stopInnerRuns', 'saveRun'],
  },
  stopConfirmed: {
    guard: and([isRunGoing, 'isStoppable']),
    target: '.stopped',
    actions: ['stopStep', 'stopInnerRuns'],
  },
} as const;

export const advancingState = {
  entry: ['planSteps', 'followInnerRuns'],
  always: [
    backgroundStepLeft,
    { guard: 'isWaitingForTask', target: 'waiting' },
    { guard: 'isTaskStopped', target: 'stopped' },
    { guard: 'isRunOver', target: 'complete', actions: 'stopInnerRuns' },
    { guard: 'isPaused', target: 'paused' },
    { guard: 'isStepBlocked', target: 'notFitting' },
    { target: 'running', actions: ['startStep', 'followInnerRuns'] },
  ],
} as const;
