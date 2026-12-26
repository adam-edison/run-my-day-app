import { screen, userEvent } from '@testing-library/react-native';

import {
  getCurrentStep,
  getTimeLeft,
  openTimedRun,
  passSeconds,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run with steps that wait for Done', () => {
  it('runs Pack gym bag to 2:15 overtime until Done, and completes the task with 165 seconds for it', async () => {
    const user = userEvent.setup();
    const gym = toRunTask('Get ready for the gym', [
      { title: 'Pack gym bag', estimateSeconds: 30, waitForDone: true },
      { title: 'Put on shoes', estimateSeconds: 30 },
    ]);
    const { taskApi } = await openTimedRun([toRoutine('gym', 'Gym routine', [gym])], [gym]);

    expect(getTimeLeft()).toHaveTextContent('0:30');

    await passSeconds(31);

    expect(getCurrentStep().getByRole('heading', { name: 'Pack gym bag' })).toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: /overtime$/ })).toHaveTextContent('+0:01');
    expect(screen.queryByRole('timer', { name: 'Time left' })).toBeNull();

    await passSeconds(134);

    expect(screen.getByRole('timer', { name: '2 minutes 15 seconds overtime' })).toHaveTextContent(
      '+2:15'
    );

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Put on shoes' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('0:30');
    expect(screen.queryByRole('timer', { name: /overtime$/ })).toBeNull();

    await passSeconds(31);

    expect(await screen.findByText('Gym routine complete')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.status).toBe('done');
    expect(taskApi.tasks[0]?.steps.map(step => step.timeSpentSeconds)).toEqual([165, 30]);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the last step in overtime until Done, then completes the run', async () => {
    const user = userEvent.setup();
    const door = toRunTask('Lock the door', [
      { title: 'Lock the door', estimateSeconds: 30, waitForDone: true },
    ]);
    const { taskApi } = await openTimedRun([toRoutine('leave', 'Leave home', [door])], [door]);

    await passSeconds(300);

    expect(screen.getByRole('timer', { name: /overtime$/ })).toHaveTextContent('+4:30');
    expect(screen.queryByText('Leave home complete')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Leave home complete')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.status).toBe('done');
  });
});
