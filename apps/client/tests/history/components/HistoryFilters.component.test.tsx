import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toTaskAdded } from '../../_fixtures/history/task-events';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('History search and date range', () => {
  it('searches titles, widens the date range from the last 7 days, and says when nothing matches', async () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];
    const historyApi = new HistoryApiFake([
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-01T15:00:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'added',
        changes: { title: { old: null, new: 'Pay rent' }, steps: { old: null, new: steps } },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-17T15:00:00.000Z',
        itemType: 'task',
        itemId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        eventType: 'added',
        changes: {
          title: { old: null, new: 'Pay the phone bill' },
          steps: { old: null, new: steps },
        },
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        occurredAt: '2026-12-18T14:00:00.000Z',
        itemType: 'task',
        itemId: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
        eventType: 'added',
        changes: { title: { old: null, new: 'Water plants' }, steps: { old: null, new: steps } },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    expect(await screen.findByText('Water plants')).toBeOnTheScreen();
    expect(screen.getByText('Pay the phone bill')).toBeOnTheScreen();
    expect(screen.queryByText('Pay rent')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Search history' }));
    await user.type(screen.getByLabelText('Search history'), 'pay');

    expect(screen.queryByText('Water plants')).not.toBeOnTheScreen();
    expect(screen.getByText('Pay the phone bill')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close search' }));

    expect(screen.getByText('Water plants')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Date range, Last 7 days' }));
    await user.press(screen.getByRole('menuitem', { name: 'All time' }));

    expect(screen.getByRole('button', { name: 'Date range, All time' })).toBeOnTheScreen();
    expect(screen.getByText('Pay rent')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Search history' }));
    await user.type(screen.getByLabelText('Search history'), 'swimming');

    expect(screen.getByText('Nothing matches the search and filters.')).toBeOnTheScreen();
  });

  it('finds an entry by what happened', async () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Water plants',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];
    const historyApi = new HistoryApiFake([
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-11T14:00:00.000Z',
        itemType: 'task',
        itemId: taskId,
        eventType: 'added',
        changes: { title: { old: null, new: 'Water plants' }, steps: { old: null, new: steps } },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-11T14:30:00.000Z',
        itemType: 'task',
        itemId: taskId,
        eventType: 'edited',
        changes: {
          due: { old: null, new: { date: '2026-12-14', time: null, isOptional: false } },
          repeat: {
            old: null,
            new: {
              type: 'dueDates',
              ifMissed: 'oweAll',
              rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
              ends: { type: 'never' },
            },
          },
        },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-11T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    expect(await screen.findByText('Added')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Search history' }));
    await user.type(screen.getByLabelText('Search history'), 'edited');

    expect(screen.getByText('Edited')).toBeOnTheScreen();
    expect(screen.queryByText('Added')).not.toBeOnTheScreen();
  });

  it('replaces the date range with the search field until the search closes', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Search history' }));

    expect(screen.getByLabelText('Search history')).toHaveProp('autoFocus', true);
    expect(screen.queryByRole('button', { name: /^Date range/ })).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close search' }));

    expect(screen.getByRole('button', { name: 'Date range, Last 7 days' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Search history' })).toBeOnTheScreen();
  });

  it('shows only the date range and the search above the rows, and keeps the range after a visit to Settings', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Date range, Last 7 days' }));
    await user.press(screen.getByRole('menuitem', { name: 'Today' }));

    await user.press(screen.getByRole('button', { name: 'Account' }));
    await user.press(screen.getByRole('menuitem', { name: 'Settings' }));
    await screen.findByRole('heading', { name: 'Settings' });
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('button', { name: /Pay rent, Added/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Date range, Today' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Search history' })).toBeOnTheScreen();
    ['All', 'Tasks', 'Steps', 'Routines', 'Metrics'].forEach(name =>
      expect(screen.queryByRole('button', { name })).not.toBeOnTheScreen()
    );
  });
});
