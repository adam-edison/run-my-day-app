import { screen, userEvent, within } from '@testing-library/react-native';
import type { Task } from '@run-my-day/core/task';

import { openOfflineApp } from '../../_fixtures/routine-run/offline-app';
import { morningId } from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, openRunRows, toRunTask } from '../../_fixtures/routine-run/timed-run';

afterEach(() => {
  jest.useRealTimers();
});

describe('an optional task in a routine, without a connection', () => {
  it('passes over a task that moved to a later date and a task whose repeat ended, then plays the open step of a one-time task and an overdue task that is not optional', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-15T15:00:00.000Z') });
    const user = userEvent.setup();
    const stretch: Task = {
      ...toRunTask('Stretch'),
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        ifMissed: 'oweAll',
        ends: { type: 'never' },
      },
    };
    const lecture: Task = {
      ...toRunTask('Watch the lecture'),
      due: { date: '2026-12-11', time: null, isOptional: true },
      repeat: { type: 'specificDates', dates: ['2026-12-11', '2026-12-14'] },
    };
    const call: Task = {
      ...toRunTask('Call the bank', [
        { title: 'Find the number', estimateSeconds: 60, status: 'done' },
        { title: 'Call', estimateSeconds: 300 },
      ]),
      status: 'started',
      due: { date: '2026-12-14', time: '18:00', isOptional: true },
    };
    const rent: Task = {
      ...toRunTask('Pay rent'),
      due: { date: '2026-12-14', time: null, isOptional: false },
    };
    await openOfflineApp([stretch, lecture, call, rent], '/routines');

    await user.press(await screen.findByRole('button', { name: 'Start Morning routine' }));
    await screen.findByLabelText('Current step');

    expect(getCurrentStep().getByRole('heading', { name: 'Call' })).toBeOnTheScreen();

    await openRunRows(user, 'Next Pay rent');

    expect(screen.getByRole('heading', { name: 'Step 1 of 2' })).toBeOnTheScreen();
  });

  it('plays every step of a repeating task that moved to today', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-16T15:00:00.000Z') });
    const user = userEvent.setup();
    const stretch: Task = {
      ...toRunTask('Stretch', [
        { title: 'Neck', estimateSeconds: 60, status: 'done' },
        { title: 'Back', estimateSeconds: 60 },
        { title: 'Legs', estimateSeconds: 60 },
      ]),
      status: 'started',
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        ifMissed: 'oweAll',
        ends: { type: 'never' },
      },
    };
    await openOfflineApp([stretch], '/routines');

    await user.press(await screen.findByRole('button', { name: 'Start Morning routine' }));
    await screen.findByLabelText('Current step');

    expect(getCurrentStep().getByRole('heading', { name: 'Neck' })).toBeOnTheScreen();

    await openRunRows(user, 'Next Back');

    expect(screen.getByRole('heading', { name: 'Step 1 of 3' })).toBeOnTheScreen();
  });

  it('names a task whose repeat ended as Canceled in the routine editor', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-15T15:00:00.000Z') });
    const lecture: Task = {
      ...toRunTask('Watch the lecture'),
      due: { date: '2026-12-11', time: null, isOptional: true },
      repeat: { type: 'specificDates', dates: ['2026-12-11', '2026-12-14'] },
    };
    await openOfflineApp([lecture], `/routines/${morningId}`);

    const list = await screen.findByLabelText('Tasks and routines in this routine');

    expect(
      await within(list).findByRole('link', { name: 'Watch the lecture, Canceled, 5 min' })
    ).toBeOnTheScreen();
  });
});
