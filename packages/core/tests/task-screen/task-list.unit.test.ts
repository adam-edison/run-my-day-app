import { describe, expect, it } from 'vitest';

import { toShownTasks } from '../../src/task-screen/task-list.helpers';

describe('shown tasks', () => {
  it('hides Inbox, Done, and Canceled tasks', () => {
    const tasks = [
      { title: 'Call the dentist', status: 'inbox' as const },
      { title: 'Paint the bedroom', status: 'backlog' as const },
      { title: 'Pay rent', status: 'ready' as const },
      { title: 'Clean kitchen', status: 'started' as const },
      { title: 'Buy stamps', status: 'done' as const },
      { title: 'Book car service', status: 'canceled' as const },
    ];

    expect(toShownTasks(tasks, false).map(task => task.title)).toEqual([
      'Paint the bedroom',
      'Pay rent',
      'Clean kitchen',
    ]);
  });

  it('shows Done and Canceled tasks, but not Inbox tasks, when the switch is on', () => {
    const tasks = [
      { title: 'Call the dentist', status: 'inbox' as const },
      { title: 'Pay rent', status: 'ready' as const },
      { title: 'Buy stamps', status: 'done' as const },
      { title: 'Book car service', status: 'canceled' as const },
    ];

    expect(toShownTasks(tasks, true).map(task => task.title)).toEqual([
      'Pay rent',
      'Buy stamps',
      'Book car service',
    ]);
  });
});
