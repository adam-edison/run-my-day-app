import { or, stateIn } from 'xstate';

export const isRunGoing = or([
  stateIn({ active: { run: 'running' } }),
  stateIn({ active: { run: 'overtime' } }),
  stateIn({ active: { run: 'paused' } }),
  stateIn({ active: { run: 'waiting' } }),
]);

export const isRunEnded = or([
  stateIn({ active: { run: 'complete' } }),
  stateIn({ active: { run: 'stopped' } }),
]);
