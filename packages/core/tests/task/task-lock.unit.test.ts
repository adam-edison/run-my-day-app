import { describe, expect, it } from 'vitest';

import {
  isLockedStatus,
  isLockedTaskEdited,
  isTerminalStatus,
} from '../../src/task/task-lock.helpers';

describe('a Done or Canceled task cannot be edited, except its status', () => {
  it('refuses renaming the Done "Pay rent", and allows it once its status is back to Ready', () => {
    const payRent = {
      id: '1d2c3b4a-5f6e-4a7b-8c9d-0e1f2a3b4c5d',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Pay rent',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 300,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: null,
      repeat: null,
    };
    const renamed = {
      title: 'Pay March rent',
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
      due: null,
      repeat: null,
    };

    expect(isLockedTaskEdited(payRent, renamed)).toBe(true);
    expect(isLockedTaskEdited({ ...payRent, status: 'ready' }, renamed)).toBe(false);
  });

  it('refuses a due date for the Canceled "Call the bank", and allows its unchanged fields', () => {
    const callTheBank = {
      id: '2e3d4c5b-6a7f-4b8c-9d0e-1f2a3b4c5d6e',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Call the bank',
      status: 'canceled' as const,
      priority: 'high' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Call the bank',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: null,
      repeat: null,
    };
    const unchanged = {
      title: 'Call the bank',
      priority: 'high' as const,
      notes: '',
      steps: [
        {
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Call the bank',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
      due: null,
      repeat: null,
      groups: [],
    };
    const dueFriday = { ...unchanged, due: { date: '2026-12-18', time: null, isOptional: false } };

    expect(isLockedTaskEdited(callTheBank, dueFriday)).toBe(true);
    expect(isLockedTaskEdited(callTheBank, unchanged)).toBe(false);
    expect(isLockedTaskEdited({ ...callTheBank, status: 'ready' }, dueFriday)).toBe(false);
  });

  it('locks an Archived task the same way as a Done task, but not a Ready one', () => {
    expect(isLockedStatus('archived')).toBe(true);
    expect(isLockedStatus('done')).toBe(true);
    expect(isLockedStatus('canceled')).toBe(true);
    expect(isLockedStatus('ready')).toBe(false);
    expect(isTerminalStatus('archived')).toBe(false);
  });

  it('counts only Done and Canceled as terminal statuses', () => {
    expect(isTerminalStatus('done')).toBe(true);
    expect(isTerminalStatus('canceled')).toBe(true);
    expect(isTerminalStatus('inbox')).toBe(false);
    expect(isTerminalStatus('ready')).toBe(false);
    expect(isTerminalStatus('started')).toBe(false);
  });
});
