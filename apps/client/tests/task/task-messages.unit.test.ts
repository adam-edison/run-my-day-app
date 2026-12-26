import { describe, expect, it } from 'vitest';

import { toTaskRowLabel } from '../../src/task/task.messages';

describe('the name of a task row', () => {
  it.each([
    { dueText: null, dueStatus: null, name: 'Pay rent' },
    { dueText: 'Tomorrow 09:00', dueStatus: 'dueLater', name: 'Pay rent, Tomorrow 09:00' },
    { dueText: 'Wed', dueStatus: 'overdue', name: 'Pay rent, Wed, overdue' },
  ] as const)('is "$name" for the due text $dueText', ({ dueText, dueStatus, name }) => {
    const label = toTaskRowLabel({ title: 'Pay rent', dueText, dueStatus });

    expect(label).toBe(name);
  });
});
