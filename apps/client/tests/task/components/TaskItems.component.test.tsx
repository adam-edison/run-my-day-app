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
        notes: '',
        priority: 'none' as const,
        status: 'backlog' as const,
        due: null,
        repeat: null,
        title: 'Paint the bedroom',
        steps: [
          {
            id: 's1',
            title: 'Paint the bedroom',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'done' as const,
        due: null,
        repeat: null,
        title: 'Buy stamps',
        steps: [
          {
            id: 's2',
            title: 'Buy stamps',
            estimateSeconds: 1200,
            status: 'done' as const,
            timeSpentSeconds: 2100,
          },
        ],
      },
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'canceled' as const,
        due: null,
        repeat: null,
        title: 'Book car service',
        steps: [
          {
            id: 's3',
            title: 'Book car service',
            estimateSeconds: 900,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    const shownLinks = await screen.findAllByRole('link');
    expect(shownLinks.map(link => link.props.children)).toEqual(['Paint the bedroom']);
    expect(screen.getByText('Backlog')).toBeOnTheScreen();
    expect(screen.queryByText('Done')).toBeNull();
    expect(screen.queryByText('Canceled')).toBeNull();

    const doneAndCanceledSwitch = screen.getByRole('switch', {
      name: 'Show done and canceled tasks',
    });
    await fireEvent(doneAndCanceledSwitch, 'valueChange', true);

    const allLinks = screen.getAllByRole('link');
    expect(allLinks.map(link => link.props.children)).toEqual([
      'Paint the bedroom',
      'Buy stamps',
      'Book car service',
    ]);
    expect(screen.getByText('Done')).toBeOnTheScreen();
    expect(screen.getByText('Canceled')).toBeOnTheScreen();
  });

  it('says every task is Done or Canceled when the switch hides them all', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'done' as const,
        due: null,
        repeat: null,
        title: 'Buy stamps',
        steps: [
          {
            id: 's2',
            title: 'Buy stamps',
            estimateSeconds: 1200,
            status: 'done' as const,
            timeSpentSeconds: 2100,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    expect(await screen.findByText('Every task is Done or Canceled.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Buy stamps' })).toBeNull();
  });

  it('shows task links in the order the server returns them', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Pay rent',
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Call the dentist',
        steps: [
          {
            id: 's2',
            title: 'Call the dentist',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    const items = await screen.findAllByRole('link');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Pay rent');
    expect(items[1]).toHaveTextContent('Call the dentist');
  });

  it("shows each task's estimate as the sum of its steps' estimates", async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Clean kitchen',
        steps: [
          {
            id: 's1',
            title: 'Dishes',
            estimateSeconds: 600,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
          {
            id: 's2',
            title: 'Counters',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
          {
            id: 's3',
            title: 'Floor',
            estimateSeconds: 600,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(await screen.findByText('25 min')).toBeOnTheScreen();
  });
});
