import { describe, expect, it } from 'vitest';

import { toTaskRowLabel } from '../../src/task/task.messages';

describe('the name of a task row', () => {
  it.each([
    { dueText: null, dueStatus: null, timeText: null, name: 'Pay rent' },
    {
      dueText: 'Tomorrow 09:00',
      dueStatus: 'dueLater',
      timeText: null,
      name: 'Pay rent, Tomorrow 09:00',
    },
    { dueText: 'Wed', dueStatus: 'overdue', timeText: null, name: 'Pay rent, Wed, overdue' },
    {
      dueText: 'Wed',
      dueStatus: 'overdue',
      timeText: '10 min',
      name: 'Pay rent, Wed, overdue, 10 min',
    },
    { dueText: null, dueStatus: null, timeText: '10 min', name: 'Pay rent, 10 min' },
  ] as const)(
    'is "$name" for the due text $dueText and the time $timeText',
    ({ dueText, dueStatus, timeText, name }) => {
      const label = toTaskRowLabel({ title: 'Pay rent', dueText, dueStatus }, timeText);

      expect(label).toBe(name);
    }
  );
});
