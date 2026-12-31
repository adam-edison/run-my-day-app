import { and } from 'xstate';

import { resumedLater } from './run-catch-up.helpers';
import { pauseStates } from './run-pause.helpers';
import { skipTransitions } from './run-skip.helpers';
import { stoppedByView } from './run-view-stop.helpers';

const endedAtTimeUp = {
  guard: 'isTimeUp',
  target: 'advancing',
  actions: ['endStepAtTimeUp', 'saveRun'],
} as const;

const endedCountdown = [
  stoppedByView,
  { guard: 'hasTimeLeft', target: 'running', reenter: true },
  { guard: 'isWaitingForDone', target: 'overtime' },
  { target: 'advancing', actions: ['endStepAtTimeUp', 'saveRun'] },
] as const;

const stoppedLater = {
  guard: and(['isPausePlanned', 'isViewOver']),
  target: 'advancing',
  actions: ['stopStepOfView', 'saveRun', 'raiseResumed'],
} as const;

const extendedStep = [
  stoppedByView,
  endedAtTimeUp,
  { target: 'advancing', actions: ['extendStep', 'saveRun'] },
] as const;

export const overtimeState = {
  after: { viewTimeLeft: [stoppedByView, { target: 'overtime', reenter: true }] },
  on: {
    doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
    ...skipTransitions,
    paused: [stoppedByView, { target: 'paused', actions: ['pauseStep', 'saveRun'] }],
    extended: extendedStep,
  },
} as const;

export const runningState = {
  after: {
    stepTimeLeft: endedCountdown,
    viewTimeLeft: [stoppedByView, { target: 'running', reenter: true }],
  },
  on: {
    doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
    ...skipTransitions,
    paused: [stoppedByView, endedAtTimeUp, { target: 'paused', actions: ['pauseStep', 'saveRun'] }],
    resumed: [stoppedLater, resumedLater],
    extended: extendedStep,
  },
} as const;

export const pausedState = {
  initial: 'starting',
  states: pauseStates,
  on: {
    paused: [
      stoppedByView,
      endedAtTimeUp,
      { target: 'paused', reenter: true, actions: ['pauseStep', 'saveRun'] },
    ],
    doneConfirmed: { target: 'advancing', actions: ['endStepByDone', 'saveRun'] },
    ...skipTransitions,
    resumed: { target: 'advancing', actions: ['resumeStep', 'saveRun'] },
    extended: extendedStep,
  },
} as const;
