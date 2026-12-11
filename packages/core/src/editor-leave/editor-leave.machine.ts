export const confirmingLeaveState = {
  on: {
    leaveCanceled: 'ready',
    changesDiscarded: 'done',
    submitted: [
      { guard: 'requestInvalid', target: 'ready', actions: 'recordRequestErrors' },
      { target: 'saving', actions: 'recordRequest' },
    ],
  },
} as const;
