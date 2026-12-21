import { fireEvent, screen } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task list rows', () => {
  it('shows each task status, and shows Done and Canceled tasks only when the switch is on', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'started' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Paint the bedroom',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Paint the bedroom',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'done' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Buy stamps',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Buy stamps',
            estimateSeconds: 1200,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'done' as const,
            timeSpentSeconds: 2100,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'canceled' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Book car service',
        groups: [],
        steps: [
          {
            id: 's3',
            title: 'Book car service',
            estimateSeconds: 900,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    const shownLinks = await screen.findAllByRole('link');
    expect(shownLinks).toHaveLength(1);
    expect(shownLinks[0]).toHaveAccessibleName('Paint the bedroom');
    expect(screen.getByLabelText('Started')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Done')).toBeNull();
    expect(screen.queryByLabelText('Canceled')).toBeNull();

    const doneAndCanceledSwitch = screen.getByRole('switch', {
      name: 'Show Done and Canceled tasks',
    });
    await fireEvent(doneAndCanceledSwitch, 'valueChange', true);

    const allLinks = screen.getAllByRole('link');
    expect(allLinks).toHaveLength(3);
    expect(allLinks[0]).toHaveAccessibleName('Paint the bedroom');
    expect(allLinks[1]).toHaveAccessibleName('Buy stamps');
    expect(allLinks[2]).toHaveAccessibleName('Book car service');
    expect(screen.getByLabelText('Done')).toBeOnTheScreen();
    expect(screen.getByLabelText('Canceled')).toBeOnTheScreen();
  });

  it('says every task is Done, Canceled, or Archived when the switch hides them all', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'done' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Buy stamps',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Buy stamps',
            estimateSeconds: 1200,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'done' as const,
            timeSpentSeconds: 2100,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    expect(await screen.findByText('Every task is Done, Canceled, or Archived.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Buy stamps' })).toBeNull();
  });

  it('says every task is Done, Canceled, or Archived when the only task is archived', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'c',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'archived' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Old report',
        groups: [],
        steps: [
          {
            id: 's3',
            title: 'Old report',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    expect(await screen.findByText('Every task is Done, Canceled, or Archived.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Old report' })).toBeNull();
  });
});
