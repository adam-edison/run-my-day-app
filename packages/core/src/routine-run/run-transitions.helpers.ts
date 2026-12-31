import { and } from 'xstate';

import { backgroundStepLeft } from './run-background.helpers';
import { catchUpTransitions } from './run-catch-up.helpers';
import { isRunGoing } from './run-going.helpers';

export const runTransitions = {
  tasksPlaced: { guard: isRunGoing, actions: ['placeTasks', 'saveRun'] },
  calendarFollowed: {
    guard: and([isRunGoing, 'isCalendarNews']),
    actions: ['followCalendar', 'planSteps', 'saveRun'],
  },
  blockEnded: [
    { guard: and([isRunGoing, 'isStepOverBeforeBlockEnd']), actions: 'followBlockEnd' },
    {
      guard: isRunGoing,
      target: '.stopped',
      actions: ['endBlock', 'stopInnerRuns', 'saveRun'],
    },
  ],
  stopConfirmed: {
    guard: and([isRunGoing, 'isStoppable']),
    target: '.stopped',
    actions: ['stopStep', 'stopInnerRuns'],
  },
} as const;

export const advancingState = {
  entry: ['planSteps', 'followInnerRuns'],
  always: [
    ...catchUpTransitions,
    backgroundStepLeft,
    { guard: 'isWaitingForTask', target: 'waiting' },
    { guard: 'isTaskStopped', target: 'stopped' },
    { guard: 'isRunOver', target: 'complete', actions: 'stopInnerRuns' },
    { guard: 'isPaused', target: 'paused' },
    { target: 'running', actions: ['startStep', 'followInnerRuns', 'saveRun'] },
  ],
} as const;
