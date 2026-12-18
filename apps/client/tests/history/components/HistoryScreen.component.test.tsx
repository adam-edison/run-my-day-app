import { screen, within } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('History screen', () => {
  it('lists a task added, renamed, and deleted by day, newest first', async () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
      },
    ];
    const historyApi = new HistoryApiFake([
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-16T15:00:00.000Z',
        itemType: 'task',
        itemId: taskId,
        eventType: 'added',
        changes: { title: { old: null, new: 'Pay rent' }, steps: { old: null, new: steps } },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-18T14:00:00.000Z',
        itemType: 'task',
        itemId: taskId,
        eventType: 'edited',
        changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
      },
      {
        id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        occurredAt: '2026-12-18T14:30:00.000Z',
        itemType: 'task',
        itemId: taskId,
        eventType: 'deleted',
        changes: {
          title: { old: 'Pay December rent', new: null },
          steps: { old: steps, new: null },
          status: { old: 'ready', new: null },
          priority: { old: 'none', new: null },
          notes: { old: '', new: null },
          due: { old: null, new: null },
          repeat: { old: null, new: null },
        },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));

    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');

    const today = await screen.findByLabelText('Today · Fri 18 Dec');
    const days = screen.getAllByLabelText(/Dec$/);
    const earlier = screen.getByLabelText('Wed 16 Dec');
    const todayTimes = within(today).getAllByText(/^\d+:\d\d$/);

    expect(todayTimes.map(time => time.props.children)).toEqual(['9:30', '9:00']);
    expect(within(today).getAllByText('Pay December rent')).toHaveLength(2);
    expect(within(today).getByText('Deleted')).toBeOnTheScreen();
    expect(within(today).getByText('Renamed from Pay rent')).toBeOnTheScreen();
    expect(days.map(day => day.props['aria-label'])).toEqual(['Today · Fri 18 Dec', 'Wed 16 Dec']);
    expect(within(earlier).getByText('10:00')).toBeOnTheScreen();
    expect(within(earlier).getByText('Pay rent')).toBeOnTheScreen();
    expect(within(earlier).getByText('Added')).toBeOnTheScreen();
  });

  it('says nothing has happened yet when the activity log is empty', async () => {
    await openTasks(createAppClientsFake({ historyApi: new HistoryApiFake([]) }), '/history');

    expect(await screen.findByText('Nothing has happened yet.')).toBeOnTheScreen();
  });

  it('offers to try again when the history cannot load', async () => {
    const historyApi = {
      listActivityLog: () => Promise.reject(new Error('Offline')),
    };

    await openTasks(createAppClientsFake({ historyApi }), '/history');

    expect(await screen.findByText('Your history could not be loaded.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  });
});
